"""Community feed endpoints.

Every signed-in user can read every post, no friends/privacy system.
"""

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from pydantic import BaseModel

import supabase_auth as sb
from auth_router import current_session

router = APIRouter(prefix="/feed", tags=["feed"])

MAX_BYTES = 12 * 1024 * 1024  # 12 MB, matches wardrobe_router
ALLOWED_TYPES = {"image/png", "image/jpeg", "image/webp"}
DEFAULT_PAGE_SIZE = 20
MAX_CAPTION = 500
MAX_COMMENT = 500


def _author_fields(user: dict) -> dict:
    """Copy the public-facing author display fields onto a post/comment row at
    write time."""
    meta = user.get("user_metadata") or {}
    name = (
        meta.get("full_name")
        or meta.get("name")
        or (user.get("email") or "").split("@")[0]
        or "FitCheck user"
    )
    return {"author_name": name, "author_avatar_url": meta.get("avatar_url")}


class SharePostIn(BaseModel):
    outfit_id: str
    caption: str = ""
    link_url: str | None = None


class ManualPostIn(BaseModel):
    image_url: str
    caption: str = ""
    link_url: str | None = None


class UrlIn(BaseModel):
    url: str


class CommentIn(BaseModel):
    body: str


@router.get("/posts")
async def list_feed(
    limit: int = Query(DEFAULT_PAGE_SIZE, ge=1, le=50),
    before: str | None = None,
    session: tuple[dict, str] = Depends(current_session),
):
    user, token = session
    try:
        posts = await sb.list_posts(token, limit=limit, before=before)
        liked_ids = await sb.list_my_likes(
            token, user["id"], [p["id"] for p in posts]
        )
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)

    for post in posts:
        post["liked_by_me"] = post["id"] in liked_ids
        post["is_mine"] = post["user_id"] == user["id"]

    next_cursor = posts[-1]["created_at"] if len(posts) == limit else None
    return {"posts": posts, "next_cursor": next_cursor}


@router.post("/posts/share")
async def share_outfit(
    body: SharePostIn, session: tuple[dict, str] = Depends(current_session)
):
    """Share an existing generated outfit to the feed. Copies image_url so the
    post survives the original outfit being deleted later."""
    user, token = session
    try:
        outfit = await sb.get_outfit(token, body.outfit_id)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not outfit or outfit.get("user_id") != user["id"]:
        raise HTTPException(status_code=404, detail="Look not found.")
    if outfit.get("status") != "ready" or not outfit.get("image_url"):
        raise HTTPException(
            status_code=422, detail="This look isn't ready to share yet."
        )

    payload = {
        "user_id": user["id"],
        **_author_fields(user),
        "image_url": outfit["image_url"],
        "caption": body.caption.strip()[:MAX_CAPTION] or None,
        "link_url": (body.link_url or "").strip() or None,
        "source_outfit_id": outfit["id"],
    }
    try:
        post = await sb.create_post(token, payload)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not post:
        raise HTTPException(status_code=500, detail="Could not share this look.")
    post["liked_by_me"] = False
    post["is_mine"] = True
    return {"post": post}


@router.post("/posts")
async def create_manual_post(
    body: ManualPostIn, session: tuple[dict, str] = Depends(current_session)
):
    """Create a post from an already-uploaded image URL (from /feed/image or
    /feed/image-from-url), with an optional caption + external shop link."""
    user, token = session
    image_url = body.image_url.strip()
    if not image_url:
        raise HTTPException(status_code=422, detail="An image is required.")
    payload = {
        "user_id": user["id"],
        **_author_fields(user),
        "image_url": image_url,
        "caption": body.caption.strip()[:MAX_CAPTION] or None,
        "link_url": (body.link_url or "").strip() or None,
    }
    try:
        post = await sb.create_post(token, payload)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not post:
        raise HTTPException(status_code=500, detail="Could not create this post.")
    post["liked_by_me"] = False
    post["is_mine"] = True
    return {"post": post}


@router.post("/image")
async def upload_post_image(
    file: UploadFile = File(...),
    session: tuple[dict, str] = Depends(current_session),
):
    """Upload a photo for the post composer; returns its URL (mirrors
    wardrobe_router's POST /wardrobe/image)."""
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
        url = await sb.upload_community_image(token, user["id"], data, content_type)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"url": url}


@router.post("/image-from-url")
async def post_image_from_url(
    body: UrlIn, session: tuple[dict, str] = Depends(current_session)
):
    """Download a pasted clothing photo URL and store it (mirrors
    wardrobe_router's POST /wardrobe/image-from-url, minus the category guess)."""
    user, token = session
    try:
        data, content_type = await sb.download_external_image(body.url.strip())
        url = await sb.upload_community_image(token, user["id"], data, content_type)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"url": url}


@router.delete("/posts/{post_id}")
async def remove_post(
    post_id: str, session: tuple[dict, str] = Depends(current_session)
):
    """Delete own post. RLS scopes the delete to the author."""
    _user, token = session
    try:
        await sb.delete_post(token, post_id)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"ok": True}


@router.post("/posts/{post_id}/like")
async def like(post_id: str, session: tuple[dict, str] = Depends(current_session)):
    user, token = session
    try:
        await sb.like_post(token, user["id"], post_id)
    except sb.AuthError as error:
        if error.status == 409:  # already liked — idempotent no-op
            return {"ok": True}
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"ok": True}


@router.delete("/posts/{post_id}/like")
async def unlike(post_id: str, session: tuple[dict, str] = Depends(current_session)):
    user, token = session
    try:
        await sb.unlike_post(token, user["id"], post_id)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"ok": True}


@router.get("/posts/{post_id}/comments")
async def list_post_comments(
    post_id: str, session: tuple[dict, str] = Depends(current_session)
):
    user, token = session
    try:
        comments = await sb.list_comments(token, post_id)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    for comment in comments:
        comment["is_mine"] = comment["user_id"] == user["id"]
    return {"comments": comments}


@router.post("/posts/{post_id}/comments")
async def add_comment(
    post_id: str,
    body: CommentIn,
    session: tuple[dict, str] = Depends(current_session),
):
    user, token = session
    text = body.body.strip()
    if not text:
        raise HTTPException(status_code=422, detail="Comment can't be empty.")
    payload = {
        "post_id": post_id,
        "user_id": user["id"],
        **_author_fields(user),
        "body": text[:MAX_COMMENT],
    }
    try:
        comment = await sb.create_comment(token, payload)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    if not comment:
        raise HTTPException(status_code=500, detail="Could not add this comment.")
    comment["is_mine"] = True
    return {"comment": comment}


@router.delete("/comments/{comment_id}")
async def delete_own_comment(
    comment_id: str, session: tuple[dict, str] = Depends(current_session)
):
    """Delete own comment. RLS scopes the delete to the author."""
    _user, token = session
    try:
        await sb.delete_comment(token, comment_id)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"ok": True}
