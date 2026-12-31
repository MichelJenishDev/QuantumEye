"""Health check response schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Overall service health payload."""

    status: Literal["ok", "degraded"]
    service: str
    version: str
    environment: str
    api_prefix: str
    database_status: Literal["connected", "unavailable"]
    timestamp: datetime


class DatabaseHealthResponse(BaseModel):
    """Dedicated database connectivity health payload."""

    status: Literal["connected", "unavailable"]
    dialect: str
    detail: str | None = None
    timestamp: datetime
