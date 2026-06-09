"""Virtual try-on generation.

Takes a photo of the signed-in user (waist up) and an image of a clothing item,
and asks OpenAI's image model to render the garment on the person. The frontend
only ever sends two image files; the OpenAI key stays on the backend.
"""

import httpx
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from auth_router import current_user
from config import settings

router = APIRouter(prefix="/tryon", tags=["tryon"])

OPENAI_EDITS_URL = "https://api.openai.com/v1/images/edits"
MAX_BYTES = 12 * 1024 * 1024  # 12 MB per image
ALLOWED_TYPES = {"image/png", "image/jpeg", "image/webp"}

# Generation can take the better part of a minute, so give it plenty of room.
_TIMEOUT = httpx.Timeout(180.0, connect=15.0)

_PROMPT = (
    "Generate a realistic, photo-quality image of the person shown in the first "
    "image wearing the clothing item shown in the second image. Keep the "
    "person's face, hair, skin tone, body shape and pose unchanged, and keep a "
    "clean, natural background. Fit the garment onto their upper body so it "
    "drapes and folds naturally with correct proportions, perspective and "
    "lighting. Preserve the garment's colour, pattern and texture. Do not add "
    "any text, logos or watermarks."
)


async def _read_image(upload: UploadFile, label: str) -> tuple[str, bytes, str]:
    """Validate an uploaded image and return (filename, bytes, content_type)."""
    content_type = (upload.content_type or "").lower()
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=415,
            detail=f"{label} must be a PNG, JPG or WebP image.",
        )
    data = await upload.read()
    if not data:
        raise HTTPException(status_code=400, detail=f"{label} could not be read.")
    if len(data) > MAX_BYTES:
        raise HTTPException(
            status_code=413, detail=f"{label} is larger than 12 MB."
        )
    return upload.filename or f"{label}.png", data, content_type


@router.post("/generate")
async def generate_tryon(
    person: UploadFile = File(...),
    garment: UploadFile = File(...),
    note: str = Form(""),
    _user: dict = Depends(current_user),
):
    """Render the garment on the person and return a base64 data URL."""
    if not settings.openai_api_key:
        raise HTTPException(
            status_code=503,
            detail="Virtual try on is not configured yet. Add an OpenAI API key "
            "to the backend to enable it.",
        )

    person_name, person_bytes, person_type = await _read_image(person, "Your photo")
    garment_name, garment_bytes, garment_type = await _read_image(
        garment, "The clothing image"
    )

    prompt = _PROMPT
    cleaned_note = note.strip()
    if cleaned_note:
        prompt += f" Additional styling notes: {cleaned_note[:400]}"

    files = [
        ("image[]", (person_name, person_bytes, person_type)),
        ("image[]", (garment_name, garment_bytes, garment_type)),
    ]
    data = {
        "model": "gpt-image-1",
        "prompt": prompt,
        "size": "1024x1536",
        "n": "1",
    }
    headers = {"Authorization": f"Bearer {settings.openai_api_key}"}

    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                OPENAI_EDITS_URL, headers=headers, data=data, files=files
            )
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=503,
            detail="The image service is unavailable right now. Please try again.",
        ) from exc

    if response.status_code >= 400:
        detail = "Could not generate your look. Please try different images."
        try:
            error = response.json().get("error")
            if isinstance(error, dict) and error.get("message"):
                detail = error["message"]
        except ValueError:
            pass
        raise HTTPException(status_code=502, detail=detail)

    try:
        b64 = response.json()["data"][0]["b64_json"]
    except (KeyError, IndexError, TypeError, ValueError):
        raise HTTPException(
            status_code=502,
            detail="The image service returned an unexpected response.",
        )

    return {"image": f"data:image/png;base64,{b64}"}
