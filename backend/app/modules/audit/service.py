"""SHA-256 hash-chained append-only audit log service."""

from __future__ import annotations

import hashlib
import json
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database.models.security import AuditLog

GENESIS_HASH = "0" * 64


def _compute_entry_hash(
    *,
    sequence: int,
    event_type: str,
    actor_role: str,
    experiment_id: str | None,
    severity: str,
    summary: str,
    payload_json: str,
    prev_hash: str,
) -> str:
    canonical = json.dumps(
        {
            "sequence": sequence,
            "event_type": event_type,
            "actor_role": actor_role,
            "experiment_id": experiment_id,
            "severity": severity,
            "summary": summary,
            "payload_json": payload_json,
            "prev_hash": prev_hash,
        },
        sort_keys=True,
        separators=(",", ":"),
    )
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


class AuditLogService:
    """Appends and verifies tamper-evident audit entries in SQLite."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def record(
        self,
        *,
        event_type: str,
        actor_role: str,
        summary: str,
        severity: str = "info",
        experiment_id: str | None = None,
        payload: dict[str, Any] | None = None,
    ) -> AuditLog:
        last_entry = self._db.scalar(select(AuditLog).order_by(AuditLog.sequence.desc()).limit(1))
        next_seq = 1 if last_entry is None else int(last_entry.sequence) + 1
        prev_hash = GENESIS_HASH if last_entry is None else str(last_entry.entry_hash)
        payload_json = json.dumps(payload or {}, sort_keys=True)
        entry_hash = _compute_entry_hash(
            sequence=next_seq,
            event_type=event_type,
            actor_role=actor_role,
            experiment_id=experiment_id,
            severity=severity,
            summary=summary,
            payload_json=payload_json,
            prev_hash=prev_hash,
        )
        entry = AuditLog(
            sequence=next_seq,
            event_type=event_type,
            actor_role=actor_role,
            experiment_id=experiment_id,
            severity=severity,
            summary=summary[:280],
            payload_json=payload_json,
            prev_hash=prev_hash,
            entry_hash=entry_hash,
        )
        self._db.add(entry)
        self._db.commit()
        self._db.refresh(entry)
        return entry

    def list_entries(self, *, limit: int = 50, offset: int = 0) -> tuple[list[AuditLog], int]:
        total = int(self._db.scalar(select(func.count(AuditLog.id))) or 0)
        stmt = (
            select(AuditLog)
            .order_by(AuditLog.sequence.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(self._db.scalars(stmt).all()), total

    def verify_chain(self) -> dict[str, Any]:
        """Recompute SHA-256 chain across all entries to detect tampering."""
        entries = list(self._db.scalars(select(AuditLog).order_by(AuditLog.sequence.asc())).all())
        expected_prev = GENESIS_HASH
        for entry in entries:
            if entry.prev_hash != expected_prev:
                return {
                    "valid": False,
                    "checked_entries": entry.sequence,
                    "total_entries": len(entries),
                    "broken_at_sequence": entry.sequence,
                    "reason": "prev_hash linkage mismatch",
                }
            recomputed = _compute_entry_hash(
                sequence=entry.sequence,
                event_type=entry.event_type,
                actor_role=entry.actor_role,
                experiment_id=entry.experiment_id,
                severity=entry.severity,
                summary=entry.summary,
                payload_json=entry.payload_json,
                prev_hash=entry.prev_hash,
            )
            if entry.entry_hash != recomputed:
                return {
                    "valid": False,
                    "checked_entries": entry.sequence,
                    "total_entries": len(entries),
                    "broken_at_sequence": entry.sequence,
                    "reason": "entry_hash content mismatch",
                }
            expected_prev = entry.entry_hash

        return {
            "valid": True,
            "checked_entries": len(entries),
            "total_entries": len(entries),
            "broken_at_sequence": None,
            "head_hash": expected_prev if entries else GENESIS_HASH,
        }
