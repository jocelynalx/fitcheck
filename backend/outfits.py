"""Outfit try-on generation.

Takes the user's body model plus a realistic set of wardrobe garments and asks
OpenAI's image model to render them all worn together as one look, then names
the look with Gemini. Runs in the background like the wardrobe pipeline: the
`outfits` row flips status processing -> ready/failed and the frontend polls.
"""

import asyncio
import base64
import json
import logging

import httpx

import supabase_auth as sb
from ai_pipeline import GEMINI_URL, to_png
from config import settings

log = logging.getLogger("fitcheck.outfits")

OPENAI_EDITS_URL = "https://api.openai.com/v1/images/edits"
GPT_IMAGE_MODEL = "gpt-image-2"
_SIZE = "1024x1536"

_TIMEOUT = httpx.Timeout(220.0, connect=15.0)
_GEMINI_TIMEOUT = httpx.Timeout(30.0, connect=10.0)
<<<<<<< Updated upstream
_MAX_ATTEMPTS = 2  # one automatic retry so a transient image-API blip isn't fatal
# Hard cap on a single look. Must exceed _MAX_ATTEMPTS * the per-call read
# timeout, or a retry gets killed mid-flight and a transient hiccup becomes a
# permanent failure.
_ITEM_TIMEOUT = 470.0
=======
_ITEM_TIMEOUT = 240.0
>>>>>>> Stashed changes

# How many garments a single look may carry (also bounded by the combo rules).
MAX_ITEMS = 6


# --------------------------------------------------------- combo validation ---
# Keep these rules in sync with `validateOutfit` in frontend/lib/outfits.ts.

_LIMITS = {
    "Bottoms": 1,
    "Dresses": 1,
    "Outerwear": 2,
    "Tops": 2,
    "Footwear": 1,
    "Accessories": 3,
}
_MAIN = {"Tops", "Dresses", "Bottoms", "Outerwear"}


def validate_combo(categories: list[str]) -> tuple[bool, list[str]]:
    """Return (ok, errors) for a proposed set of garment categories so we never
    render an unrealistic look (e.g. two pairs of trousers, or eight shirts)."""
    errors: list[str] = []
    counts: dict[str, int] = {}
    for cat in categories:
        counts[cat] = counts.get(cat, 0) + 1

    if not categories:
        return False, ["Pick at least one item to try on."]
    if len(categories) > MAX_ITEMS:
<<<<<<< Updated upstream
        errors.append(f"Keep a look to {MAX_ITEMS} pieces or fewer.")
=======
        errors.append(f"That's a lot — keep a look to {MAX_ITEMS} pieces or fewer.")
>>>>>>> Stashed changes

    for cat, limit in _LIMITS.items():
        if counts.get(cat, 0) > limit:
            label = cat.lower()
            errors.append(
                f"Only {limit} {label} piece{'s' if limit > 1 else ''} per look."
            )

    if counts.get("Dresses", 0) and (counts.get("Tops", 0) or counts.get("Bottoms", 0)):
<<<<<<< Updated upstream
        errors.append("A dress is a full look. Drop the separate top or bottoms.")
=======
        errors.append("A dress is a full look — drop the separate top or bottoms.")
>>>>>>> Stashed changes

    if not any(counts.get(cat, 0) for cat in _MAIN):
        errors.append("Add a main piece (a top, bottoms, dress or jacket).")

    return (len(errors) == 0), errors


# --------------------------------------------------------------- generation ---


def _outfit_prompt(
    items: list[dict],
    note: str,
    is_mannequin: bool = False,
    gender: str = "neutral",
) -> str:
    names = ", ".join(
        (it.get("name") or it.get("category") or "item") for it in items
    )
    # We keep the figure's identity (face/hair/skin/body) but deliberately
