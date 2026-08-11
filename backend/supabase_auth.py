"""Thin async wrapper around Supabase's GoTrue auth REST API.

The backend is the only component that holds Supabase credentials and talks to
GoTrue. It exchanges email/password and Google OAuth for tokens, which the
router then stores in httpOnly cookies. Tokens never reach the browser's JS.
"""

import base64
import hashlib
import secrets
from urllib.parse import urlencode
from uuid import uuid4

import httpx

from config import settings

_TIMEOUT = 15.0


class AuthError(Exception):
    """Raised when Supabase rejects a credentialed request."""

    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.message = message
        self.status = status


def _base_url() -> str:
    return f"{settings.supabase_url}/auth/v1"


def _headers(access_token: str | None = None) -> dict[str, str]:
    headers = {
        "apikey": settings.supabase_anon_key,
        "Content-Type": "application/json",
    }
    if access_token:
        headers["Authorization"] = f"Bearer {access_token}"
    return headers


def _extract_error(response: httpx.Response) -> str:
    try:
        data = response.json()
    except ValueError:
        return "Authentication failed. Please try again."
    for key in ("error_description", "msg", "message", "error"):
        value = data.get(key)
        if isinstance(value, str) and value:
            return value
    return "Authentication failed. Please try again."


_UNAVAILABLE = "The authentication service is unavailable. Please try again."


async def sign_in_password(email: str, password: str) -> dict:
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                f"{_base_url()}/token",
                params={"grant_type": "password"},
                headers=_headers(),
                json={"email": email, "password": password},
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=401)
    return response.json()


async def sign_up(email: str, password: str, redirect_to: str) -> dict:
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                f"{_base_url()}/signup",
                params={"redirect_to": redirect_to},
                headers=_headers(),
                json={"email": email, "password": password},
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=400)
    return response.json()


async def get_user(access_token: str) -> dict | None:
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.get(
                f"{_base_url()}/user", headers=_headers(access_token)
            )
    except httpx.RequestError:
        return None
    if response.status_code >= 400:
        return None
    return response.json()


async def refresh_session(refresh_token: str) -> dict | None:
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                f"{_base_url()}/token",
                params={"grant_type": "refresh_token"},
                headers=_headers(),
                json={"refresh_token": refresh_token},
            )
    except httpx.RequestError:
        return None
    if response.status_code >= 400:
        return None
    return response.json()


async def sign_out(access_token: str) -> None:
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            await client.post(f"{_base_url()}/logout", headers=_headers(access_token))
    except httpx.RequestError:
        pass


async def exchange_code(auth_code: str, code_verifier: str) -> dict | None:
    """Exchange an OAuth PKCE authorization code for a session."""
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                f"{_base_url()}/token",
                params={"grant_type": "pkce"},
                headers=_headers(),
                json={"auth_code": auth_code, "code_verifier": code_verifier},
            )
    except httpx.RequestError:
        return None
    if response.status_code >= 400:
        return None
    return response.json()


def generate_pkce_pair() -> tuple[str, str]:
    """Return (code_verifier, code_challenge) for an S256 PKCE flow."""
    verifier = secrets.token_urlsafe(64)
    digest = hashlib.sha256(verifier.encode("ascii")).digest()
    challenge = base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")
    return verifier, challenge


def oauth_authorize_url(provider: str, redirect_to: str, code_challenge: str) -> str:
    query = urlencode(
        {
            "provider": provider,
            "redirect_to": redirect_to,
            "code_challenge": code_challenge,
            "code_challenge_method": "s256",
        }
    )
    return f"{_base_url()}/authorize?{query}"



# Beyond auth, the backend reads and writes the user's own rows through
# Supabase's PostgREST API. We pass the caller's JWT as the bearer token, so
# row-level security scopes every query to that user.


def _rest_url(path: str) -> str:
    return f"{settings.supabase_url}/rest/v1/{path}"


async def get_preferences(access_token: str, user_id: str) -> dict | None:
    """Return the user's onboarding preferences row, or None if they have none."""
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.get(
                _rest_url("user_preferences"),
                headers=_headers(access_token),
                params={"user_id": f"eq.{user_id}", "select": "*", "limit": 1},
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)
    rows = response.json()
    return rows[0] if isinstance(rows, list) and rows else None


async def upsert_preferences(access_token: str, payload: dict) -> dict | None:
    """Insert or update the caller's preferences row (conflict on user_id)."""
    headers = {
        **_headers(access_token),
        "Prefer": "resolution=merge-duplicates,return=representation",
    }
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                _rest_url("user_preferences"),
                headers=headers,
                params={"on_conflict": "user_id"},
                json=payload,
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)
    rows = response.json()
    return rows[0] if isinstance(rows, list) and rows else rows


