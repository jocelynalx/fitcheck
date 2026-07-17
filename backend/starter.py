<<<<<<< Updated upstream
"""Example wardrobe pieces for the onboarding "use examples".
=======
"""Starter capsule — example wardrobe pieces for the onboarding "use examples".
>>>>>>> Stashed changes

Each aesthetic has a fixed five-piece capsule. The garment images are
pre-generated ONCE per (aesthetic | gender-style) by the `seed_assets.py` admin
script and cached in the shared `starter_garments` table + `starter` bucket. At
request time the wardrobe endpoint only reads that cache and copies it into the
<<<<<<< Updated upstream
user's wardrobe as ready items.
=======
user's wardrobe as ready items — no user ever triggers a generation.
>>>>>>> Stashed changes
"""

import asyncio
import base64
import logging

import httpx

import supabase_auth as sb
from config import settings

log = logging.getLogger("fitcheck.starter")

OPENAI_GENERATIONS_URL = "https://api.openai.com/v1/images/generations"
GPT_IMAGE_MODEL = "gpt-image-2"
_TIMEOUT = httpx.Timeout(150.0, connect=15.0)


def configured() -> bool:
    return bool(settings.openai_api_key)


# Each spec: name, category, subcategory, descriptor (for the prompt), and a few
# pre-filled attributes so we don't need a classify pass on what we generated.
_CAPSULES: dict[str, list[dict]] = {
    "casual": [
        {"name": "White Crew Tee", "category": "Tops", "subcategory": "T-Shirt", "descriptor": "plain white crew-neck cotton t-shirt", "primary_color": "#FFFFFF", "palette": ["white"], "formality": "Casual"},
        {"name": "Straight Blue Jeans", "category": "Bottoms", "subcategory": "Jeans", "descriptor": "mid-blue straight-leg denim jeans", "primary_color": "#3B5B7A", "palette": ["blue"], "formality": "Casual"},
        {"name": "Denim Jacket", "category": "Outerwear", "subcategory": "Jacket", "descriptor": "classic mid-wash denim trucker jacket", "primary_color": "#5B7A99", "palette": ["blue"], "formality": "Casual"},
        {"name": "White Sneakers", "category": "Footwear", "subcategory": "Sneakers", "descriptor": "clean minimalist white leather sneakers", "primary_color": "#F5F5F0", "palette": ["white"], "formality": "Casual"},
        {"name": "Canvas Tote", "category": "Accessories", "subcategory": "Bag", "descriptor": "natural beige canvas tote bag", "primary_color": "#D8C8A8", "palette": ["beige"], "formality": "Casual"},
    ],
    "minimalist": [
        {"name": "Black Fitted Tee", "category": "Tops", "subcategory": "T-Shirt", "descriptor": "fitted black crew-neck cotton t-shirt", "primary_color": "#1B1A17", "palette": ["black"], "formality": "Smart Casual"},
        {"name": "Grey Tailored Trousers", "category": "Bottoms", "subcategory": "Trousers", "descriptor": "light grey tailored straight trousers", "primary_color": "#8A8A8A", "palette": ["grey"], "formality": "Smart Casual"},
        {"name": "Camel Wool Coat", "category": "Outerwear", "subcategory": "Coat", "descriptor": "minimal camel wool overcoat", "primary_color": "#C19A6B", "palette": ["camel"], "formality": "Smart Casual"},
        {"name": "Leather Loafers", "category": "Footwear", "subcategory": "Loafers", "descriptor": "dark brown leather loafers", "primary_color": "#3B2F2A", "palette": ["brown"], "formality": "Smart Casual"},
        {"name": "Leather Belt", "category": "Accessories", "subcategory": "Belt", "descriptor": "slim black leather belt", "primary_color": "#1B1A17", "palette": ["black"], "formality": "Smart Casual"},
    ],
    "bold": [
        {"name": "Red Graphic Tee", "category": "Tops", "subcategory": "T-Shirt", "descriptor": "bright red graphic-print cotton t-shirt", "primary_color": "#C0392B", "palette": ["red"], "formality": "Casual"},
        {"name": "Printed Wide Trousers", "category": "Bottoms", "subcategory": "Trousers", "descriptor": "boldly patterned wide-leg trousers", "primary_color": "#2B4FB0", "palette": ["blue", "multi"], "formality": "Casual"},
        {"name": "Cobalt Blazer", "category": "Outerwear", "subcategory": "Blazer", "descriptor": "vivid cobalt-blue statement blazer", "primary_color": "#2B4FB0", "palette": ["blue"], "formality": "Smart Casual"},
        {"name": "Chunky Boots", "category": "Footwear", "subcategory": "Boots", "descriptor": "black chunky lug-sole boots", "primary_color": "#1B1A17", "palette": ["black"], "formality": "Casual"},
        {"name": "Oversized Sunglasses", "category": "Accessories", "subcategory": "Sunglasses", "descriptor": "oversized black-frame sunglasses", "primary_color": "#1B1A17", "palette": ["black"], "formality": "Casual"},
    ],
    "streetwear": [
        {"name": "Oversized Hoodie", "category": "Tops", "subcategory": "Hoodie", "descriptor": "oversized heather-grey pullover hoodie", "primary_color": "#9A9A95", "palette": ["grey"], "formality": "Casual"},
        {"name": "Cargo Joggers", "category": "Bottoms", "subcategory": "Joggers", "descriptor": "black tapered cargo joggers", "primary_color": "#262626", "palette": ["black"], "formality": "Casual"},
        {"name": "Puffer Jacket", "category": "Outerwear", "subcategory": "Jacket", "descriptor": "black quilted puffer jacket", "primary_color": "#1B1A17", "palette": ["black"], "formality": "Casual"},
        {"name": "High-Top Sneakers", "category": "Footwear", "subcategory": "Sneakers", "descriptor": "white and black high-top sneakers", "primary_color": "#F5F5F0", "palette": ["white", "black"], "formality": "Casual"},
        {"name": "Bucket Hat", "category": "Accessories", "subcategory": "Hat", "descriptor": "black cotton bucket hat", "primary_color": "#1B1A17", "palette": ["black"], "formality": "Casual"},
    ],
    "smart_casual": [
        {"name": "Oxford Shirt", "category": "Tops", "subcategory": "Shirt", "descriptor": "light blue cotton oxford button-down shirt", "primary_color": "#A9C3D9", "palette": ["blue"], "formality": "Smart Casual"},
        {"name": "Navy Chinos", "category": "Bottoms", "subcategory": "Trousers", "descriptor": "navy slim chino trousers", "primary_color": "#2E3A59", "palette": ["navy"], "formality": "Smart Casual"},
        {"name": "Unstructured Blazer", "category": "Outerwear", "subcategory": "Blazer", "descriptor": "navy unstructured cotton blazer", "primary_color": "#2E3A59", "palette": ["navy"], "formality": "Smart Casual"},
        {"name": "Leather Loafers", "category": "Footwear", "subcategory": "Loafers", "descriptor": "tan leather penny loafers", "primary_color": "#9C6B3F", "palette": ["tan"], "formality": "Smart Casual"},
        {"name": "Leather Watch", "category": "Accessories", "subcategory": "Watch", "descriptor": "brown leather-strap analogue watch", "primary_color": "#5B3A29", "palette": ["brown"], "formality": "Smart Casual"},
    ],
    "formal": [
        {"name": "White Dress Shirt", "category": "Tops", "subcategory": "Shirt", "descriptor": "crisp white cotton dress shirt", "primary_color": "#FFFFFF", "palette": ["white"], "formality": "Formal"},
        {"name": "Charcoal Suit Trousers", "category": "Bottoms", "subcategory": "Trousers", "descriptor": "charcoal grey tailored suit trousers", "primary_color": "#36393B", "palette": ["charcoal"], "formality": "Formal"},
        {"name": "Tailored Blazer", "category": "Outerwear", "subcategory": "Blazer", "descriptor": "charcoal grey tailored suit blazer", "primary_color": "#36393B", "palette": ["charcoal"], "formality": "Formal"},
        {"name": "Oxford Shoes", "category": "Footwear", "subcategory": "Loafers", "descriptor": "black leather oxford dress shoes", "primary_color": "#1B1A17", "palette": ["black"], "formality": "Formal"},
        {"name": "Dress Watch", "category": "Accessories", "subcategory": "Watch", "descriptor": "silver dress watch with black leather strap", "primary_color": "#C0C0C0", "palette": ["silver"], "formality": "Formal"},
    ],
}

_GENDER_WORD = {
    "womenswear": "women's",
    "menswear": "men's",
    "unisex": "unisex",
}

# The four onboarding gender answers collapse to three capsule styles, so we
# only seed (and cache) 6 aesthetics x 3 styles = 18 capsules.
_GENDER_STYLES = ("womenswear", "menswear", "unisex")


def normalize_gender_pref(gender_preference: str | None) -> str:
    g = (gender_preference or "").strip().lower()
    return g if g in ("womenswear", "menswear") else "unisex"


def preference_key(aesthetic: str | None, gender_preference: str | None) -> str:
    a = (aesthetic or "casual").strip().lower()
    if a not in _CAPSULES:
        a = "casual"
    return f"{a}|{normalize_gender_pref(gender_preference)}"


def build_specs(aesthetic: str | None) -> list[dict]:
    a = (aesthetic or "casual").strip().lower()
    return _CAPSULES.get(a, _CAPSULES["casual"])


def gender_word(gender_preference: str | None) -> str:
    return _GENDER_WORD.get(normalize_gender_pref(gender_preference), "unisex")


# ----------------------------------------------------- generation (seed only) ---
# These run ONLY from `seed_assets.py`, never from a request handler.


async def _generate_garment(descriptor: str, gender_word: str) -> bytes:
    prompt = (
        f"Professional e-commerce product photo of a single {gender_word} "
        f"{descriptor}, shown on its own with a ghost-mannequin / flat-lay look, "
        "centered on a pure white background, no person, no hanger, no text, no "
        "props, soft even studio lighting, photorealistic, high detail."
    )
    payload = {
        "model": GPT_IMAGE_MODEL,
        "prompt": prompt,
        "size": "1024x1024",
        "n": 1,  # JSON body — must be an int, not "1"
    }
    headers = {
        "Authorization": f"Bearer {settings.openai_api_key}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
        response = await client.post(OPENAI_GENERATIONS_URL, headers=headers, json=payload)
    if response.status_code >= 400:
        raise RuntimeError(f"Image model error {response.status_code}: {response.text[:200]}")
    return base64.b64decode(response.json()["data"][0]["b64_json"])


def _garment_row(spec: dict, key: str, image_url: str) -> dict:
    return {
        "preference_key": key,
        "name": spec["name"],
        "category": spec["category"],
        "subcategory": spec.get("subcategory"),
        "image_url": image_url,
        "primary_color": spec.get("primary_color"),
        "palette": spec.get("palette", []),
        "formality": spec.get("formality"),
        "occasions": spec.get("occasions", ["Everyday"]),
        "weather_tags": spec.get("weather_tags", []),
    }


async def ensure_capsule(
    token: str, key: str, specs: list[dict], gender_word: str
) -> list[dict]:
    """Return the cached starter garments for a preference combo, generating +
    caching the whole capsule on first use."""
    cached = await sb.list_starter_garments(token, key)
    if cached:
        return cached

    folder = key.replace("|", "_")

    async def _one(spec: dict) -> dict:
        png = await _generate_garment(spec["descriptor"], gender_word)
        url = await sb.upload_image(token, "starter", png, "image/png", folder=folder)
        return _garment_row(spec, key, url)

    rows = await asyncio.gather(*[_one(spec) for spec in specs])
    saved = await sb.create_starter_garments(token, list(rows))
    return saved or list(rows)


# ------------------------------------------------------- runtime (read-only) ---
# At request time the wardrobe endpoint only READS the pre-seeded cache and
<<<<<<< Updated upstream
# copies it into the user's wardrobe as ready items, it never generates.
=======
# copies it into the user's wardrobe as ready items — it never generates.
>>>>>>> Stashed changes


def wardrobe_payload_from(garment: dict, user_id: str) -> dict:
    """Map a cached starter garment onto a ready wardrobe_items insert."""
    return {
        "user_id": user_id,
        "name": garment["name"],
        "category": garment["category"],
        "subcategory": garment.get("subcategory"),
        "image_url": garment["image_url"],
        "primary_color": garment.get("primary_color"),
        "palette": garment.get("palette") or [],
        "formality": garment.get("formality"),
        "occasions": garment.get("occasions") or [],
        "weather_tags": garment.get("weather_tags") or [],
        "source": "ai",
        "status": "ready",
    }


async def resolve_capsule(
    token: str, aesthetic: str | None, gender_preference: str | None
) -> list[dict]:
    """Return the cached starter garments for the user's preferences, falling
    back to the unisex / casual capsule so onboarding always has something."""
    candidates = [
        preference_key(aesthetic, gender_preference),
        preference_key(aesthetic, "unisex"),
        preference_key("casual", "unisex"),
    ]
    for key in dict.fromkeys(candidates):
        rows = await sb.list_starter_garments(token, key)
        if rows:
            return rows
    return []
