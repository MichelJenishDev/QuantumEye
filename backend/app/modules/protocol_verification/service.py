"""Updated Protocol Verification Service wired to QdsProtocolVerifier."""

from typing import Any

from app.core.math_models.contracts import ModuleDescriptor, ModuleReadiness, StageArtifact
from app.modules.protocol_verification.engine import QdsProtocolVerifier
from app.modules.protocol_verification.interfaces import (
    MODULE_DESCRIPTOR,
    ProtocolVerifierPort,
)

OPERATIONAL_DESCRIPTOR = ModuleDescriptor(
    stage=MODULE_DESCRIPTOR.stage,
    name=MODULE_DESCRIPTOR.name,
    description=(
        "Evaluates formal QDS invariants including SHA-256 integrity, commitment match, "
        "nonce freshness, signer identity, state fidelity, and QBER bounds."
    ),
    readiness=ModuleReadiness.OPERATIONAL,
    owner_boundary=MODULE_DESCRIPTOR.owner_boundary,
    planned_dependencies=("app.modules.qds_protocol", "app.modules.attack_simulation"),
)


class ProtocolVerificationService:
    """Executes protocol verification invariant checks."""

    def __init__(self, verifier: ProtocolVerifierPort | None = None) -> None:
        self._verifier: ProtocolVerifierPort = verifier or QdsProtocolVerifier()

    def get_descriptor(self) -> ModuleDescriptor:
        """Return architectural metadata and readiness state."""
        return OPERATIONAL_DESCRIPTOR

    def verify_protocol(
        self,
        experiment_id: str,
        subject_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        """Verify protocol invariants."""
        return self._verifier.verify(experiment_id, subject_artifact, parameters)
