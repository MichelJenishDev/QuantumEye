"""Abstract contracts for the Quantum Simulation Engine.

No quantum algorithms or state evolution equations are defined here.
Concrete implementations must be approved by the lead architect.
"""

from typing import Any, Protocol

from app.core.math_models.contracts import (
    ModuleDescriptor,
    ModuleReadiness,
    PipelineStage,
    StageArtifact,
)

MODULE_DESCRIPTOR = ModuleDescriptor(
    stage=PipelineStage.QUANTUM_SIMULATION,
    name="Quantum Simulation Engine",
    description=(
        "Responsible for mathematical state modelling, NumPy-based simulation kernels, "
        "and independent quantum circuit validation via Qiskit."
    ),
    readiness=ModuleReadiness.AWAITING_SPECIFICATION,
    owner_boundary="app.modules.quantum_simulation",
    planned_dependencies=("numpy", "qiskit", "scipy"),
)


class QuantumSimulatorBackend(Protocol):
    """Port for a mathematical quantum simulation backend (e.g., NumPy engine)."""

    def execute(self, experiment_id: str, configuration: dict[str, Any]) -> StageArtifact:
        """Execute a quantum simulation run and return an immutable stage artifact."""
        ...


class QuantumCircuitValidator(Protocol):
    """Port for independent circuit cross-validation (e.g., Qiskit)."""

    def validate(self, artifact: StageArtifact) -> dict[str, Any]:
        """Cross-check a simulation artifact against an independent circuit backend."""
        ...
