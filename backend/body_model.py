<<<<<<< Updated upstream
"""Body model creation.

From a full-body photo plus height and gender, we render a full-length fit
model of the same person, used in try-ons to approximate their proportions
instead of a generic mannequin. When the user skips their photo we fall back to
a gender mannequin that is generated once and cached in `mannequins` for reuse.
=======
"""Body model creation — a personalised AI "styling double".

From a full-body photo plus height + gender we render a clean, full-length fit
model of the same person, used in try-ons to approximate their proportions
instead of a generic mannequin. When the user skips their photo we fall back to
a gender mannequin that is generated once and cached in `mannequins` for reuse.

Generation runs in the background (the same fire-and-forget pattern as
`ai_pipeline`): the `body_models` row flips status processing -> ready/failed,
and the frontend long-polls `GET /body-model` until it settles.
>>>>>>> Stashed changes
"""

import asyncio
import base64
import logging

import httpx

import supabase_auth as sb
from ai_pipeline import to_png
from config import settings

log = logging.getLogger("fitcheck.bodymodel")

OPENAI_EDITS_URL = "https://api.openai.com/v1/images/edits"
OPENAI_GENERATIONS_URL = "https://api.openai.com/v1/images/generations"
GPT_IMAGE_MODEL = "gpt-image-2"
_SIZE = "1024x1536"  # tall portrait — a full-length standing figure

_TIMEOUT = httpx.Timeout(180.0, connect=15.0)
<<<<<<< Updated upstream
_MAX_ATTEMPTS = 2  # one automatic retry, so a transient hiccup isn't fatal
# Hard cap so a hung provider call can't spin forever. Must exceed
# _MAX_ATTEMPTS * the per-call read timeout, or a retry gets killed mid-flight.
_ITEM_TIMEOUT = 400.0
=======
_ITEM_TIMEOUT = 200.0  # hard cap so a hung provider call can't spin forever
>>>>>>> Stashed changes

_GENDER_KEYS = {"male", "female", "neutral"}


def configured() -> bool:
    return bool(settings.openai_api_key)


<<<<<<< Updated upstream
def _describe(exc: Exception) -> str:
    """A useful one-liner for an exception. httpx timeout errors stringify to an
    empty message, so fall back to the class name (e.g. 'ReadTimeout')."""
    return str(exc) or exc.__class__.__name__


=======
>>>>>>> Stashed changes
def normalize_gender(gender: str | None) -> str:
    """Map any gender answer onto the three mannequin buckets we cache."""
    g = (gender or "").strip().lower()
    if g in {"male", "man", "men", "menswear", "m"}:
        return "male"
    if g in {"female", "woman", "women", "womenswear", "f"}:
        return "female"
    return "neutral"


# ----------------------------------------------------------------- prompts ---

# Prompts are deliberately phrased so the figure is unambiguously, modestly
# CLOTHED — a fully-dressed apparel display, not a bare body — otherwise the
# image model's output moderation rejects a full-length figure as unsafe.
_FIT_MODEL_PROMPT = (
    "You are a fashion fit-modeling tool. From the full-body photo provided, "
    "create a clean, photorealistic, full-length standing portrait of the SAME "
    "person to use as their personal fit model. THE TOP PRIORITY is to "
    "reproduce this person's REAL body exactly as it appears in the photo — do "
    "NOT slim, smooth, lengthen, idealize, or otherwise flatter them. "
    "Faithfully match their overall build (e.g. slim, average, athletic, "
    "curvy, or fuller-figured), their height-to-width ratio, shoulder width, "
    "chest, waist and hip width, torso length, the length and thickness of "
    "their arms and legs, their posture and how their weight is carried, as "
    "well as their face, hair, and skin tone. The person is about {height} cm "
    "tall{gender_clause}; keep all proportions consistent with the photo and "
    "with that height. Dress the figure modestly but in close-fitting, "
    "body-following plain neutral clothing so the true silhouette stays clearly "
    "visible — a fitted plain crew-neck t-shirt and fitted plain trousers or "
    "leggings with plain flat shoes. Do NOT use baggy, loose, oversized, or "
    "draping fabric that would hide the body shape. Show the entire figure from "
    "head to toe, centered and fully in frame, in a relaxed, neutral, "
    "front-facing standing pose with arms slightly away from the sides so "
    "clothing can be tried on later. Plain seamless light studio background, "
    "soft even lighting. No nudity, no text, no logos, no watermarks."
)

# Filled into {gender_clause} above. Neutral stays empty so we never assert a
# gender the user didn't give — the photo carries the real build either way.
_GENDER_CLAUSE = {
    "male": " and has a male build",
    "female": " and has a female build",
    "neutral": "",
}

_MANNEQUIN_PROMPT = (
    "A full-length product photograph of a plain, fully-clothed {style} "
    "fashion display mannequin (a neutral matte dress form) standing upright "
    "in a relaxed, front-facing pose with arms slightly away from the sides. "
    "It is dressed modestly in simple plain light-grey clothing — a plain "
    "crew-neck t-shirt and plain straight trousers with plain flat shoes. "
    "Smooth matte neutral mannequin surface, simplified featureless face, no "
    "exposed skin and no nudity. Plain seamless light-grey studio background, "
    "soft even studio lighting, the figure centered and fully in frame from "
    "head to toe. Clean e-commerce apparel display. No text, no logos, no "
    "watermark."
)

_MANNEQUIN_WORDS = {
    "male": "men's-wear",
    "female": "women's-wear",
    "neutral": "unisex",
}


class BodyModelError(Exception):
    def __init__(self, message: str, retryable: bool = True):
        super().__init__(message)
        self.retryable = retryable


# ----------------------------------------------------------- openai helpers ---


def _b64_from(response: httpx.Response) -> bytes:
    if response.status_code >= 400:
        detail = response.text[:400]
        raise BodyModelError(
            f"Image model error {response.status_code}: {detail}",
            retryable=response.status_code == 429 or response.status_code >= 500,
        )
    try:
        return base64.b64decode(response.json()["data"][0]["b64_json"])
    except (KeyError, IndexError, ValueError) as exc:
        raise BodyModelError(f"Unexpected image response: {exc}") from exc


async def _generate_fit_model(photo_png: bytes, height: int, gender: str) -> bytes:
    """Edit the user's photo into a clean full-length fit model."""
    gender_clause = _GENDER_CLAUSE.get(normalize_gender(gender), "")
    prompt = _FIT_MODEL_PROMPT.format(height=height, gender_clause=gender_clause)
    files = [("image[]", ("source.png", photo_png, "image/png"))]
    data = {"model": GPT_IMAGE_MODEL, "prompt": prompt, "size": _SIZE, "n": "1"}
    headers = {"Authorization": f"Bearer {settings.openai_api_key}"}
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                OPENAI_EDITS_URL, headers=headers, data=data, files=files
            )
    except httpx.RequestError as exc:
