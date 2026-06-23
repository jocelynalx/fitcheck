"""User preferences captured during onboarding (the style quiz).

The frontend never talks to Supabase directly — it posts the quiz answers here,
and the backend writes them to the `user_preferences` table using the caller's
own JWT so Supabase row-level security scopes every write to that user.
"""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException

from pydantic import BaseModel

import supabase_auth as sb
from auth_router import current_session

router = APIRouter(prefix="/preferences", tags=["preferences"])

Aesthetic = Literal[
    "casual", "minimalist", "bold", "streetwear", "smart_casual", "formal"
]
GenderPreference = Literal["womenswear", "menswear", "both", "prefer_not_to_say"]
Climate = Literal["tropical", "temperate", "cold", "mixed"]


class PreferencesIn(BaseModel):
    aesthetic: Aesthetic | None = None
    gender_preference: GenderPreference | None = None
    climate: Climate | None = None
    # Onboarding is "done" once the user finishes or skips the quiz, so we stop
    # sending them back to it. Skipping simply leaves the three answers null.
    onboarding_completed: bool = True


@router.get("")
async def read_preferences(session: tuple[dict, str] = Depends(current_session)):
    user, token = session
    try:
        prefs = await sb.get_preferences(token, user["id"])
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"preferences": prefs}


@router.post("")
async def save_preferences(
    prefs: PreferencesIn, session: tuple[dict, str] = Depends(current_session)
):
    user, token = session
    payload = {"user_id": user["id"], **prefs.model_dump()}
    try:
        saved = await sb.upsert_preferences(token, payload)
    except sb.AuthError as error:
        raise HTTPException(status_code=error.status, detail=error.message)
    return {"preferences": saved}
