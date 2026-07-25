"""Travel outfit advisor endpoint.

Looks up the destination's daily weather across a trip's date range
(Open-Meteo, see weather.py) and matches each day against the caller's own
wardrobe (see travel.py) to plan an outfit per day of the trip.
"""

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

import supabase_auth as sb
import weather
from auth_router import current_session
from travel import plan_days, recommended_pool
from travel_suggest import suggest_gaps

router = APIRouter(prefix="/travel", tags=["travel"])


class SaveTripIn(BaseModel):
    """The exact shape GET /travel/advisor returns — saved as-is so a past
    trip stays viewable even if the wardrobe or forecast later changes."""

    destination: dict
    trip: dict
    weather: dict
    recommended_items: dict = {}
    days: list[dict]


@router.get("/advisor")
async def advisor(
    destination: str = Query(..., min_length=1, max_length=100),
    start_date: date = Query(...),
    end_date: date = Query(...),
    client_today: date | None = Query(
        None,
        description="The caller's local date. The backend may run in a "
        "different timezone (e.g. UTC on Vercel) than the user's browser, so "
        "'how many days ahead' should be judged from the client's calendar "
        "day, not the server's.",
    ),
    session: tuple[dict, str] = Depends(current_session),
):
    user, token = session

    try:
        weather.validate_trip_dates(start_date, end_date, today=client_today)
        place = await weather.geocode(destination)
        daily = await weather.get_daily_forecast(place["lat"], place["lon"], start_date, end_date)
    except weather.WeatherError as error:
        raise HTTPException(status_code=422, detail=str(error))

    for day in daily:
        day["tags"] = weather.classify_day(day)

    try:
        items = await sb.list_wardrobe_items(token, user["id"])
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)

    plan = plan_days(items, daily)
    all_tags = sorted({tag for day in daily for tag in day["tags"]})
    pool = recommended_pool(items, all_tags)

    # A sparse wardrobe can leave gaps (no matching top, no footwear, etc.).
    # Ask for one suggestion per distinct (category, weather) gap — not per
    # day — so a long trip with repeating weather only costs a single call.
    gap_keys: list[tuple[str, tuple[str, ...]]] = []
    seen_gaps: set[tuple[str, tuple[str, ...]]] = set()
    for outfit in plan:
        signature = tuple(sorted(outfit["tags"]))
        for category in outfit["gaps"]:
            key = (category, signature)
            if key not in seen_gaps:
                seen_gaps.add(key)
                gap_keys.append(key)

    suggestions_by_key: dict[tuple[str, tuple[str, ...]], dict[str, str]] = {}
    if gap_keys:
        suggested = await suggest_gaps(
            [{"category": category, "weather_tags": list(signature)} for category, signature in gap_keys]
        )
        suggestions_by_key = dict(zip(gap_keys, suggested))

    days_out = []
    for day, outfit in zip(daily, plan):
        signature = tuple(sorted(outfit["tags"]))
        day_items = list(outfit["items"])
        for category in outfit["gaps"]:
            suggestion = suggestions_by_key.get((category, signature))
            if suggestion:
                day_items.append(
                    {
                        "category": category,
                        "name": suggestion["name"],
                        "description": suggestion["description"],
                        "suggested": True,
                    }
                )
        days_out.append(
            {
                "date": day["date"],
                "weekday": date.fromisoformat(day["date"]).strftime("%A"),
                "weather": {
                    "summary": weather.summarize_day(day, day["tags"]),
                    "high_c": day["high_c"],
                    "low_c": day["low_c"],
                    "rain_chance": day["rain_chance"],
                    "tags": day["tags"],
                },
                "outfit": {"items": day_items},
            }
        )

    return {
        "destination": {
            "name": place["name"],
            "country": place.get("country"),
            "admin1": place.get("admin1"),
        },
        "trip": {
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "days": len(daily),
        },
        "weather": {
            "summary": weather.summarize_trip(daily),
            "tags": all_tags,
        },
        "recommended_items": pool,
        "days": days_out,
    }


@router.post("/trips")
async def save_trip(
    body: SaveTripIn, session: tuple[dict, str] = Depends(current_session)
):
    """Save a planned trip so it can be revisited later. Stores the full
    computed plan (not just destination + dates) since the forecast horizon
    is short and the wardrobe changes over time — a saved trip should still
    show exactly what was recommended when it was planned."""
    user, token = session
    payload = {
        "user_id": user["id"],
        "destination_name": body.destination.get("name") or "",
        "destination_country": body.destination.get("country"),
        "destination_admin1": body.destination.get("admin1"),
        "start_date": body.trip.get("start_date"),
        "end_date": body.trip.get("end_date"),
        "weather_summary": body.weather.get("summary"),
        "weather_tags": body.weather.get("tags") or [],
        "days": body.days,
    }
    try:
        trip = await sb.create_trip(token, payload)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not trip:
        raise HTTPException(status_code=500, detail="Could not save this trip.")
    return {"trip": trip}


@router.get("/trips")
async def list_saved_trips(session: tuple[dict, str] = Depends(current_session)):
    user, token = session
    try:
        trips = await sb.list_trips(token, user["id"])
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"trips": trips}


@router.get("/trips/{trip_id}")
async def get_saved_trip(
    trip_id: str, session: tuple[dict, str] = Depends(current_session)
):
    _user, token = session
    try:
        trip = await sb.get_trip(token, trip_id)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found.")
    return {"trip": trip}


@router.delete("/trips/{trip_id}")
async def delete_saved_trip(
    trip_id: str, session: tuple[dict, str] = Depends(current_session)
):
    _user, token = session
    try:
        await sb.delete_trip(token, trip_id)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"ok": True}