<<<<<<< Updated upstream
        raise BodyModelError(f"Image model unreachable: {_describe(exc)}") from exc
=======
        raise BodyModelError(f"Image model unreachable: {exc}") from exc
>>>>>>> Stashed changes
    return _b64_from(response)


async def _generate_mannequin(gender: str) -> bytes:
    """Generate a gender mannequin from scratch (no source image)."""
    style = _MANNEQUIN_WORDS.get(gender, _MANNEQUIN_WORDS["neutral"])
    prompt = _MANNEQUIN_PROMPT.format(style=style)
    # The generations endpoint takes a JSON body, so `n` must be a real int
    # (unlike the multipart /edits endpoint where form strings are accepted).
    payload = {"model": GPT_IMAGE_MODEL, "prompt": prompt, "size": _SIZE, "n": 1}
    headers = {
        "Authorization": f"Bearer {settings.openai_api_key}",
        "Content-Type": "application/json",
    }
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                OPENAI_GENERATIONS_URL, headers=headers, json=payload
            )
    except httpx.RequestError as exc:
<<<<<<< Updated upstream
        raise BodyModelError(f"Image model unreachable: {_describe(exc)}") from exc
=======
        raise BodyModelError(f"Image model unreachable: {exc}") from exc
>>>>>>> Stashed changes
    return _b64_from(response)


# Mannequins are NOT generated at request time — they are pre-seeded once by
# `seed_assets.py` (which calls `_generate_mannequin` above). The mannequin
# endpoint only reads the cache, so no user ever triggers a generation.


