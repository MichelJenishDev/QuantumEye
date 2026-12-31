"""Protocol Verification Engine checking QDS cryptographic and quantum invariants."""

from __future__ import annotations

from typing import Any

from app.core.math_models.contracts import PipelineStage, StageArtifact

DEFAULT_FIDELITY_THRESHOLD = 0.90
DEFAULT_QBER_PASS_LIMIT = 0.11


class QdsProtocolVerifier:
    """Evaluates formal integrity, identity, freshness, and fidelity invariants."""

    def verify(
        self,
        experiment_id: str,
        subject_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        payload = subject_artifact.payload
        fidelity_threshold = float(parameters.get("fidelity_threshold", DEFAULT_FIDELITY_THRESHOLD))
        qber_limit = float(parameters.get("qber_alert_threshold", DEFAULT_QBER_PASS_LIMIT))

        content_sha = str(payload.get("content_sha256", ""))
        expected_sha = str(payload.get("expected_content_sha256", content_sha))
        commitment = str(payload.get("commitment_token", ""))
        expected_commitment = str(payload.get("expected_commitment_token", commitment))
        is_replayed = bool(payload.get("is_replayed_nonce", False))
        identity_ok = bool(payload.get("identity_verified", True))
        mean_fidelity = float(payload.get("mean_fidelity", 0.0))
        qber = float(payload.get("qber", 1.0))

        checks = [
            {
                "name": "document_digest_integrity",
                "passed": bool(content_sha) and content_sha == expected_sha,
                "observed": content_sha[:16] + ("..." if len(content_sha) > 16 else ""),
                "expected": expected_sha[:16] + ("..." if len(expected_sha) > 16 else ""),
                "detail": "SHA-256 digest must match the originally signed document.",
            },
            {
                "name": "signature_commitment_match",
                "passed": bool(commitment) and commitment == expected_commitment,
                "observed": commitment[:16] + ("..." if len(commitment) > 16 else ""),
                "expected": expected_commitment[:16] + ("..." if len(expected_commitment) > 16 else ""),
                "detail": "Public QDS commitment token must match the transmitted transcript.",
            },
            {
                "name": "nonce_freshness",
                "passed": not is_replayed,
                "observed": "replayed" if is_replayed else "fresh",
                "expected": "fresh",
                "detail": "One-time signature nonces cannot be reused (prevents replay attacks).",
            },
            {
                "name": "sender_identity",
                "passed": identity_ok,
                "observed": "verified" if identity_ok else "unverified_origin",
                "expected": "verified",
                "detail": "Signer identity must match the authorized key owner.",
            },
            {
                "name": "state_fidelity_bound",
                "passed": mean_fidelity >= fidelity_threshold,
                "observed": round(mean_fidelity, 4),
                "expected": f">= {fidelity_threshold:.2f}",
                "detail": "Mean teleported state fidelity must stay within acceptable decoherence bounds.",
            },
            {
                "name": "qber_security_bound",
                "passed": qber < qber_limit,
                "observed": round(qber, 4),
                "expected": f"< {qber_limit:.2f}",
                "detail": "Empirical Quantum Bit Error Rate must remain below the abort threshold.",
            },
        ]

        failed_checks = [c["name"] for c in checks if not c["passed"]]
        signature_valid = len(failed_checks) == 0

        return StageArtifact(
            stage=PipelineStage.PROTOCOL_VERIFICATION,
            experiment_id=experiment_id,
            schema_version="1.0.0",
            metadata={"verifier": "qds_invariant_verifier", "signature_valid": signature_valid},
            payload={
                **payload,
                "signature_valid": signature_valid,
                "verification_checks": checks,
                "failed_checks": failed_checks,
                "passed_check_count": len(checks) - len(failed_checks),
                "total_check_count": len(checks),
            },
        )