# ------------------------------------------------------------ wardrobe ---


async def list_wardrobe_items(access_token: str, user_id: str) -> list[dict]:
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.get(
                _rest_url("wardrobe_items"),
                headers=_headers(access_token),
                params={
                    "user_id": f"eq.{user_id}",
                    "select": "*",
                    "order": "created_at.desc",
                },
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)
    rows = response.json()
    return rows if isinstance(rows, list) else []


async def get_wardrobe_item(access_token: str, item_id: str) -> dict | None:
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.get(
                _rest_url("wardrobe_items"),
                headers=_headers(access_token),
                params={"id": f"eq.{item_id}", "select": "*", "limit": 1},
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)
    rows = response.json()
    return rows[0] if isinstance(rows, list) and rows else None


async def create_wardrobe_item(access_token: str, payload: dict) -> dict | None:
    headers = {**_headers(access_token), "Prefer": "return=representation"}
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                _rest_url("wardrobe_items"), headers=headers, json=payload
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)
    rows = response.json()
    return rows[0] if isinstance(rows, list) and rows else rows


async def update_wardrobe_item(
    access_token: str, item_id: str, payload: dict
) -> dict | None:
    headers = {**_headers(access_token), "Prefer": "return=representation"}
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.patch(
                _rest_url("wardrobe_items"),
                headers=headers,
                params={"id": f"eq.{item_id}"},
                json=payload,
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)
    rows = response.json()
    return rows[0] if isinstance(rows, list) and rows else None


async def delete_wardrobe_items(access_token: str, item_ids: list[str]) -> None:
    if not item_ids:
        return
    joined = ",".join(item_ids)
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.delete(
                _rest_url("wardrobe_items"),
                headers=_headers(access_token),
                params={"id": f"in.({joined})"},
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)


# -------------------------------------------------------------- storage ---

_STORAGE_BUCKET = "wardrobe"
_EXT_BY_TYPE = {"image/png": "png", "image/jpeg": "jpg", "image/webp": "webp"}


async def upload_image(
    access_token: str,
    bucket: str,
    data: bytes,
    content_type: str,
    *,
    folder: str | None = None,
) -> str:
    """Store an image in `bucket` (optionally under `folder/`) and return its
    public URL. Shared by every feature that writes to Supabase storage."""
    ext = _EXT_BY_TYPE.get(content_type, "png")
    name = f"{uuid4().hex}.{ext}"
    path = f"{folder}/{name}" if folder else name
    url = f"{settings.supabase_url}/storage/v1/object/{bucket}/{path}"
    headers = {
        "apikey": settings.supabase_anon_key,
        "Authorization": f"Bearer {access_token}",
        "Content-Type": content_type,
        "x-upsert": "true",
    }
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(url, headers=headers, content=data)
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)
    return f"{settings.supabase_url}/storage/v1/object/public/{bucket}/{path}"


async def upload_wardrobe_image(
    access_token: str, user_id: str, data: bytes, content_type: str
) -> str:
    """Store a garment image in the user's folder and return its public URL."""
    return await upload_image(
        access_token, _STORAGE_BUCKET, data, content_type, folder=user_id
    )


_IMAGE_MAX_BYTES = 15 * 1024 * 1024
_IMAGE_TYPES = {"image/png", "image/jpeg", "image/webp"}


async def download_bytes(url: str) -> bytes:
    """Fetch the raw bytes of an image we previously stored (public bucket)."""
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT, follow_redirects=True) as client:
            response = await client.get(url)
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError("Could not download the image.", status=response.status_code)
    return response.content


async def download_external_image(url: str) -> tuple[bytes, str]:
    """Fetch + validate an image from an arbitrary URL the user pasted."""
    if not url.lower().startswith(("http://", "https://")):
        raise AuthError("Please paste a valid image URL.", status=400)
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT, follow_redirects=True) as client:
            response = await client.get(url, headers={"User-Agent": "FitCheck/1.0"})
    except httpx.RequestError as exc:
        raise AuthError("Could not reach that image URL.", status=400) from exc
    if response.status_code >= 400:
        raise AuthError("That image URL could not be loaded.", status=400)
    content_type = (response.headers.get("content-type") or "").split(";")[0].lower()
    if content_type not in _IMAGE_TYPES:
        raise AuthError("The URL must point to a PNG, JPG or WebP image.", status=415)
    data = response.content
    if not data:
        raise AuthError("That image URL returned no data.", status=400)
    if len(data) > _IMAGE_MAX_BYTES:
        raise AuthError("That image is larger than 15 MB.", status=413)
    return data, content_type


