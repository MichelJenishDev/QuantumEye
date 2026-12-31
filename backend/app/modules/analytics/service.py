"""Aggregates REAL live SQLite telemetry and module readiness for the dashboard.

Never fabricates synthetic threat counts, detection rates, or simulation outputs.
"""

from __future__ import annotations

import json
from collections import defaultdict
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.math_models.contracts import ModuleDescriptor, ModuleReadiness, PipelineStage
from app.database.models.experiment import Experiment, PipelineRun
from app.database.models.security import AuditLog, SignedDocument
from app.modules.attack_simulation import MODULE_DESCRIPTOR as ATTACK_BASE
from app.modules.attack_simulation.service import OPERATIONAL_DESCRIPTOR as ATTACK_DESCRIPTOR
from app.modules.experiments.repository import ExperimentRepository
from app.modules.protocol_verification.service import (
    OPERATIONAL_DESCRIPTOR as VERIFICATION_DESCRIPTOR,
)
from app.modules.qds_protocol.service import OPERATIONAL_DESCRIPTOR as QDS_DESCRIPTOR
from app.modules.quantum_simulation.service import (
    OPERATIONAL_DESCRIPTOR as QUANTUM_DESCRIPTOR,
)
from app.modules.statistical_detection.service import (
    OPERATIONAL_DESCRIPTOR as DETECTION_DESCRIPTOR,
)
from app.modules.threat_classification.service import (
    OPERATIONAL_DESCRIPTOR as CLASSIFICATION_DESCRIPTOR,
)

_ = ATTACK_BASE

ANALYTICS_DESCRIPTOR = ModuleDescriptor(
    stage=PipelineStage.ANALYTICS,
    name="Security Analytics Module",
    description=(
        "Aggregates verified SQLite experiment runs, QDS verification records, "
        "and hash-chained audit logs for visualization and export."
    ),
    readiness=ModuleReadiness.OPERATIONAL,
    owner_boundary="app.modules.analytics",
    planned_dependencies=("pandas", "matplotlib", "app.modules.experiments"),
)

PIPELINE_DESCRIPTORS: tuple[ModuleDescriptor, ...] = (
    QUANTUM_DESCRIPTOR,
    QDS_DESCRIPTOR,
    ATTACK_DESCRIPTOR,
    VERIFICATION_DESCRIPTOR,
    DETECTION_DESCRIPTOR,
    CLASSIFICATION_DESCRIPTOR,
    ANALYTICS_DESCRIPTOR,
)


