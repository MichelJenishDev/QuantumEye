"""Shared pure-Python quantum linear algebra helpers (NumPy only).

This module has zero dependencies on FastAPI, Pydantic, or SQLAlchemy.
It provides exact 1-qubit and multi-qubit mathematical primitives used by the
Quantum Simulation, QDS Protocol, and Attack Simulation engines.
"""

from __future__ import annotations

import math
from typing import Literal

import numpy as np
from numpy.typing import NDArray

ComplexArray = NDArray[np.complex128]
PauliLabel = Literal["I", "X", "Y", "Z"]
BasisLabel = Literal["Z", "X", "Y"]
EigenstateLabel = Literal["|0>", "|1>", "|+>", "|->", "|+i>", "|-i>"]

# Standard single-qubit Pauli matrices
PAULI_I: ComplexArray = np.array([[1, 0], [0, 1]], dtype=np.complex128)
PAULI_X: ComplexArray = np.array([[0, 1], [1, 0]], dtype=np.complex128)
PAULI_Y: ComplexArray = np.array([[0, -1j], [1j, 0]], dtype=np.complex128)
PAULI_Z: ComplexArray = np.array([[1, 0], [0, -1]], dtype=np.complex128)
HADAMARD: ComplexArray = (1.0 / math.sqrt(2.0)) * np.array([[1, 1], [1, -1]], dtype=np.complex128)
PHASE_S: ComplexArray = np.array([[1, 0], [0, 1j]], dtype=np.complex128)
PHASE_SDG: ComplexArray = np.array([[1, 0], [0, -1j]], dtype=np.complex128)

PAULI_MAP: dict[PauliLabel, ComplexArray] = {
    "I": PAULI_I,
    "X": PAULI_X,
    "Y": PAULI_Y,
    "Z": PAULI_Z,
}

_INV_SQRT2 = 1.0 / math.sqrt(2.0)

# The six Pauli eigenstates across Z, X, and Y bases
EIGENSTATES: dict[EigenstateLabel, ComplexArray] = {
    "|0>": np.array([1.0, 0.0], dtype=np.complex128),
    "|1>": np.array([0.0, 1.0], dtype=np.complex128),
    "|+>": np.array([_INV_SQRT2, _INV_SQRT2], dtype=np.complex128),
    "|->": np.array([_INV_SQRT2, -_INV_SQRT2], dtype=np.complex128),
    "|+i>": np.array([_INV_SQRT2, 1j * _INV_SQRT2], dtype=np.complex128),
    "|-i>": np.array([_INV_SQRT2, -1j * _INV_SQRT2], dtype=np.complex128),
}

BASIS_STATES: dict[BasisLabel, tuple[EigenstateLabel, EigenstateLabel]] = {
    "Z": ("|0>", "|1>"),
    "X": ("|+>", "|->"),
    "Y": ("|+i>", "|-i>"),
}


def statevector_to_density_matrix(psi: ComplexArray) -> ComplexArray:
    """Compute rho = |psi><psi| for a normalized pure statevector."""
    col = psi.reshape(-1, 1)
    return np.asarray(col @ col.conj().T, dtype=np.complex128)


def pure_state_fidelity(psi: ComplexArray, phi: ComplexArray) -> float:
    """Compute pure-state fidelity F(|psi>, |phi>) = |<psi|phi>|^2 in [0, 1]."""
    overlap = np.vdot(psi, phi)
    value = float(np.abs(overlap) ** 2)
    return float(np.clip(value, 0.0, 1.0))


def density_matrix_fidelity_to_pure(rho: ComplexArray, target_psi: ComplexArray) -> float:
    """Compute fidelity F(rho, |psi><psi|) = <psi|rho|psi> in [0, 1]."""
    value = float(np.real(np.vdot(target_psi, rho @ target_psi)))
    return float(np.clip(value, 0.0, 1.0))


def density_matrix_purity(rho: ComplexArray) -> float:
    """Compute purity Tr(rho^2) in [1/d, 1]."""
    return float(np.clip(np.real(np.trace(rho @ rho)), 0.0, 1.0))


def bloch_coordinates(rho: ComplexArray) -> tuple[float, float, float]:
    """Return Bloch vector (x, y, z) = (Tr(rho X), Tr(rho Y), Tr(rho Z)) for a 1-qubit state."""
    x = float(np.real(np.trace(rho @ PAULI_X)))
    y = float(np.real(np.trace(rho @ PAULI_Y)))
    z = float(np.real(np.trace(rho @ PAULI_Z)))
    return (round(x, 6), round(y, 6), round(z, 6))