# ----------------------------------------------------- generic REST helpers ---
# Thin wrappers over PostgREST so the body-model / outfit / cache tables don't
# each repeat the same httpx + error handling. Every call still carries the
# caller's JWT, so row-level security scopes the result.


async def _rest_select(access_token: str, table: str, params: dict) -> list[dict]:
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.get(
                _rest_url(table), headers=_headers(access_token), params=params
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)
    rows = response.json()
    return rows if isinstance(rows, list) else []


async def _rest_insert(
    access_token: str,
    table: str,
    payload,
    *,
    on_conflict: str | None = None,
    prefer: str = "return=representation",
) -> list[dict]:
    headers = {**_headers(access_token), "Prefer": prefer}
    params = {"on_conflict": on_conflict} if on_conflict else None
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.post(
                _rest_url(table), headers=headers, params=params, json=payload
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)
    rows = response.json()
    return rows if isinstance(rows, list) else [rows]


async def _rest_patch(
    access_token: str, table: str, params: dict, payload: dict
) -> dict | None:
    headers = {**_headers(access_token), "Prefer": "return=representation"}
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.patch(
                _rest_url(table), headers=headers, params=params, json=payload
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)
    rows = response.json()
    return rows[0] if isinstance(rows, list) and rows else None


async def _rest_delete(access_token: str, table: str, params: dict) -> None:
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.delete(
                _rest_url(table), headers=_headers(access_token), params=params
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)


async def list_stale_processing(
    access_token: str, table: str, cutoff_iso: str
) -> list[dict]:
    """Rows still 'processing' from before `cutoff_iso`. Used at startup to
    sweep up generations whose background task died with a previous process
    (e.g. a restart mid-generation) and would otherwise spin forever."""
    return await _rest_select(
        access_token,
        table,
        {"status": "eq.processing", "created_at": f"lt.{cutoff_iso}", "select": "id"},
    )


# ------------------------------------------------------------- body models ---


async def create_body_model(access_token: str, payload: dict) -> dict | None:
    rows = await _rest_insert(access_token, "body_models", payload)
    return rows[0] if rows else None


async def get_latest_body_model(access_token: str, user_id: str) -> dict | None:
    rows = await _rest_select(
        access_token,
        "body_models",
        {
            "user_id": f"eq.{user_id}",
            "select": "*",
            "order": "created_at.desc",
            "limit": 1,
        },
    )
    return rows[0] if rows else None


async def get_body_model(access_token: str, model_id: str) -> dict | None:
    rows = await _rest_select(
        access_token,
        "body_models",
        {"id": f"eq.{model_id}", "select": "*", "limit": 1},
    )
    return rows[0] if rows else None


async def update_body_model(
    access_token: str, model_id: str, patch: dict
) -> dict | None:
    return await _rest_patch(
        access_token, "body_models", {"id": f"eq.{model_id}"}, patch
    )


# ----------------------------------------------------------------- outfits ---


async def create_outfit(access_token: str, payload: dict) -> dict | None:
    rows = await _rest_insert(access_token, "outfits", payload)
    return rows[0] if rows else None


async def list_outfits(access_token: str, user_id: str) -> list[dict]:
    return await _rest_select(
        access_token,
        "outfits",
        {"user_id": f"eq.{user_id}", "select": "*", "order": "created_at.desc"},
    )


async def get_outfit(access_token: str, outfit_id: str) -> dict | None:
    rows = await _rest_select(
        access_token,
        "outfits",
        {"id": f"eq.{outfit_id}", "select": "*", "limit": 1},
    )
    return rows[0] if rows else None


async def update_outfit(
    access_token: str, outfit_id: str, patch: dict
) -> dict | None:
    return await _rest_patch(
        access_token, "outfits", {"id": f"eq.{outfit_id}"}, patch
    )


async def delete_outfit(access_token: str, outfit_id: str) -> None:
    """Delete a single look. RLS scopes this to the owner, so another user's id
    simply deletes nothing."""
    try:
        async with httpx.AsyncClient(timeout=_TIMEOUT) as client:
            response = await client.delete(
                _rest_url("outfits"),
                headers=_headers(access_token),
                params={"id": f"eq.{outfit_id}"},
            )
    except httpx.RequestError as exc:
        raise AuthError(_UNAVAILABLE, status=503) from exc
    if response.status_code >= 400:
        raise AuthError(_extract_error(response), status=response.status_code)


# ------------------------------------------------------------ travel plans ---


async def create_trip(access_token: str, payload: dict) -> dict | None:
    rows = await _rest_insert(access_token, "travel_plans", payload)
    return rows[0] if rows else None


async def list_trips(access_token: str, user_id: str) -> list[dict]:
    return await _rest_select(
        access_token,
        "travel_plans",
        {"user_id": f"eq.{user_id}", "select": "*", "order": "start_date.asc"},
    )


