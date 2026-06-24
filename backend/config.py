from pathlib import Path

from pydantic import AliasChoices, Field
from pydantic_settings import BaseSettings, SettingsConfigDict

_ENV_PATH = Path(__file__).resolve().parent / ".env"


class Settings(BaseSettings):
    """App configuration, loaded from environment / backend/.env."""

    model_config = SettingsConfigDict(
        env_file=_ENV_PATH, env_file_encoding="utf-8", extra="ignore"
    )

    # Supabase project (the backend is the only thing that talks to Supabase).
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""

    # OpenAI key used to generate try-on images and the wardrobe garment cut-outs.
    openai_api_key: str = Field(
        default="",
        validation_alias=AliasChoices(
            "OPENAI_API_KEY",
            "OPENAI_SECRET_KEY",
            "OPENIAI_SECRET_KEY",
        ),
    )

    # Google Gemini key used for the wardrobe AI pipeline (category guessing and the 17-attribute classification)
    gemini_api_key: str = Field(
        default="",
        validation_alias=AliasChoices("GEMINI_API_KEY", "GOOGLE_API_KEY"),
    )

    # Public URLs used to build redirects.
    frontend_url: str = "http://localhost:3000"
    backend_url: str = "http://localhost:8000"

    # Session cookie behaviour.
    # In production set cookie_secure=true and cookie_domain to the shared parent
    # domain (e.g. ".fitcheck.app") so the cookies reach both app and api subdomains.
    cookie_domain: str | None = None
    cookie_secure: bool = False
    cookie_samesite: str = "lax"

    access_cookie_name: str = "fc_access"
    refresh_cookie_name: str = "fc_refresh"
    pkce_cookie_name: str = "fc_pkce"


settings = Settings()
