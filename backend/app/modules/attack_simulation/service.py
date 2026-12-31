"""Updated Attack Simulation Service wired to QdsAttackSimulator."""

from typing import Any

from app.core.math_models.contracts import ModuleDescriptor, ModuleReadiness, StageArtifact
from app.modules.attack_simulation.engine import QdsAttackSimulator
from app.modules.attack_simulation.interfaces import MODULE_DESCRIPTOR, AttackModelPort

OPERATIONAL_DESCRIPTOR = ModuleDescriptor(
    stage=MODULE_DESCRIPTOR.stage,
    name=MODULE_DESCRIPTOR.name,
    description=(
        "Applies controlled adversarial perturbations (intercept-resend, message tamper, "
        "signature forgery, replay, impersonation, depolarizing noise) to QDS artifacts."
    ),
    readiness=ModuleReadiness.OPERATIONAL,
    owner_boundary=MODULE_DESCRIPTOR.owner_boundary,
    planned_dependencies=("app.modules.qds_protocol", "numpy"),
)


class AttackSimulationService:
    """Executes adversarial attack scenarios against QDS artifacts."""

    def __init__(self, attack_model: AttackModelPort | None = None) -> None:
        self._attack_model: AttackModelPort = attack_model or QdsAttackSimulator()

    def get_descriptor(self) -> ModuleDescriptor:
        """Return architectural metadata and readiness state."""
        return OPERATIONAL_DESCRIPTOR

    def simulate_attack(
        self,
        experiment_id: str,
        protocol_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        """Apply the requested attack scenario."""
        return self._attack_model.apply_attack(experiment_id, protocol_artifact, parameters)
