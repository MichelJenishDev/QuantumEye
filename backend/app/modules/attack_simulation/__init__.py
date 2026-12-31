"""Attack Simulation Engine module.

Boundary: Models adversarial interference and attack scenarios against protocol runs.
"""

from app.modules.attack_simulation.interfaces import MODULE_DESCRIPTOR, AttackModelPort
from app.modules.attack_simulation.service import AttackSimulationService

__all__ = ["MODULE_DESCRIPTOR", "AttackModelPort", "AttackSimulationService"]
