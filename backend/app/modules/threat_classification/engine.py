"""Deterministic rule-based Threat Classification Engine (non-ML)."""

from __future__ import annotations

from typing import Any

from app.core.math_models.contracts import PipelineStage, StageArtifact


class RuleBasedThreatClassifier:
    """Maps verification failures and statistical signals to an explicit threat taxonomy."""

    def classify(
        self,
        experiment_id: str,
        detection_artifact: StageArtifact,
        parameters: dict[str, Any],
    ) -> StageArtifact:
        _ = parameters
        payload = detection_artifact.payload
        failed: set[str] = set(payload.get("failed_checks", []))
        anomalous = bool(payload.get("statistically_anomalous", False))
        qber = float(payload.get("qber", 0.0))
        qber_warning = float(payload.get("qber_warning_threshold", 0.05))
        qber_alert = float(payload.get("qber_alert_threshold", 0.11))
        mean_fidelity = float(payload.get("mean_fidelity", 1.0))
        p_value = float(payload.get("binomial_p_value", 1.0))
        alpha = float(payload.get("significance_alpha", 0.05))

        rationale: list[str] = []

        if "nonce_freshness" in failed:
            category = "replay_attack"
            label = "Replay Attack"
            severity = "high"
            traffic_class = "confirmed_threat"
            recommendation = "Reject transcript immediately and rotate one-time signing nonce."
            rationale.append("Signature nonce was previously consumed.")
        elif "sender_identity" in failed:
            category = "impersonation_attack"
            label = "Sender Impersonation"
            severity = "critical"
            traffic_class = "confirmed_threat"
            recommendation = "Block origin and re-authenticate signer channel before re-running QDS."
            rationale.append("Origin identity verification failed.")
        elif "document_digest_integrity" in failed:
            category = "message_tampering"
            label = "Document Tampering"
            severity = "critical"
            traffic_class = "confirmed_threat"
            recommendation = "Quarantine altered document and request re-signing from authorized signer."
            rationale.append("Received SHA-256 digest does not match signed document digest.")
        elif "signature_commitment_match" in failed:
            category = "signature_forgery"
            label = "Signature Forgery"
            severity = "critical"
            traffic_class = "confirmed_threat"
            recommendation = "Abort verification and log tampered classical correction bits for audit."
            rationale.append("Public QDS commitment token mismatch detected.")
        elif anomalous and (qber >= qber_alert or mean_fidelity < 0.75):
            category = "channel_interception_or_noise"
            label = "Quantum Channel Anomaly (Interception / Heavy Noise)"
            severity = "high"
            traffic_class = "confirmed_threat"
            recommendation = (
                "Halt key/signature acceptance; inspect physical channel for intercept-resend "
                "eavesdropping or severe depolarizing decoherence."
            )
            rationale.append(
                f"QBER ({qber:.2%}) exceeded abort threshold ({qber_alert:.2%}) with binomial p={p_value:.4g}."
            )
        elif anomalous or (qber >= qber_warning and p_value < alpha):
            category = "suspicious_channel_deviation"
            label = "Suspicious Statistical Deviation"
            severity = "medium"
            traffic_class = "suspicious"
            recommendation = "Increase sample shots and repeat verification before trusting signature."
            rationale.append(
                f"Elevated QBER ({qber:.2%}) or fidelity drop ({mean_fidelity:.2%}) flagged as suspicious."
            )
        else:
            category = "authentic"
            label = "Authentic / Normal"
            severity = "none"
            traffic_class = "normal"
            recommendation = "Signature passed all integrity, freshness, and statistical thresholds."
            rationale.append(
                f"All verification invariants passed (QBER={qber:.2%}, fidelity={mean_fidelity:.2%})."
            )

        return StageArtifact(
            stage=PipelineStage.THREAT_CLASSIFICATION,
            experiment_id=experiment_id,
            schema_version="1.0.0",
            metadata={"classifier": "rule_based_non_ml", "uses_ml": False},
            payload={
                **payload,
                "threat_detected": traffic_class != "normal",
                "threat_category": category,
                "threat_label": label,
                "severity": severity,
                "traffic_class": traffic_class,
                "recommendation": recommendation,
                "classification_rationale": rationale,
            },
        )