class AnalyticsService:
    """Provides live overview telemetry backed strictly by SQLite records."""

    def __init__(self, db: Session) -> None:
        self._db = db
        self._experiment_repo = ExperimentRepository(db)

    def get_overview(self) -> dict[str, Any]:
        """Return live experiment/run counts, KPIs, trends, and pipeline readiness."""
        _, total_experiments = self._experiment_repo.list_experiments(offset=0, limit=1)
        total_pipeline_runs = self._experiment_repo.count_pipeline_runs()
        total_signed_docs = int(self._db.scalar(select(func.count(SignedDocument.id))) or 0)

        cls_runs = list(
            self._db.scalars(
                select(PipelineRun)
                .where(PipelineRun.stage == "threat_classification")
                .order_by(PipelineRun.created_at.asc())
            ).all()
        )
        sim_runs = list(
            self._db.scalars(
                select(PipelineRun)
                .where(PipelineRun.stage == "quantum_simulation")
                .order_by(PipelineRun.created_at.desc())
                .limit(1)
            ).all()
        )

        threats_detected = 0
        correct_decisions = 0
        normal_count = 0
        suspicious_count = 0
        confirmed_count = 0
        response_times: list[float] = []
        security_scores: list[float] = []
        day_buckets: dict[str, dict[str, int]] = defaultdict(
            lambda: {"total": 0, "high": 0, "medium": 0, "low": 0}
        )
        score_series: list[dict[str, Any]] = []

        for idx, run in enumerate(cls_runs):
            try:
                summary = json.loads(run.summary_json or "{}")
            except json.JSONDecodeError:
                continue

            is_threat = bool(summary.get("threat_detected", False))
            attack_type = str(summary.get("attack_type", "none"))
            traffic = str(summary.get("traffic_class", "normal"))
            severity = str(summary.get("severity", "none"))
            elapsed = float(summary.get("execution_time_ms", 0.0))
            sec_score = float(summary.get("security_score", 100.0 if not is_threat else 0.0))

            if is_threat:
                threats_detected += 1
            expected_threat = attack_type != "none"
            if is_threat == expected_threat:
                correct_decisions += 1

            if traffic == "confirmed_threat":
                confirmed_count += 1
            elif traffic == "suspicious":
                suspicious_count += 1
            else:
                normal_count += 1

            if elapsed > 0:
                response_times.append(elapsed)
            security_scores.append(sec_score)

            label = run.created_at.strftime("%b %d") if run.created_at else f"R{idx + 1}"
            if is_threat:
                day_buckets[label]["total"] += 1
                if severity in ("critical", "high"):
                    day_buckets[label]["high"] += 1
                elif severity == "medium":
                    day_buckets[label]["medium"] += 1
                else:
                    day_buckets[label]["low"] += 1

            score_series.append(
                {
                    "label": f"#{idx + 1}",
                    "score": round(sec_score, 1),
                    "qber": round(float(summary.get("qber", 0.0)) * 100.0, 2),
                }
            )

        total_cls = len(cls_runs)
        detection_accuracy = (
            round((correct_decisions / total_cls) * 100.0, 1) if total_cls > 0 else 0.0
        )
        avg_response_ms = (
            round(sum(response_times) / len(response_times), 1) if response_times else 0.0
        )
        avg_security_score = (
            round(sum(security_scores) / len(security_scores), 1) if security_scores else 0.0
        )

        traffic_breakdown = (
            [
                {
                    "label": "Normal Traffic",
                    "value": round((normal_count / total_cls) * 100.0, 1),
                    "color": "#22c55e",
                },
                {
                    "label": "Suspicious Activity",
                    "value": round((suspicious_count / total_cls) * 100.0, 1),
                    "color": "#2563eb",
                },
                {
                    "label": "Confirmed Threats",
                    "value": round((confirmed_count / total_cls) * 100.0, 1),
                    "color": "#f43f5e",
                },
            ]
            if total_cls > 0
            else [
                {"label": "Normal Traffic", "value": 0.0, "color": "#22c55e"},
                {"label": "Suspicious Activity", "value": 0.0, "color": "#2563eb"},
                {"label": "Confirmed Threats", "value": 0.0, "color": "#f43f5e"},
            ]
        )

        threat_trends = [
            {"day": day, **vals} for day, vals in day_buckets.items()
        ]

        # Recent activity strictly from real AuditLog entries
        recent_audits = list(
            self._db.scalars(
                select(AuditLog).order_by(AuditLog.sequence.desc()).limit(6)
            ).all()
        )
        recent_activity = [
            {
                "id": entry.id,
                "time": entry.created_at.strftime("%I:%M %p"),
                "title": entry.event_type.replace("_", " ").title(),
                "subtitle": entry.summary,
                "severity": entry.severity,
            }
            for entry in recent_audits
        ]

        latest_simulation: dict[str, Any] | None = None
        if sim_runs:
            try:
                latest_simulation = json.loads(sim_runs[0].summary_json or "{}")
            except json.JSONDecodeError:
                latest_simulation = None

        return {
            "total_experiments": total_experiments,
            "total_pipeline_runs": total_pipeline_runs,
            "total_signed_documents": total_signed_docs,
            "threats_detected": threats_detected,
            "detection_accuracy": detection_accuracy,
            "avg_response_ms": avg_response_ms,
            "security_score": avg_security_score,
            "traffic_breakdown": traffic_breakdown,
            "security_score_series": score_series[-14:],
            "threat_trends": threat_trends,
            "recent_activity": recent_activity,
            "latest_simulation": latest_simulation,
            "implemented_engines": sum(
                1 for item in PIPELINE_DESCRIPTORS if item.readiness == ModuleReadiness.OPERATIONAL
            ),
            "total_engines": len(PIPELINE_DESCRIPTORS),
            "data_available": total_pipeline_runs > 0,
            "pipeline_stages": [
                {
                    "stage": d.stage.value,
                    "name": d.name,
                    "description": d.description,
                    "readiness": d.readiness.value,
                    "owner_boundary": d.owner_boundary,
                    "planned_dependencies": list(d.planned_dependencies),
                    "implemented": d.readiness == ModuleReadiness.OPERATIONAL,
                    "note": (
                        "Operational (classical CPU simulation; non-ML statistical verification)."
                        if d.readiness == ModuleReadiness.OPERATIONAL
                        else "Scaffolded interface only."
                    ),
                }
                for d in PIPELINE_DESCRIPTORS
            ],
        }

    def export_runs_rows(self) -> list[dict[str, Any]]:
        """Return flat tabular run records for CSV/JSON report export."""
        rows = self._db.execute(
            select(PipelineRun, Experiment.name)
            .join(Experiment, PipelineRun.experiment_id == Experiment.id)
            .order_by(PipelineRun.created_at.desc())
        ).all()
        result: list[dict[str, Any]] = []
        for run, exp_name in rows:
            try:
                summary = json.loads(run.summary_json or "{}")
            except json.JSONDecodeError:
                summary = {}
            result.append(
                {
                    "run_id": run.id,
                    "experiment_id": run.experiment_id,
                    "experiment_name": exp_name,
                    "stage": run.stage,
                    "status": run.status,
                    "attack_type": summary.get("attack_type", ""),
                    "threat_category": summary.get("threat_category", ""),
                    "severity": summary.get("severity", ""),
                    "qber": summary.get("qber", ""),
                    "mean_fidelity": summary.get("mean_fidelity", ""),
                    "security_score": summary.get("security_score", ""),
                    "execution_time_ms": summary.get("execution_time_ms", ""),
                    "created_at": run.created_at.isoformat() if run.created_at else "",
                }
            )
        return result
