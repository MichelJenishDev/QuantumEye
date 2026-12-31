"""Attack Simulation Engine REST endpoints."""

import json
import time
from typing import Any

from fastapi import APIRouter

from app.api.deps import ActorRole, DBSession, to_module_status_response
from app.core.exceptions import DomainValidationError
from app.database.models.experiment import Experiment, PipelineRun
from app.modules.attack_simulation import AttackSimulationService
from app.modules.attack_simulation.engine import SUPPORTED_ATTACKS
from app.modules.audit import AuditLogService
from app.modules.pipeline import PipelineOrchestrator
from app.modules.protocol_verification import ProtocolVerificationService
from app.modules.qds_protocol import QdsProtocolService
from app.modules.quantum_simulation import QuantumSimulationService
from app.modules.statistical_detection import StatisticalDetectionService
from app.modules.threat_classification import ThreatClassificationService
from app.schemas.common import ModuleStatusResponse
from app.schemas.security import BatchAttackRequest, FullPipelineRequest

router = APIRouter(prefix="/attack-simulation", tags=["Attack Simulation"])
_service = AttackSimulationService()


@router.get(
    "/status",
    response_model=ModuleStatusResponse,
    summary="Get Attack Simulation Engine status",
)
def get_attack_simulation_status() -> ModuleStatusResponse:
    """Return engine metadata and operational readiness."""
    return to_module_status_response(
        _service.get_descriptor(),
        note=f"Supported scenarios: {', '.join(SUPPORTED_ATTACKS)}.",
    )


@router.get("/scenarios", summary="List supported adversarial attack scenarios")
def list_attack_scenarios() -> dict[str, list[str]]:
    return {"scenarios": list(SUPPORTED_ATTACKS)}


@router.post(
    "/simulate",
    summary="Execute an adversarial attack through the full QDS detection pipeline",
)
def simulate_attack(
    payload: FullPipelineRequest,
    db: DBSession,
    actor_role: ActorRole,
) -> dict[str, Any]:
    """Run controlled attack scenario and return verification + statistical threat findings."""
    try:
        return PipelineOrchestrator(db).run_full_pipeline(
            name=payload.name,
            message=payload.message,
            actor_role=actor_role,
            signature_bits=payload.signature_bits,
            channel_noise=payload.channel_noise,
            attack_type=payload.attack_type,
            intensity=payload.intensity,
            qber_warning_threshold=payload.qber_warning_threshold,
            qber_alert_threshold=payload.qber_alert_threshold,
            significance_alpha=payload.significance_alpha,
            seed=payload.seed,
        )
    except ValueError as exc:
        raise DomainValidationError(str(exc), module="attack_simulation") from exc


