"""Abstract contracts for the Attack Simulation Engine."""

from typing import Any, Protocol

from app.core.math_models.contracts import (
    ModuleDescriptor,
    ModuleReadiness,
    PipelineStage,
    StageArtifact,
)

MODULE_DESCRIPTOR = ModuleDescriptor(
    stage=PipelineStage.ATTACK_SIMULATION,
    name="Attack Simulation Engine",
    description=(
        "Models controlled adversarial scenarios and threat perturbations applied "
        "to protocol execution artifacts for robustness research."
    ),
    readiness=ModuleReadiness.AWAITING_SPECIFICATION,
    owner_boundary="app.modules.attack_simulation",
    planned_dependencies=("app.modules.qds_protocol", "numpy"),
)


class AttackModelPort(Protocol):
    """Port representing a formally defined cyberattack simulation scenario."""

    def apply_attack(
        self,
        experiment_id: str,
        protocol_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        """Apply an approved adversarial model to a protocol artifact."""
        ...