<<<<<<< Updated upstream
    # RE-POSE it.
    pose = (
        " Pose the figure in a relaxed, confident, editorial fashion stance. A "
=======
    # RE-POSE it — a stylish editorial stance reads far better than the stiff,
    # mundane straight-on pose the body model was generated in.
    pose = (
        " Pose the figure in a relaxed, confident, editorial fashion stance — a "
>>>>>>> Stashed changes
        "natural model pose with a little movement and attitude (for example "
        "weight shifted onto one leg, a hand resting easily, a slight turn of "
        "the shoulders) — not a stiff, flat, mundane front-facing stand. Show "
        "the whole figure head-to-toe, fully in frame."
    )
    # The subject clause is the crux: if the body model is a mannequin we must
    # tell the image model to KEEP it a mannequin. Without this, "realistic,
    # photo-quality" makes gpt-image-2 turn the faceless dress form into a real
    # human wearing the clothes.
    if is_mannequin:
        subject = (
            "Generate a realistic, photo-quality full-length image of the "
            "faceless fashion display MANNEQUIN (a smooth, matte, featureless "
<<<<<<< Updated upstream
            "dress form, NOT a real human being) shown in the FIRST image "
=======
            "dress form — NOT a real human being) shown in the FIRST image "
>>>>>>> Stashed changes
            "wearing ALL of the clothing items shown in the following images "
            "together as a single, coherent outfit. Keep it a mannequin: "
            "preserve the same matte surface, simplified featureless face and "
            "body shape. Do NOT turn it into a real person, and do NOT add "
            "skin, hair or human facial features."
        )
    else:
        subject = (
            "Generate a realistic, photo-quality full-length image of the "
            "person in the FIRST image wearing ALL of the clothing items shown "
            "in the following images together as a single, coherent outfit. "
            "Keep the person's face, hair, skin tone and body shape unchanged."
        )

<<<<<<< Updated upstream
    
=======
    # A slightly more tailored silhouette flatters the figure and tests better
    # with women — kept tasteful and true to each garment's real cut.
>>>>>>> Stashed changes
    fit = ""
    if gender == "female":
        fit = (
            " Tailor the garments with a flattering, slightly more fitted "
            "silhouette that gently follows the figure's natural curves, while "
            "keeping the look tasteful and modest and staying true to each "
            "garment's real cut, length and proportions."
        )

    prompt = (
        subject
        + pose
        + " Use a clean, natural studio background. Layer the garments "
        "naturally and correctly — outerwear over tops, footwear on the feet, "
        "sensible tucking and proportions — with realistic draping, folds, "
        "perspective and lighting. Preserve every garment's colour, pattern and "
        "texture."
        + fit
        + " Do not invent extra clothing the images don't show, and do not add "
        f"any text, logos or watermarks. The items to wear: {names}."
    )
    note = (note or "").strip()
    if note:
        prompt += f" Additional styling notes: {note[:300]}"
    return prompt


async def generate_outfit_image(
    body_png: bytes,
    garment_pngs: list[bytes],
    items: list[dict],
    note: str,
    is_mannequin: bool = False,
    gender: str = "neutral",
) -> bytes:
    """Render the body model wearing all garments. The body model is the first
    image; each garment follows."""
    files = [("image[]", ("model.png", body_png, "image/png"))]
    for idx, garment in enumerate(garment_pngs):
        files.append(("image[]", (f"garment{idx}.png", garment, "image/png")))

    data = {
        "model": GPT_IMAGE_MODEL,
        "prompt": _outfit_prompt(items, note, is_mannequin, gender),
        "size": _SIZE,
        "n": "1",
    }
    headers = {"Authorization": f"Bearer {settings.openai_api_key}"}
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                OPENAI_EDITS_URL, headers=headers, data=data, files=files
            )
    except httpx.RequestError as exc:
<<<<<<< Updated upstream
        raise RuntimeError(f"Image model unreachable: {_describe(exc)}") from exc
=======
        raise RuntimeError(f"Image model unreachable: {exc}") from exc
