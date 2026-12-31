"""Protocol Verification, Statistical Detection (non-ML), and Threat Classification APIs."""

from typing import Any

from fastapi import APIRouter

from app.api.deps import ActorRole, DBSession, to_module_status_response
from app.core.exceptions import DomainValidationError
from app.modules.pipeline import PipelineOrchestrator
from app.modules.protocol_verification import ProtocolVerificationService
from app.modules.statistical_detection import StatisticalDetectionService
from app.modules.threat_classification import ThreatClassificationService
from app.schemas.common import ModuleStatusResponse
from app.schemas.security import FullPipelineRequest

router = APIRouter(prefix="/threat-detection", tags=["Threat Detection"])
_verification_service = ProtocolVerificationService()
_detection_service = StatisticalDetectionService()
_classification_service = ThreatClassificationService()


@router.get(
    "/status",
    response_model=list[ModuleStatusResponse],
    summary="Get verification, statistical detection, and classification readiness",
)
def get_threat_detection_status() -> list[ModuleStatusResponse]:
    """Return operational readiness metadata for the three downstream analysis engines."""
    return [
        to_module_status_response(_verification_service.get_descriptor()),
        to_module_status_response(
            _detection_service.get_descriptor(),
            note="Strictly non-ML: QBER, exact binomial test, chi-square, Wilson CI & Hoeffding bound.",
        ),
        to_module_status_response(_classification_service.get_descriptor()),
    ]


@router.post(
    "/analyze",
    summary="Run full 6-stage QDS verification, statistical detection & classification",
)
def run_full_analysis(
    payload: FullPipelineRequest,
    db: DBSession,
    actor_role: ActorRole,
) -> dict[str, Any]:
    """Execute end-to-end simulation -> QDS -> attack -> verification -> detection -> classification."""
    try:
        return PipelineOrchestrator(db).run_full_pipeline(
            name=payload.name,
            message=payload.message,
            actor_role=actor_role,
            signature_bits=payload.signature_bits,
            channel_noise=payload.channel_noise,
            attack_type=payload.attack_type,
            intensity=payload.intensity,
            qber_warning_threshold=payload.qber_warning_threshold,
            qber_alert_threshold=payload.qber_alert_threshold,
            significance_alpha=payload.significance_alpha,
            seed=payload.seed,
        )
    except ValueError as exc:
        raise DomainValidationError(str(exc), module="threat_detection") from exc
