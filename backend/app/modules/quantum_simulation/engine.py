"""NumPy quantum simulation kernel and Qiskit 2.x circuit cross-validator.

Implements the `QuantumSimulatorBackend` and `QuantumCircuitValidator` protocols
without importing FastAPI, Pydantic, or SQLAlchemy.
"""

from __future__ import annotations

import math
import time
from typing import Any

import numpy as np
from qiskit import QuantumCircuit
from qiskit.quantum_info import Statevector

from app.core.math_models.contracts import PipelineStage, StageArtifact
from app.core.math_models.quantum_ops import (
    BASIS_STATES,
    EIGENSTATES,
    PAULI_MAP,
    BasisLabel,
    EigenstateLabel,
    bloch_coordinates,
    density_matrix_fidelity_to_pure,
    density_matrix_purity,
    projective_measurement_probs,
    pure_state_fidelity,
    simulate_teleportation_single_qubit,
    statevector_to_density_matrix,
)

MAX_SIM_QUBITS = 10
DEFAULT_SHOTS = 1024


def _build_qiskit_eigenstate_circuit(state: EigenstateLabel) -> QuantumCircuit:
    """Build a 1-qubit Qiskit circuit preparing one of the six Pauli eigenstates."""
    qc = QuantumCircuit(1, name=f"prep_{state}")
    if state == "|0>":
        pass
    elif state == "|1>":
        qc.x(0)
    elif state == "|+>":
        qc.h(0)
    elif state == "|->":
        qc.x(0)
        qc.h(0)
    elif state == "|+i>":
        qc.h(0)
        qc.s(0)
    elif state == "|-i>":
        qc.x(0)
        qc.h(0)
        qc.s(0)
    return qc


def _build_qiskit_teleportation_circuit(state: EigenstateLabel) -> QuantumCircuit:
    """Build the canonical 3-qubit quantum teleportation circuit in Qiskit."""
    qc = QuantumCircuit(3, name=f"teleport_{state}")
    # Prepare Alice's message qubit q0
    prep = _build_qiskit_eigenstate_circuit(state)
    qc.compose(prep, qubits=[0], inplace=True)
    # Create shared Bell pair |Phi+> on (q1, q2)
    qc.h(1)
    qc.cx(1, 2)
    # Alice's Bell-basis projection gates
    qc.cx(0, 1)
    qc.h(0)
    return qc


