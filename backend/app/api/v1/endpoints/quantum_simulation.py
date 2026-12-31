"""Quantum Simulation Engine REST endpoints."""

from typing import Any

from fastapi import APIRouter

from app.api.deps import ActorRole, DBSession, to_module_status_response
from app.core.exceptions import DomainValidationError
from app.modules.pipeline import PipelineOrchestrator
from app.modules.quantum_simulation import QuantumSimulationService
from app.schemas.common import ModuleStatusResponse
from app.schemas.security import QuantumSimulationRequest

router = APIRouter(prefix="/quantum-simulation", tags=["Quantum Simulation"])
_service = QuantumSimulationService()


@router.get(
    "/status",
    response_model=ModuleStatusResponse,
    summary="Get Quantum Simulation Engine status",
)
def get_quantum_simulation_status() -> ModuleStatusResponse:
    """Return engine metadata and operational readiness."""
    return to_module_status_response(_service.get_descriptor())


@router.post(
    "/simulate",
    summary="Run NumPy quantum simulation cross-validated by Qiskit",
)
def run_quantum_simulation(
    payload: QuantumSimulationRequest,
    db: DBSession,
    actor_role: ActorRole,
) -> dict[str, Any]:
    """Execute a classical CPU quantum simulation and record telemetry."""
    try:
        return PipelineOrchestrator(db).run_quantum_simulation(
            actor_role=actor_role,
            experiment_name=payload.experiment_name,
            configuration=payload.model_dump(exclude={"experiment_name"}),
        )
    except ValueError as exc:
        raise DomainValidationError(str(exc), module="quantum_simulation") from exc
