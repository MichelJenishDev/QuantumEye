"""QDS Protocol signing, document digesting, and verification endpoints."""

import base64
import binascii
from typing import Any

from fastapi import APIRouter
from sqlalchemy import select

from app.api.deps import ActorRole, DBSession, to_module_status_response
from app.core.exceptions import DomainValidationError, ForbiddenActionError
from app.database.models.security import SignedDocument
from app.modules.pipeline import PipelineOrchestrator
from app.modules.qds_protocol import QdsProtocolService
from app.schemas.common import ModuleStatusResponse
from app.schemas.security import QdsSignRequest, QdsVerifyRequest, SignedDocumentSummary

router = APIRouter(prefix="/qds-protocol", tags=["QDS Protocol"])
_service = QdsProtocolService()

MAX_FILE_BYTES = 5 * 1024 * 1024


def _decode_content(message: str | None, file_base64: str | None) -> tuple[bytes, str]:
    if file_base64:
        try:
            raw = base64.b64decode(file_base64, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise DomainValidationError(
                "Uploaded file_base64 payload is malformed.", module="qds_protocol"
            ) from exc
        if len(raw) > MAX_FILE_BYTES:
            raise DomainValidationError(
                "Uploaded file exceeds the 5 MB safety limit.", module="qds_protocol"
            )
        return raw, "file"
    if message is not None and message != "":
        return message.encode("utf-8"), "text"
    raise DomainValidationError(
        "Provide either a non-empty 'message' or a 'file_base64' payload.",
        module="qds_protocol",
    )


@router.get(
    "/status",
    response_model=ModuleStatusResponse,
    summary="Get QDS Protocol Engine status",
)
def get_qds_protocol_status() -> ModuleStatusResponse:
    """Return engine metadata and operational readiness."""
    return to_module_status_response(
        _service.get_descriptor(),
        note="Teleportation-based QDS simulation using Pauli eigenstates & SHA-256 binding.",
    )


@router.get(
    "/documents",
    response_model=list[SignedDocumentSummary],
    summary="List signed QDS documents (never exposes private signing secrets)",
)
def list_signed_documents(db: DBSession) -> list[SignedDocumentSummary]:
    """Return public metadata for persisted QDS-signed documents."""
    docs = list(
        db.scalars(select(SignedDocument).order_by(SignedDocument.created_at.desc()).limit(100)).all()
    )
    return [
        SignedDocumentSummary(
            id=d.id,
            title=d.title,
            source_type=d.source_type,
            content_sha256=d.content_sha256,
            nonce=d.nonce,
            commitment_token=d.commitment_token,
            signature_bits=d.signature_bits,
            signer_role=d.signer_role,
            verification_count=d.verification_count,
            last_status=d.last_status,
            created_at=d.created_at.isoformat(),
        )
        for d in docs
    ]


@router.post(
    "/sign",
    summary="Sign a text message or uploaded file via teleportation-based QDS",
)
def sign_document(
    payload: QdsSignRequest,
    db: DBSession,
    actor_role: ActorRole,
) -> dict[str, Any]:
    """Compute SHA-256 digest, run QDS signing, and persist record safely."""
    if actor_role != "alice":
        raise ForbiddenActionError(
            f"Role '{actor_role}' is not authorized to sign documents. Set header 'X-QuantumEye-Role: alice' to sign (role-context simulation).",
            module="qds_protocol",
        )
    content_bytes, source_type = _decode_content(payload.message, payload.file_base64)
    try:
        return PipelineOrchestrator(db).sign_document(
            title=payload.title.strip(),
            content_bytes=content_bytes,
            source_type=source_type,
            actor_role=actor_role,
            signature_bits=payload.signature_bits,
            channel_noise=payload.channel_noise,
            seed=payload.seed,
        )
    except ValueError as exc:
        raise DomainValidationError(str(exc), module="qds_protocol") from exc


@router.post(
    "/verify",
    summary="Verify a document against a stored QDS signature with optional attack simulation",
)
def verify_document(
    payload: QdsVerifyRequest,
    db: DBSession,
    actor_role: ActorRole,
) -> dict[str, Any]:
    """Re-hash presented document, apply optional attack, verify, detect, and classify."""
    content_bytes, _ = _decode_content(payload.message, payload.file_base64)
    try:
        return PipelineOrchestrator(db).verify_document(
            document_id=payload.document_id,
            content_bytes=content_bytes,
            actor_role=actor_role,
            attack_type=payload.attack_type,
            intensity=payload.intensity,
            simulate_replay=payload.simulate_replay,
            seed=payload.seed,
        )
    except ValueError as exc:
        raise DomainValidationError(str(exc), module="qds_protocol") from exc
