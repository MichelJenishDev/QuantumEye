"""Teleportation-based Quantum Digital Signature (QDS) protocol simulation engine.

HONESTY & SCOPE NOTE:
This is a classical CPU simulation of a teleportation-based QDS workflow inspired
by SIH26141. It demonstrates SHA-256 message digest binding, Pauli eigenstate encoding,
Bell-pair teleportation, Pauli correction (X^{m2} Z^{m1}), projective measurement, and
one-time nonce tracking. It is NOT hardware QPU execution and NOT a FIPS 204 ML-DSA
post-quantum PKI replacement.
"""

from __future__ import annotations

import hashlib
import hmac
import secrets
from typing import Any

import numpy as np

from app.core.math_models.contracts import PipelineStage, StageArtifact
from app.core.math_models.quantum_ops import (
    BASIS_STATES,
    EIGENSTATES,
    BasisLabel,
    EigenstateLabel,
    projective_measurement_probs,
    simulate_teleportation_single_qubit,
)

DEFAULT_SIGNATURE_BITS = 16
MAX_SIGNATURE_BITS = 64
BASIS_ORDER: tuple[BasisLabel, ...] = ("Z", "X", "Y")


def compute_sha256_hex(content: bytes) -> str:
    """Compute canonical SHA-256 digest of raw message/document bytes."""
    return hashlib.sha256(content).hexdigest()


def _derive_expected_bits_and_bases(
    digest_hex: str,
    signing_secret_hex: str,
    nonce: str,
    num_bits: int,
) -> tuple[list[int], list[BasisLabel], list[EigenstateLabel]]:
    """Deterministically bind message digest + secret key + nonce to Pauli eigenstates.

    Uses HMAC-SHA256 in counter mode so that changing even 1 bit of the message,
    key, or nonce produces a completely different Pauli eigenstate sequence.
    """
    key_bytes = bytes.fromhex(signing_secret_hex)
    bits: list[int] = []
    bases: list[BasisLabel] = []
    states: list[EigenstateLabel] = []

    counter = 0
    stream = bytearray()
    while len(stream) < num_bits * 2:
        mac = hmac.new(
            key_bytes,
            f"{digest_hex}:{nonce}:{counter}".encode("utf-8"),
            hashlib.sha256,
        ).digest()
        stream.extend(mac)
        counter += 1

    for i in range(num_bits):
        bit = stream[2 * i] & 1
        basis = BASIS_ORDER[stream[2 * i + 1] % 3]
        state = BASIS_STATES[basis][bit]
        bits.append(bit)
        bases.append(basis)
        states.append(state)

    return bits, bases, states


class TeleportationQdsProtocol:
    """Simulates Alice signing and teleporting a QDS digest to Bob."""

    def execute_protocol(
        self,
        experiment_id: str,
        simulation_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        """Sign a message/document digest and teleport its Pauli eigenstates."""
        raw_message = parameters.get("message", "")
        content_sha256 = parameters.get("content_sha256")
        if not content_sha256:
            if isinstance(raw_message, bytes):
                content_sha256 = compute_sha256_hex(raw_message)
            else:
                content_sha256 = compute_sha256_hex(str(raw_message).encode("utf-8"))

        num_bits = int(parameters.get("signature_bits", DEFAULT_SIGNATURE_BITS))
        if num_bits < 4 or num_bits > MAX_SIGNATURE_BITS:
            raise ValueError(f"signature_bits must be between 4 and {MAX_SIGNATURE_BITS}.")

        seed = int(parameters.get("seed", simulation_artifact.payload.get("seed", 42)))
        channel_noise = float(
            parameters.get("channel_noise", simulation_artifact.payload.get("noise_level", 0.0))
        )
        if channel_noise < 0.0 or channel_noise > 1.0:
            raise ValueError("channel_noise must be between 0.0 and 1.0.")

        nonce = str(parameters.get("nonce") or secrets.token_hex(12))
        signing_secret_hex = str(parameters.get("signing_secret_hex") or secrets.token_hex(32))
        signer_role = str(parameters.get("signer_role", "alice"))
        verifier_role = str(parameters.get("verifier_role", "bob"))

        expected_bits, bases, eigenstates = _derive_expected_bits_and_bases(
            digest_hex=str(content_sha256),
            signing_secret_hex=signing_secret_hex,
            nonce=nonce,
            num_bits=num_bits,
        )

        # Public signature commitment token (safe to return; does NOT leak signing_secret_hex)
        commitment_token = hashlib.sha256(
            f"{content_sha256}:{nonce}:{''.join(bases)}:{''.join(map(str, expected_bits))}".encode(
                "utf-8"
            )
        ).hexdigest()

        rng = np.random.default_rng(seed)
        records: list[dict[str, Any]] = []
        fidelities: list[float] = []

        for idx in range(num_bits):
            psi = EIGENSTATES[eigenstates[idx]]
            bob_rho, (m1, m2), fid = simulate_teleportation_single_qubit(
                psi,
                rng=rng,
                bell_pair_noise=channel_noise,
            )
            p0, p1 = projective_measurement_probs(bob_rho, bases[idx])
            measured_bit = 0 if rng.random() < p0 else 1
            fidelities.append(fid)
            records.append(
                {
                    "index": idx,
                    "basis": bases[idx],
                    "expected_bit": expected_bits[idx],
                    "eigenstate": eigenstates[idx],
                    "bell_m1": m1,
                    "bell_m2": m2,
                    "measured_bit": measured_bit,
                    "fidelity": round(fid, 6),
                    "p_zero": round(p0, 6),
                    "p_one": round(p1, 6),
                    "matched": measured_bit == expected_bits[idx],
                }
            )

        mean_fidelity = sum(fidelities) / len(fidelities)
        mismatches = sum(1 for r in records if not r["matched"])

        return StageArtifact(
            stage=PipelineStage.QDS_PROTOCOL,
            experiment_id=experiment_id,
            schema_version="1.0.0",
            metadata={
                "protocol": "teleportation_qds_simulation",
                "computation_mode": "classical_cpu_simulation",
                "signer_role": signer_role,
                "verifier_role": verifier_role,
            },
            payload={
                "content_sha256": str(content_sha256),
                "nonce": nonce,
                "commitment_token": commitment_token,
                "signature_bits": num_bits,
                "channel_noise": channel_noise,
                "seed": seed,
                "signer_role": signer_role,
                "verifier_role": verifier_role,
                "expected_content_sha256": str(content_sha256),
                "expected_commitment_token": commitment_token,
                "qubit_records": records,
                "mean_fidelity": round(mean_fidelity, 6),
                "mismatched_bits": mismatches,
                "qber": round(mismatches / num_bits, 6),
                "is_replayed_nonce": bool(parameters.get("is_replayed_nonce", False)),
                "identity_verified": bool(parameters.get("identity_verified", True)),
            },
        )
