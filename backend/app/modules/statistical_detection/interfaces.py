"""Abstract contracts for the Statistical Detection Engine.

Design constraint: Primary threat detection relies on formal statistical methods
(SciPy / NumPy), not machine learning models.
"""

from typing import Any, Protocol

from app.core.math_models.contracts import (
    ModuleDescriptor,
    ModuleReadiness,
    PipelineStage,
    StageArtifact,
)

MODULE_DESCRIPTOR = ModuleDescriptor(
    stage=PipelineStage.STATISTICAL_DETECTION,
    name="Statistical Detection Engine",
    description=(
        "Performs formal statistical anomaly and threat detection (non-ML primary path) "
        "over verification outcomes using SciPy and NumPy."
    ),
    readiness=ModuleReadiness.AWAITING_SPECIFICATION,
    owner_boundary="app.modules.statistical_detection",
    planned_dependencies=("app.modules.protocol_verification", "scipy", "numpy", "pandas"),
)


class StatisticalDetectorPort(Protocol):
    """Port for statistical hypothesis testing and anomaly detection routines."""

    def detect(
        self,
        experiment_id: str,
        verification_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        """Analyze verification metrics and emit statistical detection findings."""
        ...
