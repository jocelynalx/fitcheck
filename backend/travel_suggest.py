"""Fills gaps in a trip's day-by-day outfit plan with a suggested piece to
pack or shop for, when the wardrobe has nothing suitable for that slot.

Text-only Gemini call (cheap, fast — not the slow/expensive gpt-image-2
image model used elsewhere), with a static fallback so packing suggestions
never block the rest of the plan or require an AI key to work at all.
"""

import json
import logging

import httpx

from ai_pipeline import GEMINI_URL
from config import settings

log = logging.getLogger("fitcheck.travel_suggest")

_TIMEOUT = httpx.Timeout(20.0, connect=10.0)

# One reasonable default per (category, weather tag), used when Gemini is
# unavailable/unconfigured or errors. Checked in the order a day's tags come
# in, so e.g. ["Warm", "Rain"] tries the Warm entry first.
_FALLBACKS: dict[tuple[str, str], dict[str, str]] = {
    ("Tops", "Hot"): {"name": "Breathable cotton tee", "description": "Light and airy for warm days."},
    ("Tops", "Warm"): {"name": "Short-sleeve shirt", "description": "An easy layer for mild warmth."},
    ("Tops", "Mild"): {"name": "Long-sleeve tee", "description": "A versatile mid-weight layer."},
    ("Tops", "Cool"): {"name": "Lightweight sweater", "description": "Adds warmth without bulk."},
    ("Tops", "Cold"): {"name": "Thermal top", "description": "A warm base layer."},
    ("Bottoms", "Hot"): {"name": "Linen shorts", "description": "Cool and breathable."},
    ("Bottoms", "Warm"): {"name": "Chino trousers", "description": "Smart and comfortable in the warmth."},
    ("Bottoms", "Mild"): {"name": "Straight-leg jeans", "description": "A reliable everyday layer."},
    ("Bottoms", "Cool"): {"name": "Wool-blend trousers", "description": "Warmer for cooler days."},
    ("Bottoms", "Cold"): {"name": "Thermal-lined trousers", "description": "Built for the cold."},
    ("Footwear", "Rain"): {"name": "Waterproof shoes", "description": "Keeps your feet dry."},
    ("Footwear", "Hot"): {"name": "Breathable sneakers", "description": "Comfortable for warm-weather walking."},
    ("Outerwear", "Rain"): {"name": "Packable rain jacket", "description": "Light enough to carry everywhere."},
    ("Outerwear", "Cold"): {"name": "Insulated coat", "description": "Serious warmth for cold days."},
    ("Outerwear", "Cool"): {"name": "Light jacket", "description": "Just enough warmth for cool days."},
}

_DEFAULT_DESCRIPTION = "A solid piece worth packing for this trip."


def _fallback(category: str, weather_tags: list[str]) -> dict[str, str]:
    for tag in weather_tags:
        hit = _FALLBACKS.get((category, tag))
        if hit:
            return hit
    singular = category[:-1] if category.endswith("s") else category
    return {"name": f"Versatile {singular.lower()}", "description": _DEFAULT_DESCRIPTION}


_PROMPT = (
    "You are a travel packing assistant. For each gap below, suggest ONE "
    "specific clothing item worth packing or buying, suited to the given "
    "weather tags. Return JSON only: an array of objects, one per gap, in "
    'the same order, each {"name":"<short item name, max 5 words>", '
    '"description":"<one short reason, max 12 words>"}.\n\nGaps: '
)


async def suggest_gaps(gaps: list[dict]) -> list[dict[str, str]]:
    """`gaps` is a list of `{"category", "weather_tags"}`. Returns one
    `{"name", "description"}` suggestion per gap, same order. Falls back to a
    static suggestion per gap on any failure — packing suggestions should
    never block the rest of the trip plan."""
    if not gaps:
        return []
    if not settings.gemini_api_key:
        return [_fallback(g["category"], g["weather_tags"]) for g in gaps]

    body = {
        "contents": [{"parts": [{"text": _PROMPT + json.dumps(gaps)}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.4},
    }
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                GEMINI_URL, params={"key": settings.gemini_api_key}, json=body
            )
        if response.status_code >= 400:
            raise RuntimeError(f"Gemini error {response.status_code}")
        text = response.json()["candidates"][0]["content"]["parts"][0]["text"]
        parsed = json.loads(text)
        if not isinstance(parsed, list) or len(parsed) != len(gaps):
            raise ValueError("Unexpected suggestion shape")
        return [
            {
                "name": str(item.get("name") or "").strip()[:60]
                or _fallback(gap["category"], gap["weather_tags"])["name"],
                "description": str(item.get("description") or "").strip()[:120]
                or _DEFAULT_DESCRIPTION,
            }
            for item, gap in zip(parsed, gaps)
        ]
    except Exception as exc:  # noqa: BLE001
        log.warning("Travel suggestion generation failed, using fallback: %s", exc)
        return [_fallback(g["category"], g["weather_tags"]) for g in gaps]
