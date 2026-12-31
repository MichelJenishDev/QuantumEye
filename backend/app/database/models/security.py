"""SQLAlchemy models for signed QDS documents and immutable hash-chained audit logs."""

from datetime import datetime
from uuid import uuid4

from sqlalchemy import DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base, utc_now


class SignedDocument(Base):
    """Persisted QDS signature metadata for document verification and replay checks.

    NOTE: `signing_secret_hex` is strictly internal and MUST NEVER be serialized into
    any API response or application log.
    """

    __tablename__ = "signed_documents"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    source_type: Mapped[str] = mapped_column(String(20), nullable=False, default="text")
    content_sha256: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    nonce: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, index=True)
    commitment_token: Mapped[str] = mapped_column(String(64), nullable=False)
    signing_secret_hex: Mapped[str] = mapped_column(String(128), nullable=False)
    signature_bits: Mapped[int] = mapped_column(Integer, nullable=False, default=16)
    signer_role: Mapped[str] = mapped_column(String(32), nullable=False, default="alice")
    verification_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_status: Mapped[str] = mapped_column(String(32), nullable=False, default="signed")
    transcript_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )


class AuditLog(Base):
    """Append-only SHA-256 hash-chained telemetry and security audit entry."""

    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    sequence: Mapped[int] = mapped_column(Integer, nullable=False, unique=True, index=True)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    actor_role: Mapped[str] = mapped_column(String(32), nullable=False, default="researcher")
    experiment_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    severity: Mapped[str] = mapped_column(String(20), nullable=False, default="info")
    summary: Mapped[str] = mapped_column(String(280), nullable=False)
    payload_json: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    prev_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    entry_hash: Mapped[str] = mapped_column(String(64), nullable=False, unique=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )
