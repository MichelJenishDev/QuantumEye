"""Updated Statistical Detection Service wired to SciPyStatisticalDetector (non-ML)."""

from typing import Any

from app.core.math_models.contracts import ModuleDescriptor, ModuleReadiness, StageArtifact
from app.modules.statistical_detection.engine import SciPyStatisticalDetector
from app.modules.statistical_detection.interfaces import (
    MODULE_DESCRIPTOR,
    StatisticalDetectorPort,
)

OPERATIONAL_DESCRIPTOR = ModuleDescriptor(
    stage=MODULE_DESCRIPTOR.stage,
    name=MODULE_DESCRIPTOR.name,
    description=(
        "Performs formal non-ML statistical detection (QBER, exact binomial test, "
        "chi-square test, Wilson 95% CI, Hoeffding bound) using SciPy and NumPy."
    ),
    readiness=ModuleReadiness.OPERATIONAL,
    owner_boundary=MODULE_DESCRIPTOR.owner_boundary,
    planned_dependencies=("app.modules.protocol_verification", "scipy", "numpy", "pandas"),
)


class StatisticalDetectionService:
    """Executes non-ML statistical anomaly detection."""

    def __init__(self, detector: StatisticalDetectorPort | None = None) -> None:
        self._detector: StatisticalDetectorPort = detector or SciPyStatisticalDetector()

    def get_descriptor(self) -> ModuleDescriptor:
        """Return architectural metadata and readiness state."""
        return OPERATIONAL_DESCRIPTOR

    def run_detection(
        self,
        experiment_id: str,
        verification_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        """Execute statistical threat detection."""
        return self._detector.detect(experiment_id, verification_artifact, parameters)
