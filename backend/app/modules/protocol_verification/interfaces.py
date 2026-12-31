"""Abstract contracts for the Protocol Verification Engine."""

from typing import Any, Protocol

from app.core.math_models.contracts import (
    ModuleDescriptor,
    ModuleReadiness,
    PipelineStage,
    StageArtifact,
)

MODULE_DESCRIPTOR = ModuleDescriptor(
    stage=PipelineStage.PROTOCOL_VERIFICATION,
    name="Protocol Verification Engine",
    description=(
        "Evaluates formal protocol invariants, consistency checks, and verification "
        "criteria against simulated protocol and attack transcripts."
    ),
    readiness=ModuleReadiness.AWAITING_SPECIFICATION,
    owner_boundary="app.modules.protocol_verification",
    planned_dependencies=("app.modules.qds_protocol", "app.modules.attack_simulation"),
)


class ProtocolVerifierPort(Protocol):
    """Port for verifying protocol integrity and invariants."""

    def verify(
        self,
        experiment_id: str,
        subject_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        """Verify protocol invariants and emit a verification artifact."""
        ...
