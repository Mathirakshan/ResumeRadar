"""
Centralized application settings, loaded from environment variables
(.env in development). Nothing else in the app should call os.getenv
directly — import `settings` from here instead.
"""
import os
import secrets
from functools import lru_cache
from dotenv import load_dotenv

load_dotenv()


def _parse_origins(raw: str) -> list[str]:
    return [o.strip() for o in raw.split(",") if o.strip()]


def _parse_bool(raw: str | None, default: bool) -> bool:
    if raw is None or raw.strip() == "":
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _parse_int(raw: str | None, default: int, minimum: int = 1) -> int:
    if raw is None or raw.strip() == "":
        return default
    try:
        value = int(raw.strip())
    except ValueError:
        return default
    return max(minimum, value)


class Settings:
    def __init__(self) -> None:
        self.app_env: str = os.getenv("APP_ENV", "development").strip().lower()
        self.host: str = os.getenv("HOST", "0.0.0.0")
        self.port: int = _parse_int(os.getenv("PORT"), 8000)

        self.cors_origins: list[str] = _parse_origins(
            os.getenv(
                "CORS_ORIGINS",
                "http://localhost:3000,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:5173",
            )
        )

        # Supabase configuration (optional — local SQLite + HS256 JWT fallback is used when unset)
        self.supabase_url: str = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
        self.supabase_anon_key: str = os.getenv("SUPABASE_ANON_KEY", "").strip()
        self.supabase_service_role_key: str = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()

        # Auth / JWT settings
        raw_secret = os.getenv("AUTH_SECRET_KEY", "").strip()
        self._auth_secret_ephemeral: bool = not bool(raw_secret)
        self.auth_secret_key: str = raw_secret or secrets.token_urlsafe(48)
        self.access_token_expire_minutes: int = _parse_int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES"), 1440)
        self.auth_db_path: str = os.getenv("AUTH_DB_PATH", "").strip()

        # Upload & input limits
        self.max_upload_size_mb: int = _parse_int(os.getenv("MAX_UPLOAD_SIZE_MB"), 5)
        self.max_resume_characters: int = _parse_int(os.getenv("MAX_RESUME_CHARACTERS"), 50000)
        self.max_job_description_characters: int = _parse_int(os.getenv("MAX_JOB_DESCRIPTION_CHARACTERS"), 30000)
        self.max_docx_uncompressed_mb: int = _parse_int(os.getenv("MAX_DOCX_UNCOMPRESSED_MB"), 25)

        # AI provider settings
        self.ai_provider: str = os.getenv("AI_PROVIDER", "none").strip().lower()
        self.ai_api_key: str = os.getenv("AI_API_KEY", "").strip()
        self.ai_base_url: str = os.getenv("AI_BASE_URL", "https://api.openai.com/v1").strip().rstrip("/")
        self.ai_model: str = os.getenv("AI_MODEL", "gpt-4o-mini").strip()
        self.ai_timeout_seconds: int = _parse_int(os.getenv("AI_TIMEOUT_SECONDS"), 30)

        # Rate limiting
        self.rate_limit_enabled: bool = _parse_bool(os.getenv("RATE_LIMIT_ENABLED"), True)
        self.rate_limit_per_minute: int = _parse_int(os.getenv("RATE_LIMIT_PER_MINUTE"), 120)
        self.analyze_rate_limit_per_minute: int = _parse_int(os.getenv("ANALYZE_RATE_LIMIT_PER_MINUTE"), 25)
        self.auth_rate_limit_per_minute: int = _parse_int(os.getenv("AUTH_RATE_LIMIT_PER_MINUTE"), 20)
        self.ai_rate_limit_per_minute: int = _parse_int(os.getenv("AI_RATE_LIMIT_PER_MINUTE"), 20)

        # Docs & logging
        self.docs_enabled: bool = _parse_bool(os.getenv("DOCS_ENABLED"), self.app_env != "production")
        self.log_level: str = os.getenv("LOG_LEVEL", "INFO").strip().upper()
        self.log_format: str = os.getenv("LOG_FORMAT", "json" if self.app_env == "production" else "text").strip().lower()

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"

    @property
    def supabase_configured(self) -> bool:
        if not (self.supabase_url and self.supabase_anon_key):
            return False
        placeholder_markers = ("your-supabase-project", "example.supabase.co", "your-anon-key", "replace-me")
        lower_url = self.supabase_url.lower()
        lower_key = self.supabase_anon_key.lower()
        if any(m in lower_url for m in placeholder_markers):
            return False
        if any(m in lower_key for m in placeholder_markers):
            return False
        return lower_url.startswith(("https://", "http://"))

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def max_docx_uncompressed_bytes(self) -> int:
        return self.max_docx_uncompressed_mb * 1024 * 1024

    @property
    def ai_configured(self) -> bool:
        return self.ai_provider != "none" and bool(self.ai_api_key)

    @property
    def auth_secret_is_ephemeral(self) -> bool:
        return self._auth_secret_ephemeral


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
