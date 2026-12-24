from functools import lru_cache
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/krikbuzz"
    REDIS_URL: str = "redis://localhost:6379/0"

    JWT_SECRET: str = "dev-secret-change-in-production-32chars"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 1440

    ADMIN_EMAIL: str = "admin@krikbuzz.live"
    ADMIN_PASSWORD: str = "AdminPass123!"
    FAN_EMAIL: str = "fan@krikbuzz.live"
    FAN_PASSWORD: str = "FanPass123!"

    LLM_PROVIDER: str = "gemini"
    GEMINI_API_KEY: str = ""
    GROQ_API_KEY: str = ""
    OPENROUTER_API_KEY: str = ""
    LLM_MODEL: str = "gemini-2.0-flash"

    SIMULATOR_ENABLED: bool = True
    SIMULATOR_INTERVAL_SECONDS: float = 2.5

    CORS_ORIGINS: str = "*"

    @property
    def async_database_url(self) -> str:
        url = self.DATABASE_URL
        if url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql+asyncpg://", 1)
        elif url.startswith("postgresql://") and "+asyncpg" not in url:
            url = url.replace("postgresql://", "postgresql+asyncpg://", 1)

        # Strip query params unsupported by asyncpg (e.g. pgbouncer=true, sslmode=require)
        parsed = urlparse(url)
        if parsed.query:
            qs = parse_qs(parsed.query)
            qs.pop("pgbouncer", None)
            qs.pop("sslmode", None)
            clean_query = urlencode(qs, doseq=True)
            url = urlunparse(parsed._replace(query=clean_query))
        return url

    @property
    def db_connect_args(self) -> dict:
        args: dict = {}
        raw = self.DATABASE_URL
        if "sslmode=require" in raw or "supabase.co" in raw or "supabase.com" in raw:
            args["ssl"] = "require"
        if "pgbouncer=true" in raw or ":6543" in raw or "pooler.supabase" in raw or "supabase" in raw:
            # Required for Supabase PgBouncer / Supavisor with SQLAlchemy + asyncpg
            args["statement_cache_size"] = 0
            args["prepared_statement_cache_size"] = 0
        return args


@lru_cache
def get_settings() -> Settings:
    return Settings()
