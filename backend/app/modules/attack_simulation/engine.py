"""Adversarial attack simulation models applied to teleportation-based QDS artifacts.

Supports seven explicit scenarios:
- none (clean baseline)
- intercept_resend (Eve measures in random basis & re-prepares, inducing ~25-33% QBER)
- message_tamper (Document content altered after signing -> SHA-256 mismatch)
- signature_forgery (Eve modifies classical Bell-correction bits / commitment token)
- replay_attack (Reuses an already-consumed signature nonce)
- impersonation (Unauthenticated sender claims Alice's identity)
- depolarizing_noise (Physical channel decoherence degrading Bell-pair fidelity)
"""

from __future__ import annotations

import hashlib
from copy import deepcopy
from typing import Any

import numpy as np

from app.core.math_models.contracts import PipelineStage, StageArtifact
from app.core.math_models.quantum_ops import (
    BASIS_STATES,
    EIGENSTATES,
    BasisLabel,
    apply_depolarizing_channel,
    density_matrix_fidelity_to_pure,
    projective_measurement_probs,
    simulate_teleportation_single_qubit,
    statevector_to_density_matrix,
)

SUPPORTED_ATTACKS: tuple[str, ...] = (
    "none",
    "intercept_resend",
    "message_tamper",
    "signature_forgery",
    "replay_attack",
    "impersonation",
    "depolarizing_noise",
)

BASIS_CHOICES: tuple[BasisLabel, ...] = ("Z", "X", "Y")