def apply_depolarizing_channel(rho: ComplexArray, probability: float) -> ComplexArray:
    """Apply a completely depolarizing single-qubit channel with parameter p in [0, 1].

    E(rho) = (1 - p) rho + p * (I / 2)

    Contracts the Bloch vector monotonically to (0, 0, 0) as p -> 1 without
    inverting past the maximally mixed state (consistent with the 2-qubit Bell
    depolarizing channel (1 - p) rho + (p / 4) I_4).
    """
    p = float(np.clip(probability, 0.0, 1.0))
    if p == 0.0:
        return rho.copy()
    return np.asarray((1.0 - p) * rho + (p / 2.0) * PAULI_I, dtype=np.complex128)


def projective_measurement_probs(rho: ComplexArray, basis: BasisLabel) -> tuple[float, float]:
    """Return measurement outcome probabilities (P(bit=0), P(bit=1)) in the given Pauli basis."""
    s0, s1 = BASIS_STATES[basis]
    p0 = density_matrix_fidelity_to_pure(rho, EIGENSTATES[s0])
    p1 = density_matrix_fidelity_to_pure(rho, EIGENSTATES[s1])
    total = p0 + p1
    if total <= 0.0:
        return (0.5, 0.5)
    return (p0 / total, p1 / total)


def simulate_teleportation_single_qubit(
    target_psi: ComplexArray,
    *,
    rng: np.random.Generator,
    bell_pair_noise: float = 0.0,
    pauli_correction_override: tuple[int, int] | None = None,
) -> tuple[ComplexArray, tuple[int, int], float]:
    """Simulate 3-qubit quantum teleportation of a 1-qubit state via a Bell pair.

    Qubit layout (NumPy tensor order q0 (Alice msg) ⊗ q1 (Alice Bell) ⊗ q2 (Bob Bell)):
      1. Prepare |Phi+> = (|00> + |11>) / sqrt(2) on (q1, q2).
      2. Apply optional depolarizing noise on the shared Bell qubit to model channel loss/noise.
      3. Alice applies CNOT(q0 -> q1) and H(q0), then measures (q0, q1) -> (m1, m2).
      4. Bob applies Pauli recovery X^{m2} Z^{m1} (or overridden bits to simulate tampering).

    Returns:
      (bob_density_matrix, (m1, m2), fidelity_to_target)
    """
    # Build initial 3-qubit pure state: |psi> ⊗ |Phi+>
    phi_plus = np.array([_INV_SQRT2, 0.0, 0.0, _INV_SQRT2], dtype=np.complex128)
    full_psi = np.kron(target_psi, phi_plus)

    # CNOT(q0 -> q1) on 3 qubits
    cnot_01 = np.kron(
        np.array(
            [
                [1, 0, 0, 0],
                [0, 1, 0, 0],
                [0, 0, 0, 1],
                [0, 0, 1, 0],
            ],
            dtype=np.complex128,
        ),
        PAULI_I,
    )
    # H on q0
    h_0 = np.kron(HADAMARD, np.kron(PAULI_I, PAULI_I))

    evolved_psi = h_0 @ (cnot_01 @ full_psi)

    # Project onto Alice's measurement outcome (m1, m2) with Born rule probabilities
    probs = np.zeros(4, dtype=np.float64)
    collapsed_bob_states: list[ComplexArray] = []
    for idx in range(4):
        bob_vec = evolved_psi[idx * 2 : idx * 2 + 2]
        p = float(np.real(np.vdot(bob_vec, bob_vec)))
        probs[idx] = p
        if p > 1e-12:
            collapsed_bob_states.append(bob_vec / math.sqrt(p))
        else:
            collapsed_bob_states.append(np.array([1.0, 0.0], dtype=np.complex128))

    probs = probs / probs.sum()
    outcome_idx = int(rng.choice(4, p=probs))
    m1 = (outcome_idx >> 1) & 1
    m2 = outcome_idx & 1
    bob_vec = collapsed_bob_states[outcome_idx]

    # Bob applies Pauli correction X^{m2} Z^{m1}
    c1, c2 = (m1, m2) if pauli_correction_override is None else pauli_correction_override
    if c1 == 1:
        bob_vec = PAULI_Z @ bob_vec
    if c2 == 1:
        bob_vec = PAULI_X @ bob_vec

    bob_rho = statevector_to_density_matrix(bob_vec)
    if bell_pair_noise > 0.0:
        bob_rho = apply_depolarizing_channel(bob_rho, bell_pair_noise)

    fidelity = density_matrix_fidelity_to_pure(bob_rho, target_psi)
    return bob_rho, (m1, m2), fidelity
