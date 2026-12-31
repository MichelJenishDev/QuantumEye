"""Framework-independent pipeline stage identifiers and abstract data envelopes.

No quantum simulation logic, QDS protocol rules, or statistical detection algorithms
are implemented here. These types establish clean boundaries between modules.
"""

from dataclasses import dataclass, field
from enum import StrEnum
from typing import Any


class PipelineStage(StrEnum):
    """Canonical QuantumEye research processing pipeline stages."""

    QUANTUM_SIMULATION = "quantum_simulation"
    QDS_PROTOCOL = "qds_protocol"
    ATTACK_SIMULATION = "attack_simulation"
    PROTOCOL_VERIFICATION = "protocol_verification"
    STATISTICAL_DETECTION = "statistical_detection"
    THREAT_CLASSIFICATION = "threat_classification"
    ANALYTICS = "analytics"


class ModuleReadiness(StrEnum):
    """Implementation status of an architectural module."""

    OPERATIONAL = "operational"
    SCAFFOLDED = "scaffolded"
    AWAITING_SPECIFICATION = "awaiting_specification"


@dataclass(frozen=True)
class ModuleDescriptor:
    """Describes a backend engine's responsibility and readiness without coupling to HTTP."""

    stage: PipelineStage
    name: str
    description: str
    readiness: ModuleReadiness
    owner_boundary: str
    planned_dependencies: tuple[str, ...] = ()


@dataclass(frozen=True)
class StageArtifact:
    """Generic, immutable payload envelope exchanged between future pipeline stages.

    Concrete domain payloads (e.g., quantum state representations, protocol transcripts,
    statistical test outputs) will be formally specified and approved in later phases.
    """

    stage: PipelineStage
    experiment_id: str
    schema_version: str = "0.1.0"
    metadata: dict[str, Any] = field(default_factory=dict)
    payload: dict[str, Any] = field(default_factory=dict)