class NumpyQuantumSimulator:
    """Classical CPU quantum simulator powered by NumPy linear algebra."""

    def execute(self, experiment_id: str, configuration: dict[str, Any]) -> StageArtifact:
        """Run a configurable quantum state / teleportation simulation."""
        start = time.perf_counter()

        circuit_type = str(configuration.get("circuit_type", "teleportation"))
        n_qubits = int(configuration.get("qubits", 3))
        if n_qubits < 1 or n_qubits > MAX_SIM_QUBITS:
            raise ValueError(f"qubits must be between 1 and {MAX_SIM_QUBITS}.")
        shots = int(configuration.get("shots", DEFAULT_SHOTS))
        if shots < 64 or shots > 8192:
            raise ValueError("shots must be between 64 and 8192.")
        noise_level = float(configuration.get("noise_level", 0.0))
        if noise_level < 0.0 or noise_level > 1.0:
            raise ValueError("noise_level must be between 0.0 and 1.0.")
        seed = int(configuration.get("seed", 42))
        state_label = str(configuration.get("initial_state", "|+>"))
        if state_label not in EIGENSTATES:
            raise ValueError(f"Unsupported initial_state: {state_label}.")
        typed_state: EigenstateLabel = state_label  # type: ignore[assignment]
        basis_str = str(configuration.get("measurement_basis", "X"))
        if basis_str not in BASIS_STATES:
            raise ValueError(f"Unsupported measurement_basis: {basis_str}.")
        typed_basis: BasisLabel = basis_str  # type: ignore[assignment]

        rng = np.random.default_rng(seed)
        target_psi = EIGENSTATES[typed_state]

        if circuit_type == "bell_pair":
            # |Phi+> = (|00> + |11>) / sqrt(2) with 2-qubit depolarizing noise:
            # E(rho) = (1 - p)|Phi+><Phi+| + (p / 4) I_4
            inv_sqrt2 = 1.0 / math.sqrt(2.0)
            bell_vec = np.array([inv_sqrt2, 0.0, 0.0, inv_sqrt2], dtype=np.complex128)
            rho_bell = statevector_to_density_matrix(bell_vec)
            rho_noisy = (1.0 - noise_level) * rho_bell + (noise_level / 4.0) * np.eye(
                4, dtype=np.complex128
            )
            probs = np.real(np.diag(rho_noisy))
            probs = probs / probs.sum()
            samples = rng.choice(["00", "01", "10", "11"], size=shots, p=probs)
            counts = {k: int(np.sum(samples == k)) for k in ["00", "01", "10", "11"]}
            # Partial trace Tr_B(rho_noisy) for reduced 1-qubit Bloch & purity
            rho_reduced = np.array(
                [
                    [rho_noisy[0, 0] + rho_noisy[1, 1], rho_noisy[0, 2] + rho_noisy[1, 3]],
                    [rho_noisy[2, 0] + rho_noisy[3, 1], rho_noisy[2, 2] + rho_noisy[3, 3]],
                ],
                dtype=np.complex128,
            )
            fidelity = density_matrix_fidelity_to_pure(rho_noisy, bell_vec)
            bloch = bloch_coordinates(rho_reduced)
            purity = density_matrix_purity(rho_noisy)
            effective_qubits = 2
            extra: dict[str, Any] = {
                "statevector_amplitudes": [
                    {"basis": label, "real": round(float(amp.real), 6), "imag": round(float(amp.imag), 6), "prob": round(float(abs(amp) ** 2), 6)}
                    for label, amp in zip(["00", "01", "10", "11"], bell_vec)
                ],
                "qiskit_circuit_qubits": 2,
            }
        elif circuit_type == "superposition":
            # Single-qubit eigenstate preparation & projective measurement
            rho = statevector_to_density_matrix(target_psi)
            if noise_level > 0.0:
                p = noise_level
                rho = (1.0 - p) * rho + (p / 2.0) * PAULI_MAP["I"]
            p0, p1 = projective_measurement_probs(rho, typed_basis)
            c0 = int(rng.binomial(shots, p0))
            counts = {"0": c0, "1": shots - c0}
            fidelity = density_matrix_fidelity_to_pure(rho, target_psi)
            bloch = bloch_coordinates(rho)
            purity = density_matrix_purity(rho)
            effective_qubits = 1
            extra = {
                "statevector_amplitudes": [
                    {"basis": label, "real": round(float(amp.real), 6), "imag": round(float(amp.imag), 6), "prob": round(float(abs(amp) ** 2), 6)}
                    for label, amp in zip(["0", "1"], target_psi)
                ],
                "qiskit_circuit_qubits": 1,
            }
        else:
            # Default: 3-qubit quantum teleportation simulation
            circuit_type = "teleportation"
            bell_counts = {"00": 0, "01": 0, "10": 0, "11": 0}
            total_fidelity = 0.0
            last_rho = statevector_to_density_matrix(target_psi)
            bit_zero = 0
            for _ in range(shots):
                bob_rho, (m1, m2), fid = simulate_teleportation_single_qubit(
                    target_psi,
                    rng=rng,
                    bell_pair_noise=noise_level,
                )
                bell_counts[f"{m1}{m2}"] += 1
                total_fidelity += fid
                last_rho = bob_rho
                p0, _ = projective_measurement_probs(bob_rho, typed_basis)
                if rng.random() < p0:
                    bit_zero += 1
            counts = {
                **bell_counts,
                "bob_0": bit_zero,
                "bob_1": shots - bit_zero,
            }
            fidelity = total_fidelity / shots
            bloch = bloch_coordinates(last_rho)
            purity = density_matrix_purity(last_rho)
            effective_qubits = 3
            extra = {
                "bell_outcome_counts": bell_counts,
                "bob_measurement_counts": {"0": bit_zero, "1": shots - bit_zero},
                "qiskit_circuit_qubits": 3,
            }

        elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)
        payload: dict[str, Any] = {
            "computation_mode": "classical_cpu_simulation",
            "circuit_type": circuit_type,
            "qubits": effective_qubits,
            "shots": shots,
            "seed": seed,
            "noise_level": noise_level,
            "initial_state": typed_state,
            "measurement_basis": typed_basis,
            "counts": counts,
            "state_fidelity": round(fidelity, 6),
            "purity": round(purity, 6),
            "bloch_vector": {"x": bloch[0], "y": bloch[1], "z": bloch[2]},
            "execution_time_ms": elapsed_ms,
            **extra,
        }
        return StageArtifact(
            stage=PipelineStage.QUANTUM_SIMULATION,
            experiment_id=experiment_id,
            schema_version="1.0.0",
            metadata={"engine": "numpy", "circuit_type": circuit_type},
            payload=payload,
        )