>>>>>>> Stashed changes
    if response.status_code >= 400:
        detail = "Could not generate your look."
        try:
            error = response.json().get("error")
            if isinstance(error, dict) and error.get("message"):
                detail = error["message"]
        except ValueError:
            pass
        raise RuntimeError(f"{response.status_code}: {detail}")
    try:
        return base64.b64decode(response.json()["data"][0]["b64_json"])
    except (KeyError, IndexError, ValueError) as exc:
        raise RuntimeError(f"Unexpected image response: {exc}") from exc


# ------------------------------------------------------------------- naming ---

_NAME_PROMPT = (
    "You name fashion outfits. Given the garments below, return a short, "
    "catchy, editorial outfit name of 2-4 words (e.g. \"Easy Monday Layers\", "
    "\"Soft Neutral Tailoring\"). Avoid quotes and emojis. Return JSON only: "
    '{"name":"<name>"}.\nGarments: '
)


def _fallback_name(items: list[dict]) -> str:
    formality = next(
        (it.get("formality") for it in items if it.get("formality")), None
    )
    base = formality or "Everyday"
    return f"{base} look".strip().title()


async def name_outfit(items: list[dict]) -> str:
    """Ask Gemini for a short outfit name; fall back to a heuristic on any
    failure (naming must never block saving a finished look)."""
    if not settings.gemini_api_key:
        return _fallback_name(items)

    descriptors = "; ".join(
        ", ".join(
            str(v)
            for v in (
                it.get("name"),
                it.get("primary_color"),
                it.get("category"),
                it.get("formality"),
            )
            if v
        )
        for it in items
    )
    body = {
        "contents": [{"parts": [{"text": _NAME_PROMPT + descriptors}]}],
        "generationConfig": {"responseMimeType": "application/json", "temperature": 0.7},
    }
    try:
        async with httpx.AsyncClient(timeout=_GEMINI_TIMEOUT) as client:
            response = await client.post(
                GEMINI_URL, params={"key": settings.gemini_api_key}, json=body
            )
        if response.status_code >= 400:
            return _fallback_name(items)
        text = response.json()["candidates"][0]["content"]["parts"][0]["text"]
        name = str(json.loads(text).get("name", "")).strip()
        return name[:60] if name else _fallback_name(items)
    except Exception as exc:  # noqa: BLE001
        log.warning("Outfit naming failed, using fallback: %s", exc)
        return _fallback_name(items)


# --------------------------------------------------------- background tasks ---

_tasks: set[asyncio.Task] = set()
_active: set[str] = set()


<<<<<<< Updated upstream
def _describe(exc: Exception) -> str:
    """A useful one-liner for an exception. httpx timeout errors stringify to an
    empty message, so fall back to the class name (e.g. 'ReadTimeout')."""
    return str(exc) or exc.__class__.__name__


def _retryable(exc: Exception) -> bool:
    """Only retry transient failures: a transport/timeout error, or a 5xx from
    the image API. A 4xx (e.g. a safety rejection) won't pass on retry."""
    text = str(exc).lower()
    if any(w in text for w in ("unreachable", "timeout", "timed out")):
        return True
    head = text.split(":", 1)[0].strip()
    return head.isdigit() and head.startswith("5")


=======
>>>>>>> Stashed changes
async def _run_outfit(
    token: str,
    user_id: str,
    outfit_id: str,
    body_url: str,
    items: list[dict],
    note: str,
    is_mannequin: bool,
    gender: str,
) -> None:
<<<<<<< Updated upstream
    last_error: Exception | None = None
    for attempt in range(1, _MAX_ATTEMPTS + 1):
        try:
            body_raw = await sb.download_bytes(body_url)
            body_png = await asyncio.to_thread(to_png, body_raw)

            garment_pngs: list[bytes] = []
            for it in items:
                url = it.get("image_url") or it.get("original_image_url")
                if not url:
                    continue
                raw = await sb.download_bytes(url)
                garment_pngs.append(await asyncio.to_thread(to_png, raw))
            if not garment_pngs:
                raise RuntimeError("None of the selected items had a usable image.")

            # Generate the look and name it concurrently.
            image, name = await asyncio.gather(
                generate_outfit_image(
                    body_png, garment_pngs, items, note, is_mannequin, gender
                ),
                name_outfit(items),
            )
            url = await sb.upload_image(
                token, "try-ons", image, "image/png", folder=user_id
            )
            await sb.update_outfit(
                token, outfit_id, {"status": "ready", "image_url": url, "name": name}
            )
            return
        except Exception as exc:  # noqa: BLE001
            last_error = exc
            log.error(
                "Outfit %s attempt %s failed: %s",
                outfit_id, attempt, _describe(exc),
            )
            if not _retryable(exc):
                break
            if attempt < _MAX_ATTEMPTS:
                await asyncio.sleep(2.0 * attempt)

    await _fail(token, outfit_id, _friendly_error(last_error or RuntimeError()))
