"""SQLAlchemy engine and session management for SQLite."""

from collections.abc import Generator
from typing import Any

from sqlalchemy import Engine, create_engine, event, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.database.base import Base


def _configure_sqlite_pragmas(dbapi_connection: Any, _connection_record: Any) -> None:
    """Enable foreign key enforcement and sensible defaults for SQLite connections."""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON;")
    cursor.execute("PRAGMA journal_mode=WAL;")
    cursor.close()


def create_db_engine(database_url: str | None = None, echo: bool | None = None) -> Engine:
    """Create a configured SQLAlchemy engine."""
    settings = get_settings()
    url = database_url or settings.resolved_database_url
    echo_sql = settings.DATABASE_ECHO if echo is None else echo

    connect_args: dict[str, Any] = {}
    if url.startswith("sqlite"):
        connect_args["check_same_thread"] = False

    db_engine = create_engine(url, echo=echo_sql, connect_args=connect_args, future=True)

    if url.startswith("sqlite"):
        event.listen(db_engine, "connect", _configure_sqlite_pragmas)

    return db_engine


engine: Engine = create_db_engine()
SessionLocal: sessionmaker[Session] = sessionmaker(
    bind=engine,
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
)


def init_db(target_engine: Engine | None = None) -> None:
    """Ensure ORM models are imported and create missing tables.

    For production schema evolution, adopt Alembic migrations once domain models stabilize.
    """
    from app.database import models  # noqa: F401  (registers ORM metadata)

    Base.metadata.create_all(bind=target_engine or engine)


def check_db_connection(db: Session) -> tuple[bool, str | None]:
    """Verify database connectivity with a lightweight read-only query."""
    try:
        db.execute(text("SELECT 1"))
        return True, None
    except SQLAlchemyError as exc:
        return False, str(exc)


def get_db() -> Generator[Session, None, None]:
    """Yield a scoped SQLAlchemy session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
