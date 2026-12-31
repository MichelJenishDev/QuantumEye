"""Updated Quantum Simulation Service wired with NumPy backend and Qiskit validator."""

from typing import Any

from app.core.math_models.contracts import ModuleDescriptor, ModuleReadiness, StageArtifact
from app.modules.quantum_simulation.engine import NumpyQuantumSimulator, QiskitCircuitValidator
from app.modules.quantum_simulation.interfaces import (
    MODULE_DESCRIPTOR,
    QuantumCircuitValidator,
    QuantumSimulatorBackend,
)

OPERATIONAL_DESCRIPTOR = ModuleDescriptor(
    stage=MODULE_DESCRIPTOR.stage,
    name=MODULE_DESCRIPTOR.name,
    description=(
        "Executes classical CPU quantum state, Bell-pair, and 3-qubit teleportation "
        "simulations using NumPy, cross-validated independently with Qiskit Statevector."
    ),
    readiness=ModuleReadiness.OPERATIONAL,
    owner_boundary=MODULE_DESCRIPTOR.owner_boundary,
    planned_dependencies=("numpy", "qiskit", "scipy"),
)


class QuantumSimulationService:
    """Coordinates simulation backends without coupling to FastAPI or SQLAlchemy."""

    def __init__(
        self,
        backend: QuantumSimulatorBackend | None = None,
        validator: QuantumCircuitValidator | None = None,
    ) -> None:
        self._backend: QuantumSimulatorBackend = backend or NumpyQuantumSimulator()
        self._validator: QuantumCircuitValidator = validator or QiskitCircuitValidator()

    def get_descriptor(self) -> ModuleDescriptor:
        """Return architectural metadata and readiness state."""
        return OPERATIONAL_DESCRIPTOR

    def run_simulation(self, experiment_id: str, configuration: dict[str, Any]) -> StageArtifact:
        """Run the NumPy simulation kernel and cross-validate with Qiskit."""
        artifact = self._backend.execute(experiment_id, configuration)
        validation_report = self._validator.validate(artifact)
        return StageArtifact(
            stage=artifact.stage,
            experiment_id=artifact.experiment_id,
            schema_version=artifact.schema_version,
            metadata={**artifact.metadata, "validation": validation_report},
            payload=artifact.payload,
        )
