"""Updated Threat Classification Service wired to RuleBasedThreatClassifier."""

from typing import Any

from app.core.math_models.contracts import ModuleDescriptor, ModuleReadiness, StageArtifact
from app.modules.threat_classification.engine import RuleBasedThreatClassifier
from app.modules.threat_classification.interfaces import (
    MODULE_DESCRIPTOR,
    ThreatClassifierPort,
)

OPERATIONAL_DESCRIPTOR = ModuleDescriptor(
    stage=MODULE_DESCRIPTOR.stage,
    name=MODULE_DESCRIPTOR.name,
    description=(
        "Deterministically classifies verification failures and statistical anomaly "
        "signals into threat categories and severity levels without ML models."
    ),
    readiness=ModuleReadiness.OPERATIONAL,
    owner_boundary=MODULE_DESCRIPTOR.owner_boundary,
    planned_dependencies=("app.modules.statistical_detection",),
)


class ThreatClassificationService:
    """Executes rule-based threat classification."""

    def __init__(self, classifier: ThreatClassifierPort | None = None) -> None:
        self._classifier: ThreatClassifierPort = classifier or RuleBasedThreatClassifier()

    def get_descriptor(self) -> ModuleDescriptor:
        """Return architectural metadata and readiness state."""
        return OPERATIONAL_DESCRIPTOR

    def classify_threats(
        self,
        experiment_id: str,
        detection_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        """Classify statistical findings."""
        return self._classifier.classify(experiment_id, detection_artifact, parameters)
