"""Security analytics and report export endpoints."""

import csv
import io
from typing import Any

from fastapi import APIRouter
from fastapi.responses import Response

from app.api.deps import DBSession
from app.modules.analytics import AnalyticsService
from app.schemas.analytics import AnalyticsOverviewResponse

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get(
    "/overview",
    response_model=AnalyticsOverviewResponse,
    summary="Get live analytics overview and pipeline readiness",
)
def get_analytics_overview(db: DBSession) -> AnalyticsOverviewResponse:
    """Return real database counts, live KPIs, charts, and module status descriptors."""
    data = AnalyticsService(db).get_overview()
    return AnalyticsOverviewResponse(**data)


@router.get("/reports/json", summary="Export persisted pipeline run records as JSON")
def export_reports_json(db: DBSession) -> dict[str, Any]:
    rows = AnalyticsService(db).export_runs_rows()
    return {"total": len(rows), "records": rows}


@router.get("/reports/csv", summary="Export persisted pipeline run records as CSV")
def export_reports_csv(db: DBSession) -> Response:
    rows = AnalyticsService(db).export_runs_rows()
    buffer = io.StringIO()
    fieldnames = [
        "run_id",
        "experiment_id",
        "experiment_name",
        "stage",
        "status",
        "attack_type",
        "threat_category",
        "severity",
        "qber",
        "mean_fidelity",
        "security_score",
        "execution_time_ms",
        "created_at",
    ]
    writer = csv.DictWriter(buffer, fieldnames=fieldnames)
    writer.writeheader()
    writer.writerows(rows)
    return Response(
        content=buffer.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="quantumeye_report.csv"'},
    )