async def get_trip(access_token: str, trip_id: str) -> dict | None:
    rows = await _rest_select(
        access_token,
        "travel_plans",
        {"id": f"eq.{trip_id}", "select": "*", "limit": 1},
    )
    return rows[0] if rows else None


async def delete_trip(access_token: str, trip_id: str) -> None:
    """Delete a single saved trip. RLS scopes this to the owner."""
    await _rest_delete(access_token, "travel_plans", {"id": f"eq.{trip_id}"})


# --------------------------------------------------------------- feed ---

_COMMUNITY_BUCKET = "community"


async def upload_community_image(
    access_token: str, user_id: str, data: bytes, content_type: str
) -> str:
    """Store a feed post image in the user's folder; mirrors upload_wardrobe_image."""
    return await upload_image(
        access_token, _COMMUNITY_BUCKET, data, content_type, folder=user_id
    )


async def create_post(access_token: str, payload: dict) -> dict | None:
    rows = await _rest_insert(access_token, "community_posts", payload)
    return rows[0] if rows else None


async def list_posts(
    access_token: str, *, limit: int, before: str | None = None
) -> list[dict]:
    """Public feed, newest first. `before` is an ISO created_at cursor for
    keyset pagination (cheaper than offset for a growing, publicly-read feed)."""
    params: dict = {
        "select": "*",
        "order": "created_at.desc",
        "limit": limit,
    }
    if before:
        params["created_at"] = f"lt.{before}"
    return await _rest_select(access_token, "community_posts", params)


async def get_post(access_token: str, post_id: str) -> dict | None:
    rows = await _rest_select(
        access_token,
        "community_posts",
        {"id": f"eq.{post_id}", "select": "*", "limit": 1},
    )
    return rows[0] if rows else None


async def delete_post(access_token: str, post_id: str) -> None:
    """RLS scopes this delete to the post's own author."""
    await _rest_delete(access_token, "community_posts", {"id": f"eq.{post_id}"})


async def list_my_likes(
    access_token: str, user_id: str, post_ids: list[str]
) -> set[str]:
    """Which of `post_ids` has the caller liked? Merged onto GET /feed/posts
    without a join."""
    if not post_ids:
        return set()
    joined = ",".join(post_ids)
    rows = await _rest_select(
        access_token,
        "post_likes",
        {
            "user_id": f"eq.{user_id}",
            "post_id": f"in.({joined})",
            "select": "post_id",
        },
    )
    return {row["post_id"] for row in rows}


async def like_post(access_token: str, user_id: str, post_id: str) -> None:
    """Insert own like row. The unique (post_id, user_id) constraint turns a
    double-tap into a 409, which the router treats as a no-op success."""
    await _rest_insert(
        access_token, "post_likes", {"post_id": post_id, "user_id": user_id}
    )


async def unlike_post(access_token: str, user_id: str, post_id: str) -> None:
    await _rest_delete(
        access_token,
        "post_likes",
        {"post_id": f"eq.{post_id}", "user_id": f"eq.{user_id}"},
    )


async def list_comments(access_token: str, post_id: str) -> list[dict]:
    return await _rest_select(
        access_token,
        "post_comments",
        {"post_id": f"eq.{post_id}", "select": "*", "order": "created_at.asc"},
    )


async def create_comment(access_token: str, payload: dict) -> dict | None:
    rows = await _rest_insert(access_token, "post_comments", payload)
    return rows[0] if rows else None


async def delete_comment(access_token: str, comment_id: str) -> None:
    """RLS scopes this delete to the comment's own author."""
    await _rest_delete(access_token, "post_comments", {"id": f"eq.{comment_id}"})


# ----------------------------------------------------- shared asset caches ---


async def get_mannequin(access_token: str, gender: str) -> dict | None:
    rows = await _rest_select(
        access_token,
        "mannequins",
        {"gender": f"eq.{gender}", "select": "*", "limit": 1},
    )
    return rows[0] if rows else None


async def create_mannequin(access_token: str, payload: dict) -> dict | None:
    rows = await _rest_insert(
        access_token,
        "mannequins",
        payload,
        on_conflict="gender",
        prefer="resolution=merge-duplicates,return=representation",
    )
    return rows[0] if rows else None


async def list_starter_garments(
    access_token: str, preference_key: str
) -> list[dict]:
    return await _rest_select(
        access_token,
        "starter_garments",
        {
            "preference_key": f"eq.{preference_key}",
            "select": "*",
            "order": "created_at.asc",
        },
    )


async def create_starter_garments(
    access_token: str, payloads: list[dict]
) -> list[dict]:
    if not payloads:
        return []
    return await _rest_insert(access_token, "starter_garments", payloads)
