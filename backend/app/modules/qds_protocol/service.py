"""Updated QDS Protocol Service wired to the Teleportation-based QDS simulator."""

from typing import Any

from app.core.math_models.contracts import ModuleDescriptor, ModuleReadiness, StageArtifact
from app.modules.qds_protocol.engine import TeleportationQdsProtocol
from app.modules.qds_protocol.interfaces import MODULE_DESCRIPTOR, QdsProtocolPort

OPERATIONAL_DESCRIPTOR = ModuleDescriptor(
    stage=MODULE_DESCRIPTOR.stage,
    name=MODULE_DESCRIPTOR.name,
    description=(
        "Simulates a teleportation-based Quantum Digital Signature protocol binding "
        "SHA-256 document digests to Pauli eigenstates with Bell-pair recovery and nonces."
    ),
    readiness=ModuleReadiness.OPERATIONAL,
    owner_boundary=MODULE_DESCRIPTOR.owner_boundary,
    planned_dependencies=("app.modules.quantum_simulation", "numpy"),
)


class QdsProtocolService:
    """Executes the teleportation-based QDS simulation workflow."""

    def __init__(self, protocol: QdsProtocolPort | None = None) -> None:
        self._protocol: QdsProtocolPort = protocol or TeleportationQdsProtocol()

    def get_descriptor(self) -> ModuleDescriptor:
        """Return architectural metadata and readiness state."""
        return OPERATIONAL_DESCRIPTOR

    def execute(
        self,
        experiment_id: str,
        simulation_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        """Execute teleportation-based QDS signing and transmission."""
        return self._protocol.execute_protocol(experiment_id, simulation_artifact, parameters)
