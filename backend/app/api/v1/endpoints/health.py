"""System and database health check endpoints."""

from datetime import UTC, datetime

from fastapi import APIRouter

from app.api.deps import AppSettings, DBSession
from app.database.session import check_db_connection
from app.schemas.health import DatabaseHealthResponse, HealthResponse

router = APIRouter(prefix="/health", tags=["System Health"])


@router.get("", response_model=HealthResponse, summary="Check overall system health")
def get_health(db: DBSession, settings: AppSettings) -> HealthResponse:
    """Return service metadata and live database connectivity status."""
    db_ok, _ = check_db_connection(db)
    return HealthResponse(
        status="ok" if db_ok else "degraded",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.APP_ENV,
        api_prefix=settings.API_V1_PREFIX,
        database_status="connected" if db_ok else "unavailable",
        timestamp=datetime.now(UTC),
    )


@router.get(
    "/db",
    response_model=DatabaseHealthResponse,
    summary="Check SQLite database connectivity",
)
def get_database_health(db: DBSession) -> DatabaseHealthResponse:
    """Execute a lightweight SQLite readiness probe."""
    db_ok, error = check_db_connection(db)
    dialect = db.bind.dialect.name if db.bind is not None else "unknown"
    return DatabaseHealthResponse(
        status="connected" if db_ok else "unavailable",
        dialect=dialect,
        detail=error,
        timestamp=datetime.now(UTC),
    )
