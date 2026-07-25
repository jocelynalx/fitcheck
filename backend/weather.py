"""Destination weather lookup for the travel outfit advisor.

Uses Open-Meteo (free, keyless) for geocoding and a per-day forecast across a
trip's date range, then buckets each day into the same weather-tag
vocabulary the wardrobe AI pipeline already tags items with (see
`ai_pipeline.py`'s `weatherTags`), so the advisor can match items with no
extra taxonomy to maintain.
"""

from datetime import date

import httpx

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"

_TIMEOUT = httpx.Timeout(10.0, connect=5.0)
MAX_TRIP_DAYS = 14
# Open-Meteo's short-range forecast horizon fluctuates day to day (observed
# ~14 days out); kept a little conservative so the client-side date pickers
# rarely need the server-side fallback below to catch a rejected date.
MAX_DAYS_AHEAD = 13
RAIN_PROBABILITY_THRESHOLD = 50


class WeatherError(Exception):
    """Raised when a destination or trip date range can't be resolved."""


async def geocode(query: str) -> dict:
    """Resolve a free-text destination to a place + coordinates."""
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.get(
                GEOCODE_URL,
                params={"name": query, "count": 1, "language": "en", "format": "json"},
            )
    except httpx.RequestError as exc:
        raise WeatherError(f"Location lookup unreachable: {exc}") from exc
    if response.status_code >= 400:
        raise WeatherError(f"Location lookup error {response.status_code}")

    results = response.json().get("results") or []
    if not results:
        raise WeatherError(f"Couldn't find a destination matching \"{query}\".")

    place = results[0]
    return {
        "name": place.get("name") or query,
        "country": place.get("country"),
        "admin1": place.get("admin1"),
        "lat": place["latitude"],
        "lon": place["longitude"],
    }


def validate_trip_dates(start: date, end: date, today: date | None = None) -> None:
    """`today` should be the *caller's* local date, not the server's — the
    backend can run in a different timezone (e.g. UTC on Vercel) than the
    user's browser, and "how many days ahead" is inherently the user's
    perspective. Falls back to the server's own date if the caller doesn't
    supply one."""
    today = today or date.today()
    if end < start:
        raise WeatherError("The trip end date must be after the start date.")
    if (end - start).days + 1 > MAX_TRIP_DAYS:
        raise WeatherError(f"Trips can be planned up to {MAX_TRIP_DAYS} days at a time.")
    if start < today:
        raise WeatherError("The trip start date can't be in the past.")
    # Both ends of the range must fall inside Open-Meteo's forecast horizon —
    # a trip can start within range and still end past it (e.g. a 12-day trip
    # starting 11 days out ends 22 days out).
    if (end - today).days > MAX_DAYS_AHEAD:
        raise WeatherError(
            f"We can only forecast up to {MAX_DAYS_AHEAD} days ahead — try a closer trip."
        )


async def get_daily_forecast(lat: float, lon: float, start: date, end: date) -> list[dict]:
    """One weather snapshot per calendar day in [start, end]."""
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.get(
                FORECAST_URL,
                params={
                    "latitude": lat,
                    "longitude": lon,
                    "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
                    "timezone": "auto",
                    "start_date": start.isoformat(),
                    "end_date": end.isoformat(),
                },
            )
    except httpx.RequestError as exc:
        raise WeatherError(f"Forecast unreachable: {exc}") from exc
    if response.status_code >= 400:
        # The provider's own forecast horizon shifts day to day and can be
        # narrower than our MAX_DAYS_AHEAD guess — don't assert a day count
        # we can't guarantee is still true.
        raise WeatherError(
            "We couldn't get a forecast for those dates. Try a shorter trip, "
            "or one that starts closer to today."
        )

    daily = response.json().get("daily") or {}
    dates = daily.get("time") or []
    highs = daily.get("temperature_2m_max") or []
    lows = daily.get("temperature_2m_min") or []
    rain = daily.get("precipitation_probability_max") or []
    if not dates:
        raise WeatherError("No forecast data for that destination and date range.")

    days = []
    for i, day in enumerate(dates):
        days.append(
            {
                "date": day,
                "high_c": round(highs[i], 1) if i < len(highs) else None,
                "low_c": round(lows[i], 1) if i < len(lows) else None,
                "rain_chance": round(rain[i], 0) if i < len(rain) else 0,
            }
        )
    return days


def classify_day(day: dict) -> list[str]:
    """Map one day's forecast onto the wardrobe's `weather_tags` vocabulary
    (Hot, Warm, Mild, Cool, Cold, Rain) — kept in sync with the `weatherTags`
    options in ai_pipeline.py's classification prompt."""
    high = day["high_c"]
    if high is None:
        tags = ["Mild"]
    elif high >= 28:
        tags = ["Hot"]
    elif high >= 21:
        tags = ["Warm"]
    elif high >= 14:
        tags = ["Mild"]
    elif high >= 7:
        tags = ["Cool"]
    else:
        tags = ["Cold"]

    if (day.get("rain_chance") or 0) >= RAIN_PROBABILITY_THRESHOLD:
        tags.append("Rain")
    return tags


def summarize_day(day: dict, tags: list[str]) -> str:
    """A short line for a single day, e.g. "Warm with rain, 24°C / 18°C"."""
    condition = tags[0].lower()
    if len(tags) > 1:
        condition += " with rain"
    if day["high_c"] is None:
        return condition.capitalize()
    return f"{condition.capitalize()}, {round(day['high_c'])}°C / {round(day['low_c'])}°C"


def summarize_trip(days: list[dict]) -> str:
    """An overview line spanning the whole trip's forecast."""
    highs = [d["high_c"] for d in days if d["high_c"] is not None]
    lows = [d["low_c"] for d in days if d["low_c"] is not None]
    if not highs:
        return "Weather forecast unavailable for these dates."

    high_range = (
        f"{round(min(highs))}–{round(max(highs))}°C"
        if min(highs) != max(highs)
        else f"{round(max(highs))}°C"
    )
    low = round(min(lows)) if lows else None
    rain_note = ""
    if max((d.get("rain_chance") or 0) for d in days) >= RAIN_PROBABILITY_THRESHOLD:
        rain_note = " Pack for rain on some days."
    low_note = f", lows down to {low}°C" if low is not None else ""
    return f"Highs {high_range}{low_note}.{rain_note}"
