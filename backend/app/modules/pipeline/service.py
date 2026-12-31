"""End-to-end 6-stage pipeline orchestrator persisting runs and audit logs."""

from __future__ import annotations

import json
import secrets
import time
from typing import Any

from sqlalchemy.orm import Session

from app.core.exceptions import EntityNotFoundError
from app.database.models.experiment import Experiment, PipelineRun
from app.database.models.security import SignedDocument
from app.modules.attack_simulation import AttackSimulationService
from app.modules.audit import AuditLogService
from app.modules.protocol_verification import ProtocolVerificationService
from app.modules.qds_protocol import QdsProtocolService
from app.modules.qds_protocol.engine import compute_sha256_hex
from app.modules.quantum_simulation import QuantumSimulationService
from app.modules.statistical_detection import StatisticalDetectionService
from app.modules.threat_classification import ThreatClassificationService


class PipelineOrchestrator:
    """Connects all 6 scientific engines with SQLite persistence & audit hashing."""

    def __init__(self, db: Session) -> None:
        self._db = db
        self._sim = QuantumSimulationService()
        self._qds = QdsProtocolService()
        self._attack = AttackSimulationService()
        self._verifier = ProtocolVerificationService()
        self._detector = StatisticalDetectionService()
        self._classifier = ThreatClassificationService()
        self._audit = AuditLogService(db)

    def run_quantum_simulation(
        self,
        *,
        actor_role: str,
        configuration: dict[str, Any],
        experiment_name: str | None = None,
    ) -> dict[str, Any]:
        t0 = time.perf_counter()
        exp = Experiment(
            name=experiment_name or f"Quantum Sim ({configuration.get('circuit_type', 'teleportation')})",
            description="Automated experiment created from Quantum Simulation run.",
            status="completed",
            protocol_spec_ref="teleportation-qds-v1",
            config_json=json.dumps(configuration),
            tags_json=json.dumps(["quantum_simulation", str(configuration.get("circuit_type", "teleportation"))]),
        )
        self._db.add(exp)
        self._db.commit()
        self._db.refresh(exp)

        artifact = self._sim.run_simulation(exp.id, configuration)
        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
        summary = {
            **artifact.payload,
            "validation": artifact.metadata.get("validation", {}),
            "pipeline_elapsed_ms": elapsed_ms,
        }
        run = PipelineRun(
            experiment_id=exp.id,
            stage="quantum_simulation",
            status="completed",
            summary_json=json.dumps(summary),
        )
        self._db.add(run)
        self._db.commit()

        self._audit.record(
            event_type="quantum_simulation_run",
            actor_role=actor_role,
            experiment_id=exp.id,
            severity="info",
            summary=f"Quantum simulation ({configuration.get('circuit_type', 'teleportation')}) validated by Qiskit.",
            payload={
                "state_fidelity": artifact.payload["state_fidelity"],
                "qiskit_validated": artifact.metadata.get("validation", {}).get("validated", False),
                "execution_time_ms": elapsed_ms,
            },
        )
        return {"experiment_id": exp.id, "result": summary}

    def sign_document(
        self,
        *,
        title: str,
        content_bytes: bytes,
        source_type: str,
        actor_role: str,
        signature_bits: int = 16,
        channel_noise: float = 0.0,
        seed: int = 42,
    ) -> dict[str, Any]:
        """Hash document via SHA-256, run QDS teleportation signing, and store record securely."""
        content_sha256 = compute_sha256_hex(content_bytes)
        nonce = secrets.token_hex(12)
        secret_hex = secrets.token_hex(32)

        exp = Experiment(
            name=f"QDS Sign: {title[:100]}",
            description=f"Signed via teleportation-based QDS simulation ({source_type}).",
            status="completed",
            protocol_spec_ref="teleportation-qds-v1",
            config_json=json.dumps(
                {
                    "signature_bits": signature_bits,
                    "channel_noise": channel_noise,
                    "seed": seed,
                    "source_type": source_type,
                }
            ),
            tags_json=json.dumps(["qds_sign", source_type]),
        )
        self._db.add(exp)
        self._db.commit()
        self._db.refresh(exp)

        sim_artifact = self._sim.run_simulation(
            exp.id,
            {
                "circuit_type": "teleportation",
                "qubits": 3,
                "shots": 128,
                "noise_level": channel_noise,
                "seed": seed,
            },
        )
        qds_artifact = self._qds.execute(
            exp.id,
            sim_artifact,
            {
                "content_sha256": content_sha256,
                "signature_bits": signature_bits,
                "channel_noise": channel_noise,
                "nonce": nonce,
                "signing_secret_hex": secret_hex,
                "signer_role": actor_role,
                "seed": seed,
            },
        )

        # Store secret internally in SQLite only — NEVER returned to client
        doc = SignedDocument(
            title=title[:200],
            source_type=source_type,
            content_sha256=content_sha256,
            nonce=nonce,
            commitment_token=str(qds_artifact.payload["commitment_token"]),
            signing_secret_hex=secret_hex,
            signature_bits=signature_bits,
            signer_role=actor_role,
            last_status="signed",
            transcript_json=json.dumps(qds_artifact.payload),
        )
        self._db.add(doc)
        self._db.add(
            PipelineRun(
                experiment_id=exp.id,
                stage="qds_protocol",
                status="completed",
                summary_json=json.dumps(
                    {
                        "document_id": doc.id,
                        "content_sha256": content_sha256,
                        "qber": qds_artifact.payload["qber"],
                        "mean_fidelity": qds_artifact.payload["mean_fidelity"],
                        "signature_bits": signature_bits,
                    }
                ),
            )
        )
        self._db.commit()
        self._db.refresh(doc)

        self._audit.record(
            event_type="qds_document_signed",
            actor_role=actor_role,
            experiment_id=exp.id,
            severity="info",
            summary=f"Signed document '{doc.title}' ({signature_bits} QDS qubits).",
            payload={
                "document_id": doc.id,
                "sha256_prefix": content_sha256[:16],
                "qber": qds_artifact.payload["qber"],
                "mean_fidelity": qds_artifact.payload["mean_fidelity"],
            },
        )

        return {
            "document_id": doc.id,
            "experiment_id": exp.id,
            "title": doc.title,
            "source_type": doc.source_type,
            "content_sha256": doc.content_sha256,
            "nonce": doc.nonce,
            "commitment_token": doc.commitment_token,
            "signature_bits": doc.signature_bits,
            "signer_role": doc.signer_role,
            "mean_fidelity": qds_artifact.payload["mean_fidelity"],
            "qber": qds_artifact.payload["qber"],
            "qubit_records": qds_artifact.payload["qubit_records"],
            "created_at": doc.created_at.isoformat(),
        }

    def verify_document(
        self,
        *,
        document_id: str,
        content_bytes: bytes,
        actor_role: str,
        attack_type: str = "none",
        intensity: float = 0.0,
        simulate_replay: bool = False,
        seed: int = 42,
    ) -> dict[str, Any]:
        """Verify a presented document against a stored QDS signature record."""
        t0 = time.perf_counter()
        doc = self._db.get(SignedDocument, document_id)
        if doc is None:
            raise EntityNotFoundError(
                f"Signed document '{document_id}' was not found.",
                module="qds_protocol",
            )

        presented_sha256 = compute_sha256_hex(content_bytes)
        transcript = json.loads(doc.transcript_json) if doc.transcript_json else {}
        transcript["content_sha256"] = presented_sha256
        transcript["expected_content_sha256"] = doc.content_sha256
        transcript["expected_commitment_token"] = doc.commitment_token

        # Enforce real one-time nonce consumption when an identical document digest is
        # re-submitted after a prior verification, or when replay simulation is requested.
        auto_replay = (
            doc.verification_count > 0
            and presented_sha256 == doc.content_sha256
        )
        if simulate_replay or auto_replay:
            transcript["is_replayed_nonce"] = True

        from app.core.math_models.contracts import PipelineStage, StageArtifact

        qds_artifact = StageArtifact(
            stage=PipelineStage.QDS_PROTOCOL,
            experiment_id=doc.id,
            payload=transcript,
        )
        effective_attack = (
            "replay_attack"
            if (simulate_replay or auto_replay) and attack_type == "none"
            else attack_type
        )
        atk_artifact = self._attack.simulate_attack(
            doc.id,
            qds_artifact,
            {"attack_type": effective_attack, "intensity": intensity, "seed": seed},
        )
        ver_artifact = self._verifier.verify_protocol(doc.id, atk_artifact, {})
        det_artifact = self._detector.run_detection(doc.id, ver_artifact, {})
        cls_artifact = self._classifier.classify_threats(doc.id, det_artifact, {})
        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)

        doc.verification_count = int(doc.verification_count) + 1
        doc.last_status = "valid" if ver_artifact.payload["signature_valid"] else "flagged"
        self._db.commit()

        result = {
            **cls_artifact.payload,
            "document_id": doc.id,
            "title": doc.title,
            "execution_time_ms": elapsed_ms,
        }

        exp = Experiment(
            name=f"Verify: {doc.title[:90]} ({effective_attack})",
            description="QDS verification & non-ML statistical threat analysis run.",
            status="completed",
            protocol_spec_ref="teleportation-qds-v1",
            config_json=json.dumps({"document_id": doc.id, "attack_type": effective_attack, "intensity": intensity}),
            tags_json=json.dumps(["verification", cls_artifact.payload["threat_category"]]),
        )
        self._db.add(exp)
        self._db.commit()
        self._db.refresh(exp)

        self._db.add(
            PipelineRun(
                experiment_id=exp.id,
                stage="threat_classification",
                status="completed",
                summary_json=json.dumps(
                    {
                        "document_id": doc.id,
                        "attack_type": effective_attack,
                        "signature_valid": result["signature_valid"],
                        "threat_detected": result["threat_detected"],
                        "threat_category": result["threat_category"],
                        "threat_label": result["threat_label"],
                        "severity": result["severity"],
                        "traffic_class": result["traffic_class"],
                        "qber": result["qber"],
                        "mean_fidelity": result["mean_fidelity"],
                        "anomaly_score": result["anomaly_score"],
                        "security_score": result["security_score"],
                        "binomial_p_value": result["binomial_p_value"],
                        "execution_time_ms": elapsed_ms,
                    }
                ),
            )
        )
        self._db.commit()

        self._audit.record(
            event_type="qds_verification_completed",
            actor_role=actor_role,
            experiment_id=exp.id,
            severity="warning" if result["threat_detected"] else "info",
            summary=f"Verification of '{doc.title}': {result['threat_label']} (QBER={result['qber']:.2%}).",
            payload={
                "document_id": doc.id,
                "attack_type": effective_attack,
                "signature_valid": result["signature_valid"],
                "threat_category": result["threat_category"],
                "severity": result["severity"],
                "qber": result["qber"],
                "execution_time_ms": elapsed_ms,
            },
        )
        return {"experiment_id": exp.id, "result": result}

    def run_full_pipeline(
        self,
        *,
        name: str,
        message: str,
        actor_role: str,
        signature_bits: int = 24,
        channel_noise: float = 0.0,
        attack_type: str = "none",
        intensity: float = 0.6,
        qber_warning_threshold: float = 0.05,
        qber_alert_threshold: float = 0.11,
        significance_alpha: float = 0.05,
        seed: int = 42,
    ) -> dict[str, Any]:
        """Run all 6 engines end-to-end and persist full run telemetry."""
        t0 = time.perf_counter()
        exp = Experiment(
            name=name,
            description=f"Full 6-stage QDS threat detection pipeline ({attack_type}).",
            status="completed",
            protocol_spec_ref="teleportation-qds-v1",
            config_json=json.dumps(
                {
                    "signature_bits": signature_bits,
                    "channel_noise": channel_noise,
                    "attack_type": attack_type,
                    "intensity": intensity,
                    "seed": seed,
                }
            ),
            tags_json=json.dumps(["pipeline", attack_type]),
        )
        self._db.add(exp)
        self._db.commit()
        self._db.refresh(exp)

        sim = self._sim.run_simulation(
            exp.id,
            {"circuit_type": "teleportation", "qubits": 3, "shots": 128, "noise_level": channel_noise, "seed": seed},
        )
        qds = self._qds.execute(
            exp.id,
            sim,
            {"message": message, "signature_bits": signature_bits, "channel_noise": channel_noise, "signer_role": actor_role, "seed": seed},
        )
        atk = self._attack.simulate_attack(
            exp.id,
            qds,
            {"attack_type": attack_type, "intensity": intensity, "seed": seed},
        )
        ver = self._verifier.verify_protocol(
            exp.id,
            atk,
            {"qber_alert_threshold": qber_alert_threshold},
        )
        det = self._detector.run_detection(
            exp.id,
            ver,
            {
                "qber_warning_threshold": qber_warning_threshold,
                "qber_alert_threshold": qber_alert_threshold,
                "significance_alpha": significance_alpha,
            },
        )
        cls = self._classifier.classify_threats(exp.id, det, {})
        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)

        final_summary = {
            **cls.payload,
            "qiskit_validation": sim.metadata.get("validation", {}),
            "execution_time_ms": elapsed_ms,
        }
        self._db.add(
            PipelineRun(
                experiment_id=exp.id,
                stage="threat_classification",
                status="completed",
                summary_json=json.dumps(
                    {
                        "attack_type": attack_type,
                        "signature_valid": final_summary["signature_valid"],
                        "threat_detected": final_summary["threat_detected"],
                        "threat_category": final_summary["threat_category"],
                        "threat_label": final_summary["threat_label"],
                        "severity": final_summary["severity"],
                        "traffic_class": final_summary["traffic_class"],
                        "qber": final_summary["qber"],
                        "mean_fidelity": final_summary["mean_fidelity"],
                        "anomaly_score": final_summary["anomaly_score"],
                        "security_score": final_summary["security_score"],
                        "binomial_p_value": final_summary["binomial_p_value"],
                        "execution_time_ms": elapsed_ms,
                        "signature_bits": signature_bits,
                    }
                ),
            )
        )
        self._db.commit()

        self._audit.record(
            event_type="full_pipeline_run",
            actor_role=actor_role,
            experiment_id=exp.id,
            severity="warning" if final_summary["threat_detected"] else "info",
            summary=f"{name}: {final_summary['threat_label']} (QBER={final_summary['qber']:.2%}, Fidelity={final_summary['mean_fidelity']:.2%}).",
            payload={
                "attack_type": attack_type,
                "threat_category": final_summary["threat_category"],
                "severity": final_summary["severity"],
                "qber": final_summary["qber"],
                "mean_fidelity": final_summary["mean_fidelity"],
                "execution_time_ms": elapsed_ms,
            },
        )
        return {"experiment_id": exp.id, "result": final_summary}
