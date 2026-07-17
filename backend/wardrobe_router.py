"""Wardrobe CRUD + garment image upload.

The frontend never touches Supabase directly: it calls these endpoints, and the
backend reads/writes the `wardrobe_items` table and the `wardrobe` storage
bucket using the caller's own JWT, so row-level security scopes everything to
that user. See backend/sql/0002_wardrobe.sql for the schema. The AI extraction
pipeline (next pass) will reuse the same create/update endpoints.
"""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel

import ai_pipeline as ai
import starter
import supabase_auth as sb
from auth_router import current_session

router = APIRouter(prefix="/wardrobe", tags=["wardrobe"])

# Most photos a single upload batch can carry (a per-request guard, not a
# per-account cap — the wardrobe itself is unlimited and free).
MAX_BATCH = 10
# A 'processing' item older than this is treated as stale and re-queued.
RESUME_STALE_SECONDS = 180

MAX_BYTES = 12 * 1024 * 1024  # 12 MB
ALLOWED_TYPES = {"image/png", "image/jpeg", "image/webp"}


class WardrobeItemIn(BaseModel):
    """Everything an item can carry. Manual add sets only a few fields; the AI
    pass fills the rest. Unset fields stay null/empty in the database."""

    name: str
    category: str
    subcategory: str | None = None
    image_url: str | None = None
    original_image_url: str | None = None
    department: str | None = None
    primary_color: str | None = None
    secondary_color: str | None = None
    palette: list[str] | None = None
    pattern: str | None = None
    fabric: str | None = None
    formality: str | None = None
    fit: str | None = None
    silhouette: str | None = None
    sleeve_length: str | None = None
    neckline: str | None = None
    item_length: str | None = None
    occasions: list[str] | None = None
    weather_tags: list[str] | None = None
    source: str = "manual"
    status: str = "ready"


class WardrobeItemUpdate(BaseModel):
    """A patch — every field optional. Used for rename, recolor, mark-worn, etc."""

    name: str | None = None
    category: str | None = None
    subcategory: str | None = None
    image_url: str | None = None
    department: str | None = None
    primary_color: str | None = None
    secondary_color: str | None = None
    palette: list[str] | None = None
    pattern: str | None = None
    fabric: str | None = None
    formality: str | None = None
    fit: str | None = None
    silhouette: str | None = None
    sleeve_length: str | None = None
    neckline: str | None = None
    item_length: str | None = None
    occasions: list[str] | None = None
    weather_tags: list[str] | None = None
    worn_count: int | None = None
    status: str | None = None


class BulkDeleteIn(BaseModel):
    ids: list[str]


class UrlIn(BaseModel):
    url: str


class ProcessItemIn(BaseModel):
    original_image_url: str
    category: str


class ProcessIn(BaseModel):
    items: list[ProcessItemIn]


@router.get("/items")
async def list_items(session: tuple[dict, str] = Depends(current_session)):
    user, token = session
    try:
        items = await sb.list_wardrobe_items(token, user["id"])
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"items": items}


@router.post("/items")
async def create_item(
    item: WardrobeItemIn, session: tuple[dict, str] = Depends(current_session)
):
    user, token = session

    payload = {"user_id": user["id"], **item.model_dump(exclude_none=True)}
    try:
        saved = await sb.create_wardrobe_item(token, payload)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"item": saved}


@router.get("/items/{item_id}")
async def get_item(
    item_id: str, session: tuple[dict, str] = Depends(current_session)
):
    _user, token = session
    try:
        item = await sb.get_wardrobe_item(token, item_id)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found.")
    return {"item": item}


@router.patch("/items/{item_id}")
async def update_item(
    item_id: str,
    patch: WardrobeItemUpdate,
    session: tuple[dict, str] = Depends(current_session),
):
    _user, token = session
    changes = patch.model_dump(exclude_none=True)
    if not changes:
        raise HTTPException(status_code=422, detail="No changes provided.")
    try:
        item = await sb.update_wardrobe_item(token, item_id, changes)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found.")
    return {"item": item}


@router.post("/items/bulk-delete")
async def bulk_delete(
    body: BulkDeleteIn, session: tuple[dict, str] = Depends(current_session)
):
    _user, token = session
    try:
        await sb.delete_wardrobe_items(token, body.ids)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"deleted": len(body.ids)}


@router.delete("/items/{item_id}")
async def delete_item(
    item_id: str, session: tuple[dict, str] = Depends(current_session)
):
    _user, token = session
    try:
        await sb.delete_wardrobe_items(token, [item_id])
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"deleted": 1}


@router.post("/image")
async def upload_image(
    file: UploadFile = File(...),
    session: tuple[dict, str] = Depends(current_session),
):
    """Upload a garment photo to the user's storage folder; returns its URL."""
    user, token = session
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=415, detail="Image must be a PNG, JPG or WebP."
        )
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="The image could not be read.")
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Image is larger than 12 MB.")
    try:
        url = await sb.upload_wardrobe_image(token, user["id"], data, content_type)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"url": url}


# ------------------------------------------------------------------ AI add ---


def _require_ai() -> None:
    if not ai.configured():
        raise HTTPException(
            status_code=503,
            detail="AI add isn't configured yet. Add a Gemini and OpenAI key to "
            "the backend, or add the item manually.",
        )


