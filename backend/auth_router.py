"""Authentication routes. The frontend never sees Supabase or raw tokens — it
only talks to these endpoints, and the session lives in httpOnly cookies."""

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import JSONResponse, RedirectResponse
from pydantic import BaseModel

import supabase_auth as sb
from config import settings

router = APIRouter(prefix="/auth", tags=["auth"])

REFRESH_MAX_AGE = 60 * 60 * 24 * 30  # 30 days
PKCE_MAX_AGE = 60 * 10  # 10 minutes


class NotAuthenticated(HTTPException):
    """Raised when no valid session can be resolved. A dedicated handler clears
    the stale session cookies so the browser stops re-sending a dead session
    (otherwise the frontend bounces between /login and /dashboard forever)."""

    def __init__(self, detail: str = "Not authenticated"):
        super().__init__(status_code=401, detail=detail)


async def not_authenticated_handler(
    _request: Request, exc: NotAuthenticated
) -> JSONResponse:
    # Build the response ourselves so the Set-Cookie deletions actually ship.
    response = JSONResponse({"detail": exc.detail}, status_code=exc.status_code)
    _clear_session_cookies(response)
    return response


class Credentials(BaseModel):
    email: str
    password: str


# --------------------------------------------------------------- cookies ---


def _set_session_cookies(response: Response, session: dict) -> None:
    common = {
        "httponly": True,
        "secure": settings.cookie_secure,
        "samesite": settings.cookie_samesite,
        "domain": settings.cookie_domain or None,
        "path": "/",
    }
    access = session.get("access_token")
    refresh = session.get("refresh_token")
    if access:
        response.set_cookie(
            settings.access_cookie_name,
            access,
            max_age=int(session.get("expires_in", 3600)),
            **common,
        )
    if refresh:
        response.set_cookie(
            settings.refresh_cookie_name, refresh, max_age=REFRESH_MAX_AGE, **common
        )


def _clear_session_cookies(response: Response) -> None:
    domain = settings.cookie_domain or None
    for name in (
        settings.access_cookie_name,
        settings.refresh_cookie_name,
        settings.pkce_cookie_name,
    ):
        response.delete_cookie(name, path="/", domain=domain)


# ------------------------------------------------------------ dependency ---


async def current_session(request: Request, response: Response) -> tuple[dict, str]:
    """Resolve the signed-in user *and* a usable access token from cookies,
    transparently refreshing an expired access token (and rotating cookies)
    when a refresh token exists. The token lets routes call Supabase under the
    user's own row-level security."""
    access = request.cookies.get(settings.access_cookie_name)
    if access:
        user = await sb.get_user(access)
        if user:
            return user, access

    refresh = request.cookies.get(settings.refresh_cookie_name)
    if refresh:
        session = await sb.refresh_session(refresh)
        if session and session.get("access_token"):
            _set_session_cookies(response, session)
            token = session["access_token"]
            user = session.get("user") or await sb.get_user(token)
            if user:
                return user, token

    # The handler for NotAuthenticated clears the cookies on the outgoing response
    raise NotAuthenticated()


async def current_user(request: Request, response: Response) -> dict:
    """Resolve the signed-in user from cookies (see `current_session`)."""
    user, _token = await current_session(request, response)
    return user


# ---------------------------------------------------------------- routes ---


@router.post("/login")
async def login(creds: Credentials, response: Response):
    try:
        session = await sb.sign_in_password(creds.email, creds.password)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    _set_session_cookies(response, session)
    return {"user": session.get("user")}


@router.post("/signup")
async def signup(creds: Credentials, response: Response):
    if len(creds.password) < 8:
        raise HTTPException(
            status_code=422, detail="Password must be at least 8 characters."
        )

    redirect_to = f"{settings.frontend_url}/login?confirmed=1"
    try:
        result = await sb.sign_up(creds.email, creds.password, redirect_to)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)

    # GoTrue returns a full session when email confirmation is disabled, or just
    # the user object when a confirmation email was sent.
    if result.get("access_token"):
        _set_session_cookies(response, result)
        return {"authenticated": True, "user": result.get("user")}
    return {"authenticated": False, "user": result.get("user", result)}


@router.get("/me")
async def me(user: dict = Depends(current_user)):
    return {"user": user}


@router.post("/logout")
async def logout(request: Request):
    access = request.cookies.get(settings.access_cookie_name)
    if access:
        await sb.sign_out(access)
    response = Response(status_code=204)
    _clear_session_cookies(response)
    return response


@router.get("/login/google")
async def login_google():
    verifier, challenge = sb.generate_pkce_pair()
    redirect_to = f"{settings.backend_url}/auth/callback"
    url = sb.oauth_authorize_url("google", redirect_to, challenge)

    response = RedirectResponse(url, status_code=307)
    response.set_cookie(
        settings.pkce_cookie_name,
        verifier,
        max_age=PKCE_MAX_AGE,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,
        domain=settings.cookie_domain or None,
        path="/",
    )
    return response


@router.get("/callback")
async def callback(request: Request, code: str | None = None, error: str | None = None):
    login_url = f"{settings.frontend_url}/login?error=oauth"
    if error or not code:
        return RedirectResponse(login_url, status_code=303)

    verifier = request.cookies.get(settings.pkce_cookie_name)
    if not verifier:
        return RedirectResponse(login_url, status_code=303)

    session = await sb.exchange_code(code, verifier)
    if not session or not session.get("access_token"):
        return RedirectResponse(login_url, status_code=303)

    response = RedirectResponse(f"{settings.frontend_url}/dashboard", status_code=303)
    _set_session_cookies(response, session)
    response.delete_cookie(
        settings.pkce_cookie_name, path="/", domain=settings.cookie_domain or None
    )
    return response
