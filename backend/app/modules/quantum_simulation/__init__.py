"""Quantum Simulation Engine module.

Boundary: Quantum state modelling, mathematical operators, and optional independent
validation via Qiskit. Contains no HTTP, database, or protocol-specific logic.
"""

from app.modules.quantum_simulation.interfaces import (
    MODULE_DESCRIPTOR,
    QuantumCircuitValidator,
    QuantumSimulatorBackend,
)
from app.modules.quantum_simulation.service import QuantumSimulationService

__all__ = [
    "MODULE_DESCRIPTOR",
    "QuantumCircuitValidator",
    "QuantumSimulatorBackend",
    "QuantumSimulationService",
]