@router.post("/guess-category")
async def guess_category(
    file: UploadFile = File(...),
    session: tuple[dict, str] = Depends(current_session),
):
    """Quick category guess for a freshly selected photo (review step)."""
    _require_ai()
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail="Image must be PNG, JPG or WebP.")
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="The image could not be read.")
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Image is larger than 12 MB.")
    try:
        category = await ai.guess_category(data)
    except ai.PipelineError:
        # Non-fatal: the user can still pick a category by hand in the review UI.
        return {"category": None}
    return {"category": category}


@router.post("/image-from-url")
async def image_from_url(
    body: UrlIn, session: tuple[dict, str] = Depends(current_session)
):
    """Download a pasted image URL, store it, and guess its category."""
    user, token = session
    try:
        data, content_type = await sb.download_external_image(body.url.strip())
        url = await sb.upload_wardrobe_image(token, user["id"], data, content_type)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    category = None
    if ai.configured():
        try:
            category = await ai.guess_category(data)
        except ai.PipelineError:
            category = None
    return {"url": url, "category": category}


@router.post("/process")
async def process_batch(
    body: ProcessIn, session: tuple[dict, str] = Depends(current_session)
):
    """Create 'processing' items for a confirmed batch and kick off the pipeline."""
    _require_ai()
    user, token = session

    if not body.items:
        raise HTTPException(status_code=422, detail="No photos to process.")
    if len(body.items) > MAX_BATCH:
        raise HTTPException(
            status_code=422, detail=f"You can add up to {MAX_BATCH} photos at once."
        )

    created = []
    for entry in body.items:
        payload = {
            "user_id": user["id"],
            "name": "Processing…",
            "category": entry.category,
            "original_image_url": entry.original_image_url,
            "source": "ai",
            "status": "processing",
        }
        try:
            row = await sb.create_wardrobe_item(token, payload)
        except sb.AuthError as error:
            raise HTTPException(status_code=error.status, detail=error.message)
        if row:
            created.append(row)
            ai.schedule(
                token,
                user["id"],
                row["id"],
                entry.original_image_url,
                entry.category,
            )

    return {"items": created, "queued": len(created)}


@router.post("/resume")
async def resume_processing(
    session: tuple[dict, str] = Depends(current_session),
):
    """Re-queue any items left 'processing' (e.g. after a server restart)."""
    user, token = session
    if not ai.configured():
        return {"resumed": 0}
    try:
        items = await sb.list_wardrobe_items(token, user["id"])
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)

    now = datetime.now(timezone.utc)
    resumed = 0
    for item in items:
        if item.get("status") != "processing" or not item.get("original_image_url"):
            continue
        if _age_seconds(item.get("updated_at"), now) < RESUME_STALE_SECONDS:
            continue  # likely still actively processing
        ai.schedule(
            token, user["id"], item["id"], item["original_image_url"], item["category"]
        )
        resumed += 1
    return {"resumed": resumed}


@router.post("/items/{item_id}/retry")
async def retry_item(
    item_id: str, session: tuple[dict, str] = Depends(current_session)
):
    """Re-run the pipeline on a failed item."""
    _require_ai()
    user, token = session
    try:
        item = await sb.get_wardrobe_item(token, item_id)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not item:
        raise HTTPException(status_code=404, detail="Item not found.")
    if not item.get("original_image_url"):
        raise HTTPException(
            status_code=422, detail="This item has no original photo to retry."
        )
    try:
        updated = await sb.update_wardrobe_item(
            token, item_id, {"status": "processing", "name": "Processing…"}
        )
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    ai.schedule(
        token, user["id"], item_id, item["original_image_url"], item["category"]
    )
    return {"item": updated}


@router.post("/starter")
async def add_starter_capsule(
    session: tuple[dict, str] = Depends(current_session),
):
    """Copy a pre-seeded starter capsule into the wardrobe as ready items.

    This only READS the shared `starter_garments` cache (seeded once by
<<<<<<< Updated upstream
    `seed_assets.py`) and copies it. No generation happens here, so the items
=======
    `seed_assets.py`) and copies it — no generation happens here, so the items
>>>>>>> Stashed changes
    are ready instantly. Used by the onboarding "Use example pieces" option."""
    user, token = session

    try:
        prefs = await sb.get_preferences(token, user["id"])
        garments = await starter.resolve_capsule(
            token,
            (prefs or {}).get("aesthetic"),
            (prefs or {}).get("gender_preference"),
        )
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)

    if not garments:
        raise HTTPException(
            status_code=503,
            detail="Example pieces aren't ready yet. Please try again shortly, "
            "or add your own clothes instead.",
        )

    created = []
    for garment in garments:
        try:
            row = await sb.create_wardrobe_item(
                token, starter.wardrobe_payload_from(garment, user["id"])
            )
        except sb.AuthError as error:
            raise HTTPException(status_code=error.status, detail=error.message)
        if row:
            created.append(row)

    if not created:
        raise HTTPException(status_code=500, detail="Could not add example pieces.")

    return {"items": created, "queued": len(created)}


def _age_seconds(timestamp: str | None, now: datetime) -> float:
    if not timestamp:
        return float("inf")
    try:
        parsed = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
    except ValueError:
        return float("inf")
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return (now - parsed).total_seconds()
