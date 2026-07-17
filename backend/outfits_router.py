"""Outfit (virtual try-on) endpoints.

The frontend picks a realistic set of wardrobe items; the backend validates the
combination, resolves the user's body model, creates a processing `outfits`
row, and renders the look in the background. The client polls GET /outfits.
"""

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

import outfits as of
import supabase_auth as sb
from auth_router import current_session

router = APIRouter(prefix="/outfits", tags=["outfits"])


class GenerateIn(BaseModel):
    item_ids: list[str]
    note: str = ""


class UpdateIn(BaseModel):
    name: str


def _require_ai() -> None:
    if not of.settings.openai_api_key:
        raise HTTPException(
            status_code=503,
            detail="Try-on isn't configured yet. Add an OpenAI API key to the "
            "backend to enable it.",
        )


@router.get("")
async def list_looks(session: tuple[dict, str] = Depends(current_session)):
    user, token = session
    try:
        items = await sb.list_outfits(token, user["id"])
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"outfits": items}


@router.get("/{outfit_id}")
async def get_look(
    outfit_id: str, session: tuple[dict, str] = Depends(current_session)
):
    _user, token = session
    try:
        outfit = await sb.get_outfit(token, outfit_id)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not outfit:
        raise HTTPException(status_code=404, detail="Look not found.")
    return {"outfit": outfit}


@router.post("/generate")
async def generate(
    body: GenerateIn, session: tuple[dict, str] = Depends(current_session)
):
    _require_ai()
    user, token = session

    ids = list(dict.fromkeys(body.item_ids))  # de-dupe, keep order
    if not ids:
        raise HTTPException(status_code=422, detail="Pick at least one item.")
    if len(ids) > of.MAX_ITEMS:
        raise HTTPException(
            status_code=422,
            detail=f"Keep a look to {of.MAX_ITEMS} pieces or fewer.",
        )

    # Resolve the user's current body model — generation needs a ready figure.
    try:
        model = await sb.get_latest_body_model(token, user["id"])
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not model or model.get("status") != "ready" or not model.get(
        "generated_image_url"
    ):
        raise HTTPException(
            status_code=409,
            detail="Set up your body model first so we can dress it.",
        )

    # Resolve each item (RLS scopes to the owner) and gather categories.
    items: list[dict] = []
    for item_id in ids:
        try:
            item = await sb.get_wardrobe_item(token, item_id)
        except sb.AuthError as error:
            raise HTTPException(status_code=error.status, detail=error.message)
        if not item:
            raise HTTPException(status_code=404, detail="An item was not found.")
        if item.get("status") != "ready" or not item.get("image_url"):
            raise HTTPException(
                status_code=422,
                detail=f"\"{item.get('name') or 'An item'}\" isn't ready yet.",
            )
        items.append(item)

    ok, errors = of.validate_combo([it["category"] for it in items])
    if not ok:
        raise HTTPException(status_code=422, detail=errors[0])

    try:
        outfit = await sb.create_outfit(
            token,
            {
                "user_id": user["id"],
                "name": "Styling your look…",
                "status": "processing",
                "item_ids": ids,
                "body_model_id": model["id"],
                "note": body.note.strip() or None,
            },
        )
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not outfit:
        raise HTTPException(status_code=500, detail="Could not start this look.")

    of.schedule_outfit(
        token,
        user["id"],
        outfit["id"],
        model["generated_image_url"],
        items,
        body.note,
        bool(model.get("is_mannequin")),
        model.get("gender") or "neutral",
    )
    return {"outfit": outfit}


@router.patch("/{outfit_id}")
async def rename(
    outfit_id: str,
    body: UpdateIn,
    session: tuple[dict, str] = Depends(current_session),
):
<<<<<<< Updated upstream
    """Rename a look. Only the name can be edited; the render itself is fixed."""
=======
    """Rename a look. Only the name is editable — the render itself is fixed."""
>>>>>>> Stashed changes
    _user, token = session
    name = body.name.strip()
    if not name:
        raise HTTPException(status_code=422, detail="Give the look a name.")

    try:
        updated = await sb.update_outfit(token, outfit_id, {"name": name[:60]})
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not updated:
        raise HTTPException(status_code=404, detail="Look not found.")
    return {"outfit": updated}


@router.delete("/{outfit_id}")
async def remove(
    outfit_id: str, session: tuple[dict, str] = Depends(current_session)
):
    """Delete a look. RLS scopes the delete to the owner."""
    _user, token = session
    try:
        await sb.delete_outfit(token, outfit_id)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"ok": True}
