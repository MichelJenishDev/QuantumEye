"""Abstract contracts for the QDS Protocol Engine.

IMPORTANT: No Quantum Digital Signature protocol specification is assumed here.
All protocol phases, key-distribution rules, and message structures remain deferred
until explicitly specified by the software architect.
"""

from typing import Any, Protocol

from app.core.math_models.contracts import (
    ModuleDescriptor,
    ModuleReadiness,
    PipelineStage,
    StageArtifact,
)

MODULE_DESCRIPTOR = ModuleDescriptor(
    stage=PipelineStage.QDS_PROTOCOL,
    name="QDS Protocol Engine",
    description=(
        "Executes formally specified Quantum Digital Signature protocol workflows "
        "on top of simulation outputs. No protocol specification is assumed yet."
    ),
    readiness=ModuleReadiness.AWAITING_SPECIFICATION,
    owner_boundary="app.modules.qds_protocol",
    planned_dependencies=("app.modules.quantum_simulation", "numpy"),
)


class QdsProtocolPort(Protocol):
    """Port to be implemented once the target QDS protocol specification is approved."""

    def execute_protocol(
        self,
        experiment_id: str,
        simulation_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        """Run the approved QDS protocol specification and return its transcript artifact."""
        ...
