"""Body model endpoints.

The frontend posts a full-body photo (or asks for a mannequin); the backend
stores it, creates a `body_models` row, and runs generation in the background.
<<<<<<< Updated upstream
=======
The client long-polls GET /body-model until the row is ready or failed.
>>>>>>> Stashed changes
"""

import logging

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

import body_model as bm
import supabase_auth as sb
from auth_router import current_session

router = APIRouter(prefix="/body-model", tags=["body-model"])
log = logging.getLogger("fitcheck.bodymodel")

MAX_BYTES = 15 * 1024 * 1024
ALLOWED_TYPES = {"image/png", "image/jpeg", "image/webp"}
MIN_HEIGHT, MAX_HEIGHT = 100, 250


class MannequinIn(BaseModel):
    gender: str | None = None
    height_cm: int | None = None


class DetailsIn(BaseModel):
    height_cm: int | None = None
    gender: str | None = None


def _require_ai() -> None:
    if not bm.configured():
        raise HTTPException(
            status_code=503,
            detail="Body model creation isn't configured yet. Add an OpenAI API "
<<<<<<< Updated upstream
            "key to the backend.",
=======
            "key to the backend, or skip this step for now.",
>>>>>>> Stashed changes
        )


async def _save_body_prefs(
    token: str, user_id: str, height: int, gender: str
) -> None:
    """Best-effort: remember height + gender for resume / reuse. user_id is
    required so the row passes the `user_id = auth.uid()` RLS check."""
    try:
        await sb.upsert_preferences(
            token,
            {"user_id": user_id, "height_cm": height, "body_gender": gender},
        )
    except sb.AuthError as exc:
        log.warning("Could not persist body prefs: %s", exc)


@router.get("")
async def get_model(session: tuple[dict, str] = Depends(current_session)):
    user, token = session
    try:
        model = await sb.get_latest_body_model(token, user["id"])
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"model": model}


@router.patch("")
async def update_details(
    body: DetailsIn, session: tuple[dict, str] = Depends(current_session)
):
<<<<<<< Updated upstream
    """Edit the height / body type of the current model in place. 
    For a mannequin, switching body type also swaps to that
=======
    """Edit the height / body type of the current model in place — no
    regeneration. For a mannequin, switching body type also swaps to that
>>>>>>> Stashed changes
    gender's cached mannequin image so the figure matches. The values are
    mirrored to `user_preferences` so future try-ons and generations reuse them."""
    user, token = session
    try:
        model = await sb.get_latest_body_model(token, user["id"])
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not model:
        raise HTTPException(
            status_code=404, detail="You don't have a body model to update yet."
        )

    patch: dict = {}

    if body.height_cm is not None:
        if not (MIN_HEIGHT <= body.height_cm <= MAX_HEIGHT):
            raise HTTPException(
                status_code=422,
                detail=f"Height must be between {MIN_HEIGHT} and {MAX_HEIGHT} cm.",
            )
        patch["height_cm"] = body.height_cm

    if body.gender is not None:
        gender = bm.normalize_gender(body.gender)
        patch["gender"] = gender
        # Keep a mannequin's image in step with its body type.
        if model.get("is_mannequin") and gender != model.get("gender"):
            try:
                cached = await sb.get_mannequin(token, gender)
            except sb.AuthError as error:
                raise HTTPException(status_code=error.status, detail=error.message)
            if not cached or not cached.get("image_url"):
                raise HTTPException(
                    status_code=503,
                    detail="That mannequin isn't ready yet — please try again shortly.",
                )
            patch["generated_image_url"] = cached["image_url"]

    if not patch:
        return {"model": model}

    try:
        updated = await sb.update_body_model(token, model["id"], patch)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)

    merged = {**model, **patch}
    await _save_body_prefs(
        token,
        user["id"],
        merged.get("height_cm") or 170,
        bm.normalize_gender(merged.get("gender")),
    )
    return {"model": updated or merged}


@router.post("/generate")
async def generate(
    photo: UploadFile = File(...),
    height_cm: int = Form(170),
    gender: str = Form("neutral"),
    session: tuple[dict, str] = Depends(current_session),
):
    """Upload a full-body photo and kick off fit-model generation."""
    _require_ai()
    user, token = session

    if not (MIN_HEIGHT <= height_cm <= MAX_HEIGHT):
        raise HTTPException(
            status_code=422,
            detail=f"Height must be between {MIN_HEIGHT} and {MAX_HEIGHT} cm.",
        )

    content_type = (photo.content_type or "").lower()
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail="Photo must be PNG, JPG or WebP.")
    data = await photo.read()
    if not data:
        raise HTTPException(status_code=400, detail="The photo could not be read.")
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Photo is larger than 15 MB.")

    gender = bm.normalize_gender(gender)

    try:
        original_url = await sb.upload_image(
            token, "body-models", data, content_type, folder=user["id"]
        )
        model = await sb.create_body_model(
            token,
            {
                "user_id": user["id"],
                "status": "processing",
                "original_image_url": original_url,
                "height_cm": height_cm,
                "gender": gender,
                "is_mannequin": False,
            },
        )
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not model:
        raise HTTPException(status_code=500, detail="Could not start your model.")

    await _save_body_prefs(token, user["id"], height_cm, gender)
    bm.schedule_fit_model(
        token, user["id"], model["id"], original_url, height_cm, gender
    )
    return {"model": model}


@router.post("/mannequin")
async def mannequin(
    body: MannequinIn, session: tuple[dict, str] = Depends(current_session)
):
<<<<<<< Updated upstream
    """Use a pre-seeded gender mannequin instead of a personal photo."""
=======
    """Use a pre-seeded gender mannequin instead of a personal photo. This only
    reads the shared cache (seeded by `seed_assets.py`) — it never generates —
    so the user gets a ready model instantly."""
>>>>>>> Stashed changes
    user, token = session
    gender = bm.normalize_gender(body.gender)
    height = body.height_cm if body.height_cm else 170

    try:
        cached = await sb.get_mannequin(token, gender)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not cached or not cached.get("image_url"):
        raise HTTPException(
            status_code=503,
<<<<<<< Updated upstream
            detail="Mannequins aren't ready yet. Please try again shortly or "
=======
            detail="Mannequins aren't ready yet. Please try again shortly, or "
>>>>>>> Stashed changes
            "upload a full-body photo instead.",
        )

    try:
        model = await sb.create_body_model(
            token,
            {
                "user_id": user["id"],
                "status": "ready",
                "generated_image_url": cached["image_url"],
                "height_cm": height,
                "gender": gender,
                "is_mannequin": True,
            },
        )
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not model:
        raise HTTPException(status_code=500, detail="Could not set up a mannequin.")

    await _save_body_prefs(token, user["id"], height, gender)
    return {"model": model}