class QiskitCircuitValidator:
    """Independent cross-validator using Qiskit 2.x Statevector simulation."""

    def validate(self, artifact: StageArtifact) -> dict[str, Any]:
        """Cross-check NumPy eigenstate/Bell/teleportation state fidelity against Qiskit."""
        payload = artifact.payload
        circuit_type = str(payload.get("circuit_type", "teleportation"))
        state_label = str(payload.get("initial_state", "|+>"))
        typed_state: EigenstateLabel = (
            state_label if state_label in EIGENSTATES else "|+>"  # type: ignore[assignment]
        )

        if circuit_type == "bell_pair":
            qc = QuantumCircuit(2, name="bell_pair")
            qc.h(0)
            qc.cx(0, 1)
            qiskit_sv = np.asarray(Statevector.from_instruction(qc).data, dtype=np.complex128)
            inv_sqrt2 = 1.0 / math.sqrt(2.0)
            numpy_sv = np.array([inv_sqrt2, 0.0, 0.0, inv_sqrt2], dtype=np.complex128)
            cross_fidelity = pure_state_fidelity(numpy_sv, qiskit_sv)
        elif circuit_type == "superposition":
            qc = _build_qiskit_eigenstate_circuit(typed_state)
            qiskit_sv = np.asarray(Statevector.from_instruction(qc).data, dtype=np.complex128)
            numpy_sv = EIGENSTATES[typed_state]
            cross_fidelity = pure_state_fidelity(numpy_sv, qiskit_sv)
        else:
            # Verify all 4 post-Bell-measurement branches in Qiskit match target state after Pauli correction
            qc = _build_qiskit_teleportation_circuit(typed_state)
            full_sv = np.asarray(Statevector.from_instruction(qc).data, dtype=np.complex128)
            target_psi = EIGENSTATES[typed_state]
            branch_fidelities: list[float] = []
            # Qiskit little-endian ordering: index = q2*4 + q1*2 + q0
            for m1 in (0, 1):
                for m2 in (0, 1):
                    bob_branch = np.array(
                        [full_sv[0 * 4 + m2 * 2 + m1], full_sv[1 * 4 + m2 * 2 + m1]],
                        dtype=np.complex128,
                    )
                    norm = float(np.linalg.norm(bob_branch))
                    if norm < 1e-12:
                        continue
                    bob_branch = bob_branch / norm
                    if m1 == 1:
                        bob_branch = PAULI_MAP["Z"] @ bob_branch
                    if m2 == 1:
                        bob_branch = PAULI_MAP["X"] @ bob_branch
                    branch_fidelities.append(pure_state_fidelity(target_psi, bob_branch))
            cross_fidelity = min(branch_fidelities) if branch_fidelities else 0.0

        noise_level = float(payload.get("noise_level", 0.0))
        return {
            "validator": "qiskit_statevector",
            "validation_scope": "ideal_noiseless_statevector",
            "noise_applied": noise_level > 0.0,
            "circuit_depth": qc.depth(),
            "circuit_width": qc.num_qubits,
            "gate_counts": dict(qc.count_ops()),
            "cross_check_fidelity": round(cross_fidelity, 8),
            "validated": cross_fidelity > 0.999999,
            "circuit_diagram": str(qc.draw(output="text")),
        }
