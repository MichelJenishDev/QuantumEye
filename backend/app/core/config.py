"""Application configuration powered by Pydantic Settings."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Centralized runtime settings loaded from environment variables and `.env`."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_ROOT / ".env"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    # Application metadata
    APP_NAME: str = "QuantumEye API"
    APP_VERSION: str = "0.1.0"
    APP_ENV: Literal["development", "testing", "production"] = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"

    # Server
    HOST: str = "127.0.0.1"
    PORT: int = 8000

    # CORS
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Database
    DATABASE_URL: str = "sqlite:///./data/quantumeye.db"
    DATABASE_ECHO: bool = False

    # Logging
    LOG_LEVEL: Literal["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"] = "INFO"

    # Placeholder scientific bounds (no simulation algorithms active yet)
    DEFAULT_RANDOM_SEED: int = 42
    MAX_QUBITS_LIMIT: int = 12

    @field_validator("API_V1_PREFIX")
    @classmethod
    def ensure_leading_slash(cls, value: str) -> str:
        normalized = value.strip().rstrip("/")
        return normalized if normalized.startswith("/") else f"/{normalized}"

    @property
    def cors_origins_list(self) -> list[str]:
        """Parse comma-separated CORS origins into a clean list."""
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def resolved_database_url(self) -> str:
        """Resolve relative SQLite file paths against the backend root directory."""
        prefix = "sqlite:///./"
        if self.DATABASE_URL.startswith(prefix):
            relative_path = self.DATABASE_URL.removeprefix(prefix)
            absolute_path = (BACKEND_ROOT / relative_path).resolve()
            absolute_path.parent.mkdir(parents=True, exist_ok=True)
            return f"sqlite:///{absolute_path}"
        return self.DATABASE_URL


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