# --------------------------------------------------------- background tasks ---

_tasks: set[asyncio.Task] = set()
_active: set[str] = set()


async def _run_fit_model(
    token: str, user_id: str, model_id: str, original_url: str, height: int, gender: str
) -> None:
<<<<<<< Updated upstream
    last_error: Exception | None = None
    for attempt in range(1, _MAX_ATTEMPTS + 1):
        try:
            original = await sb.download_bytes(original_url)
            original_png = await asyncio.to_thread(to_png, original)
            generated = await _generate_fit_model(original_png, height, gender)
            # The generation succeeded — make the save itself resilient too, so a
            # blip uploading the finished image doesn't throw away the result.
            url = await sb.upload_image(
                token, "body-models", generated, "image/png", folder=user_id
            )
            await sb.update_body_model(
                token, model_id, {"status": "ready", "generated_image_url": url}
            )
            return
        except BodyModelError as exc:
            last_error = exc
            log.error(
                "Body model %s attempt %s failed: %s",
                model_id, attempt, _describe(exc),
            )
            if not exc.retryable:
                break  # a safety/4xx rejection won't pass on retry
        except sb.AuthError as exc:
            last_error = exc
            log.error(
                "Body model %s attempt %s storage error: %s",
                model_id, attempt, _describe(exc),
            )
        except Exception as exc:  # noqa: BLE001
            last_error = exc
            log.error(
                "Body model %s attempt %s crashed: %s",
                model_id, attempt, _describe(exc),
            )
        if attempt < _MAX_ATTEMPTS:
            await asyncio.sleep(2.0 * attempt)

    await _fail(token, model_id, _final_message(last_error))


def _final_message(exc: Exception | None) -> str:
    if isinstance(exc, BodyModelError):
        return _friendly_error(exc)
    if isinstance(exc, sb.AuthError):
        return "Couldn't save your model — please retry."
    return "Couldn't create your model — please retry."
=======
    try:
        original = await sb.download_bytes(original_url)
        original_png = await asyncio.to_thread(to_png, original)
        generated = await _generate_fit_model(original_png, height, gender)
        url = await sb.upload_image(
            token, "body-models", generated, "image/png", folder=user_id
        )
        await sb.update_body_model(
            token, model_id, {"status": "ready", "generated_image_url": url}
        )
    except BodyModelError as exc:
        log.error("Body model %s failed: %s", model_id, exc)
        await _fail(token, model_id, _friendly_error(exc))
    except sb.AuthError as exc:
        log.error("Body model %s storage error: %s", model_id, exc)
        await _fail(token, model_id, "Couldn't save your model — please retry.")
    except Exception as exc:  # noqa: BLE001
        log.error("Body model %s crashed: %s", model_id, exc)
        await _fail(token, model_id, "Couldn't create your model — please retry.")
>>>>>>> Stashed changes


async def _fail(token: str, model_id: str, message: str) -> None:
    try:
        await sb.update_body_model(
            token, model_id, {"status": "failed", "error": message}
        )
    except Exception as exc:  # noqa: BLE001
        log.error("Could not mark body model %s failed: %s", model_id, exc)


def _friendly_error(exc: BodyModelError) -> str:
    text = str(exc).lower()
    if "unreachable" in text or "timeout" in text or "timed out" in text:
        return "The image service timed out — please retry."
    if "safety" in text or "rejected" in text or "moderation" in text:
        return "That photo was rejected — try a clearer full-body photo."
    return "Couldn't create your model — please retry."


def _schedule(coro_factory, key: str) -> None:
    if key in _active:
        log.info("Skipping duplicate body-model schedule for %s", key)
        return
    _active.add(key)

    async def _guarded() -> None:
        try:
            await asyncio.wait_for(coro_factory(), timeout=_ITEM_TIMEOUT)
        except asyncio.TimeoutError:
            log.error("Body model %s timed out", key)
        finally:
            _active.discard(key)

    task = asyncio.create_task(_guarded())
    _tasks.add(task)
    task.add_done_callback(_tasks.discard)


def schedule_fit_model(
    token: str, user_id: str, model_id: str, original_url: str, height: int, gender: str
) -> None:
    _schedule(
        lambda: _run_fit_model(token, user_id, model_id, original_url, height, gender),
        model_id,
    )
