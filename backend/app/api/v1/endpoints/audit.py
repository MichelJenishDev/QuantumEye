"""Tamper-evident SHA-256 hash-chained audit log endpoints."""

import json
from typing import Any

from fastapi import APIRouter, Query

from app.api.deps import DBSession
from app.modules.audit import AuditLogService
from app.schemas.security import AuditEntryResponse

router = APIRouter(prefix="/audit", tags=["Audit & Telemetry"])


@router.get("", response_model=list[AuditEntryResponse], summary="List recent audit entries")
def list_audit_logs(
    db: DBSession,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> list[AuditEntryResponse]:
    entries, _ = AuditLogService(db).list_entries(limit=limit, offset=offset)
    return [
        AuditEntryResponse(
            id=e.id,
            sequence=e.sequence,
            event_type=e.event_type,
            actor_role=e.actor_role,
            experiment_id=e.experiment_id,
            severity=e.severity,
            summary=e.summary,
            payload=json.loads(e.payload_json) if e.payload_json else {},
            prev_hash=e.prev_hash,
            entry_hash=e.entry_hash,
            created_at=e.created_at.isoformat(),
        )
        for e in entries
    ]


@router.get("/verify", summary="Verify SHA-256 hash-chain integrity of all audit entries")
def verify_audit_chain(db: DBSession) -> dict[str, Any]:
    return AuditLogService(db).verify_chain()