@router.post(
    "/batch",
    summary="Run multi-trial batch attack stress testing (inspired by Q-Shield)",
)
def run_batch_attack_simulation(
    payload: BatchAttackRequest,
    db: DBSession,
    actor_role: ActorRole,
) -> dict[str, Any]:
    """Execute N reproducible trials, compute empirical detection/FAR metrics, and log one audit entry."""
    t0 = time.perf_counter()
    sim = QuantumSimulationService()
    qds = QdsProtocolService()
    atk = AttackSimulationService()
    ver = ProtocolVerificationService()
    det = StatisticalDetectionService()
    cls = ThreatClassificationService()

    trial_rows: list[dict[str, Any]] = []
    detected_count = 0
    false_accept_count = 0
    qbers: list[float] = []
    fidelities: list[float] = []
    is_attack_scenario = payload.attack_type != "none"

    for i in range(payload.trials):
        trial_seed = payload.seed + i
        trial_t0 = time.perf_counter()
        exp_key = f"batch-{payload.attack_type}-{trial_seed}"
        sim_art = sim.run_simulation(
            exp_key,
            {
                "circuit_type": "teleportation",
                "qubits": 3,
                "shots": 128,
                "noise_level": payload.channel_noise,
                "seed": trial_seed,
            },
        )
        qds_art = qds.execute(
            exp_key,
            sim_art,
            {
                "message": payload.message,
                "signature_bits": payload.signature_bits,
                "channel_noise": payload.channel_noise,
                "seed": trial_seed,
            },
        )
        atk_art = atk.simulate_attack(
            exp_key,
            qds_art,
            {
                "attack_type": payload.attack_type,
                "intensity": payload.intensity,
                "seed": trial_seed,
            },
        )
        ver_art = ver.verify_protocol(
            exp_key,
            atk_art,
            {"qber_alert_threshold": payload.qber_alert_threshold},
        )
        det_art = det.run_detection(
            exp_key,
            ver_art,
            {
                "qber_alert_threshold": payload.qber_alert_threshold,
                "significance_alpha": payload.significance_alpha,
            },
        )
        cls_art = cls.classify_threats(exp_key, det_art, {})
        elapsed_ms = round((time.perf_counter() - trial_t0) * 1000.0, 2)
        p = cls_art.payload

        threat_detected = bool(p.get("threat_detected", False))
        if threat_detected:
            detected_count += 1
        elif is_attack_scenario:
            false_accept_count += 1

        qber = float(p.get("qber", 0.0))
        fid = float(p.get("mean_fidelity", 0.0))
        qbers.append(qber)
        fidelities.append(fid)

        trial_rows.append(
            {
                "trial": i + 1,
                "seed": trial_seed,
                "qber": round(qber, 6),
                "mean_fidelity": round(fid, 6),
                "binomial_p_value": round(float(p.get("binomial_p_value", 1.0)), 8),
                "anomaly_score": float(p.get("anomaly_score", 0.0)),
                "security_score": float(p.get("security_score", 100.0)),
                "threat_detected": threat_detected,
                "threat_category": str(p.get("threat_category", "authentic")),
                "severity": str(p.get("severity", "none")),
                "verdict": "UNDER_ATTACK" if threat_detected else "SAFE",
                "execution_time_ms": elapsed_ms,
            }
        )

    total_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    mean_qber = sum(qbers) / len(qbers)
    mean_fid = sum(fidelities) / len(fidelities)
    detection_rate = round((detected_count / payload.trials) * 100.0, 1)
    false_acceptance_rate = (
        round((false_accept_count / payload.trials) * 100.0, 1) if is_attack_scenario else 0.0
    )
    confidence_level = round((1.0 - payload.significance_alpha) * 100.0, 1)

    summary = {
        "attack_type": payload.attack_type,
        "intensity": payload.intensity,
        "signature_bits": payload.signature_bits,
        "channel_noise": payload.channel_noise,
        "trials": payload.trials,
        "detected_count": detected_count,
        "false_acceptance_count": false_accept_count,
        "detection_rate_pct": detection_rate,
        "false_acceptance_rate_pct": false_acceptance_rate,
        "mean_qber": round(mean_qber, 6),
        "mean_fidelity": round(mean_fid, 6),
        "confidence_level_pct": confidence_level,
        "significance_alpha": payload.significance_alpha,
        "qber_alert_threshold": payload.qber_alert_threshold,
        "total_execution_time_ms": total_ms,
        "avg_trial_ms": round(total_ms / payload.trials, 2),
        "uses_ml": False,
        "verdict": (
            "UNDER_ATTACK"
            if (is_attack_scenario and detected_count > 0) or detection_rate >= 50.0
            else "SAFE"
        ),
    }

    exp = Experiment(
        name=f"{payload.name} ({payload.attack_type} × {payload.trials})",
        description=f"Multi-trial batch stress test ({payload.trials} trials, {payload.signature_bits} qubits).",
        status="completed",
        protocol_spec_ref="teleportation-qds-v1",
        config_json=json.dumps(payload.model_dump()),
        tags_json=json.dumps(["batch_stress_test", payload.attack_type]),
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)

    db.add(
        PipelineRun(
            experiment_id=exp.id,
            stage="threat_classification",
            status="completed",
            summary_json=json.dumps(
                {
                    "attack_type": payload.attack_type,
                    "threat_detected": summary["verdict"] == "UNDER_ATTACK",
                    "threat_category": payload.attack_type if is_attack_scenario else "authentic",
                    "severity": "high" if summary["verdict"] == "UNDER_ATTACK" else "none",
                    "traffic_class": "confirmed_threat" if summary["verdict"] == "UNDER_ATTACK" else "normal",
                    "qber": summary["mean_qber"],
                    "mean_fidelity": summary["mean_fidelity"],
                    "security_score": round(max(0.0, 100.0 - mean_qber * 100.0), 1),
                    "execution_time_ms": total_ms,
                }
            ),
        )
    )
    db.commit()

    AuditLogService(db).record(
        event_type="batch_attack_simulation",
        actor_role=actor_role,
        experiment_id=exp.id,
        severity="warning" if summary["verdict"] == "UNDER_ATTACK" else "info",
        summary=(
            f"Batch test ({payload.attack_type} × {payload.trials}): "
            f"{detection_rate}% detection, {false_acceptance_rate}% FAR."
        ),
        payload=summary,
    )

    return {
        "experiment_id": exp.id,
        "summary": summary,
        "trials": trial_rows,
    }