class QdsAttackSimulator:
    """Applies controlled, reproducible adversarial perturbations to QDS artifacts."""

    def apply_attack(
        self,
        experiment_id: str,
        protocol_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        attack_type = str(parameters.get("attack_type", "none")).lower().strip()
        if attack_type not in SUPPORTED_ATTACKS:
            raise ValueError(
                f"Unsupported attack_type '{attack_type}'. Allowed: {', '.join(SUPPORTED_ATTACKS)}."
            )

        intensity = float(parameters.get("intensity", 0.5))
        if intensity < 0.0 or intensity > 1.0:
            raise ValueError("intensity must be between 0.0 and 1.0.")

        seed = int(parameters.get("seed", protocol_artifact.payload.get("seed", 42)) + 101)
        rng = np.random.default_rng(seed)
        payload = deepcopy(protocol_artifact.payload)
        records: list[dict[str, Any]] = payload.get("qubit_records", [])
        num_bits = len(records)
        affected_indices: list[int] = []

        if attack_type == "intercept_resend":
            # Eve intercepts a fraction (intensity) of qubits, measures in a random basis,
            # and re-sends the collapsed eigenstate to Bob.
            for rec in records:
                if rng.random() <= intensity:
                    affected_indices.append(int(rec["index"]))
                    eve_basis = BASIS_CHOICES[int(rng.integers(0, 3))]
                    true_psi = EIGENSTATES[rec["eigenstate"]]
                    eve_p0, _ = projective_measurement_probs(
                        statevector_to_density_matrix(true_psi), eve_basis
                    )
                    eve_bit = 0 if rng.random() < eve_p0 else 1
                    resent_state = BASIS_STATES[eve_basis][eve_bit]
                    resent_rho = statevector_to_density_matrix(EIGENSTATES[resent_state])
                    bob_p0, bob_p1 = projective_measurement_probs(resent_rho, rec["basis"])
                    measured_bit = 0 if rng.random() < bob_p0 else 1
                    fid = density_matrix_fidelity_to_pure(resent_rho, true_psi)
                    rec["measured_bit"] = measured_bit
                    rec["fidelity"] = round(fid, 6)
                    rec["p_zero"] = round(bob_p0, 6)
                    rec["p_one"] = round(bob_p1, 6)
                    rec["matched"] = measured_bit == rec["expected_bit"]
                    rec["intercepted_by_eve"] = True
                    rec["eve_basis"] = eve_basis

        elif attack_type == "depolarizing_noise":
            # Apply depolarizing channel E(rho) = (1-p)rho + (p/3)(X rho X + Y rho Y + Z rho Z)
            noise_p = max(0.05, intensity)
            for rec in records:
                affected_indices.append(int(rec["index"]))
                true_psi = EIGENSTATES[rec["eigenstate"]]
                noisy_rho = apply_depolarizing_channel(
                    statevector_to_density_matrix(true_psi), noise_p
                )
                bob_p0, bob_p1 = projective_measurement_probs(noisy_rho, rec["basis"])
                measured_bit = 0 if rng.random() < bob_p0 else 1
                fid = density_matrix_fidelity_to_pure(noisy_rho, true_psi)
                rec["measured_bit"] = measured_bit
                rec["fidelity"] = round(fid, 6)
                rec["p_zero"] = round(bob_p0, 6)
                rec["p_one"] = round(bob_p1, 6)
                rec["matched"] = measured_bit == rec["expected_bit"]

        elif attack_type == "signature_forgery":
            # Eve alters a subset of classical Bell correction bits (m1, m2) and commitment token,
            # physically applying the corrupted Pauli recovery X^{m2} Z^{m1'} to Bob's qubit.
            tampered_count = max(1, int(round(num_bits * max(0.25, intensity))))
            chosen = rng.choice(num_bits, size=min(tampered_count, num_bits), replace=False)
            for idx in chosen:
                rec = records[int(idx)]
                affected_indices.append(int(rec["index"]))
                forged_m1 = 1 - int(rec["bell_m1"])
                forged_m2 = int(rec["bell_m2"])
                true_psi = EIGENSTATES[rec["eigenstate"]]
                forged_rho, _, fid = simulate_teleportation_single_qubit(
                    true_psi,
                    rng=rng,
                    pauli_correction_override=(forged_m1, forged_m2),
                )
                bob_p0, bob_p1 = projective_measurement_probs(forged_rho, rec["basis"])
                measured_bit = 0 if rng.random() < bob_p0 else 1
                rec["bell_m1"] = forged_m1
                rec["measured_bit"] = measured_bit
                rec["fidelity"] = round(fid, 6)
                rec["p_zero"] = round(bob_p0, 6)
                rec["p_one"] = round(bob_p1, 6)
                rec["matched"] = measured_bit == rec["expected_bit"]
                rec["forged_correction"] = True
            payload["commitment_token"] = hashlib.sha256(
                f"forged:{payload.get('commitment_token', '')}".encode("utf-8")
            ).hexdigest()

        elif attack_type == "message_tamper":
            # Document altered in transit -> SHA-256 digest changes completely
            tampered_note = str(parameters.get("tampered_message", "altered-document-payload"))
            payload["content_sha256"] = hashlib.sha256(
                f"tampered:{tampered_note}:{payload.get('content_sha256', '')}".encode("utf-8")
            ).hexdigest()
            payload["message_tampered"] = True

        elif attack_type == "replay_attack":
            payload["is_replayed_nonce"] = True

        elif attack_type == "impersonation":
            payload["identity_verified"] = False
            payload["claimed_signer"] = payload.get("signer_role", "alice")
            payload["actual_origin"] = "eve"
            # Forged sender lacks Alice's secret -> random guessing induces ~50% QBER
            for rec in records:
                affected_indices.append(int(rec["index"]))
                guessed_bit = int(rng.integers(0, 2))
                rec["measured_bit"] = guessed_bit
                rec["fidelity"] = 0.5
                rec["matched"] = guessed_bit == rec["expected_bit"]

        # Recompute aggregate telemetry cleanly
        mismatches = sum(1 for r in records if not r["matched"])
        mean_fidelity = (
            sum(float(r["fidelity"]) for r in records) / num_bits if num_bits > 0 else 0.0
        )
        payload["qubit_records"] = records
        payload["mismatched_bits"] = mismatches
        payload["qber"] = round(mismatches / num_bits, 6) if num_bits > 0 else 0.0
        payload["mean_fidelity"] = round(mean_fidelity, 6)
        payload["attack_type"] = attack_type
        payload["attack_intensity"] = intensity
        payload["affected_qubit_count"] = len(affected_indices)
        payload["affected_indices"] = affected_indices

        return StageArtifact(
            stage=PipelineStage.ATTACK_SIMULATION,
            experiment_id=experiment_id,
            schema_version="1.0.0",
            metadata={
                "attack_type": attack_type,
                "intensity": intensity,
                "actor_role": "eve" if attack_type != "none" else "system",
            },
            payload=payload,
        )
