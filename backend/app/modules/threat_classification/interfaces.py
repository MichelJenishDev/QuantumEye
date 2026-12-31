"""Abstract contracts for the Threat Classification Engine."""

from typing import Any, Protocol

from app.core.math_models.contracts import (
    ModuleDescriptor,
    ModuleReadiness,
    PipelineStage,
    StageArtifact,
)

MODULE_DESCRIPTOR = ModuleDescriptor(
    stage=PipelineStage.THREAT_CLASSIFICATION,
    name="Threat Classification Engine",
    description=(
        "Maps statistical detection evidence into formal threat taxonomies and "
        "rule-based severity classifications for downstream security analytics."
    ),
    readiness=ModuleReadiness.AWAITING_SPECIFICATION,
    owner_boundary="app.modules.threat_classification",
    planned_dependencies=("app.modules.statistical_detection",),
)


class ThreatClassifierPort(Protocol):
    """Port for deterministic / rule-based threat classification."""

    def classify(
        self,
        experiment_id: str,
        detection_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        """Classify statistical findings into an approved threat taxonomy."""
        ...
