"""Thin async wrapper around Supabase's GoTrue auth REST API.

The backend is the only component that holds Supabase credentials and talks to
GoTrue. It exchanges email/password and Google OAuth for tokens, which the
router then stores in httpOnly cookies — tokens never reach the browser's JS.
"""

import base64
import hashlib
import secrets
from urllib.parse import urlencode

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