=======
    try:
        body_raw = await sb.download_bytes(body_url)
        body_png = await asyncio.to_thread(to_png, body_raw)

        garment_pngs: list[bytes] = []
        for it in items:
            url = it.get("image_url") or it.get("original_image_url")
            if not url:
                continue
            raw = await sb.download_bytes(url)
            garment_pngs.append(await asyncio.to_thread(to_png, raw))
        if not garment_pngs:
            raise RuntimeError("None of the selected items had a usable image.")

        # Generate the look and name it concurrently.
        image, name = await asyncio.gather(
            generate_outfit_image(
                body_png, garment_pngs, items, note, is_mannequin, gender
            ),
            name_outfit(items),
        )
        url = await sb.upload_image(
            token, "try-ons", image, "image/png", folder=user_id
        )
        await sb.update_outfit(
            token, outfit_id, {"status": "ready", "image_url": url, "name": name}
        )
    except Exception as exc:  # noqa: BLE001
        log.error("Outfit %s failed: %s", outfit_id, exc)
        await _fail(token, outfit_id, _friendly_error(exc))
>>>>>>> Stashed changes


async def _fail(token: str, outfit_id: str, message: str) -> None:
    try:
        await sb.update_outfit(
            token, outfit_id, {"status": "failed", "error": message}
        )
    except Exception as exc:  # noqa: BLE001
        log.error("Could not mark outfit %s failed: %s", outfit_id, exc)


def _friendly_error(exc: Exception) -> str:
    text = str(exc).lower()
    if "unreachable" in text or "timeout" in text or "timed out" in text:
<<<<<<< Updated upstream
        return "The image service timed out. Please try again."
    if "safety" in text or "rejected" in text or "moderation" in text:
        return "That combination was rejected. Try different pieces."
    return "Couldn't generate this look. Please try again."
=======
        return "The image service timed out — please try again."
    if "safety" in text or "rejected" in text or "moderation" in text:
        return "That combination was rejected — try different pieces."
    return "Couldn't generate this look — please try again."
>>>>>>> Stashed changes


def schedule_outfit(
    token: str,
    user_id: str,
    outfit_id: str,
    body_url: str,
    items: list[dict],
    note: str,
    is_mannequin: bool = False,
    gender: str = "neutral",
) -> None:
    if outfit_id in _active:
        return
    _active.add(outfit_id)

    async def _guarded() -> None:
        try:
            await asyncio.wait_for(
                _run_outfit(
                    token,
                    user_id,
                    outfit_id,
                    body_url,
                    items,
                    note,
                    is_mannequin,
                    gender,
                ),
                timeout=_ITEM_TIMEOUT,
            )
        except asyncio.TimeoutError:
            log.error("Outfit %s timed out", outfit_id)
<<<<<<< Updated upstream
            await _fail(token, outfit_id, "This look took too long. Please retry.")
=======
            await _fail(token, outfit_id, "This look took too long — please retry.")
>>>>>>> Stashed changes
        finally:
            _active.discard(outfit_id)

    task = asyncio.create_task(_guarded())
    _tasks.add(task)
    task.add_done_callback(_tasks.discard)
