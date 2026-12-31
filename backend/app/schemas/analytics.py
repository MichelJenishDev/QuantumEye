"""Analytics API response schemas."""

from typing import Any

from pydantic import BaseModel

from app.schemas.common import ModuleStatusResponse


class TrafficBreakdownItem(BaseModel):
    label: str
    value: float
    color: str


class ScoreSeriesItem(BaseModel):
    label: str
    score: float
    qber: float


class ThreatTrendItem(BaseModel):
    day: str
    total: int
    high: int
    medium: int
    low: int


class RecentActivityItem(BaseModel):
    id: str
    time: str
    title: str
    subtitle: str
    severity: str


class AnalyticsOverviewResponse(BaseModel):
    """Live overview metrics, charts, and pipeline module readiness."""

    total_experiments: int
    total_pipeline_runs: int
    total_signed_documents: int = 0
    threats_detected: int = 0
    detection_accuracy: float = 0.0
    avg_response_ms: float = 0.0
    security_score: float = 0.0
    traffic_breakdown: list[TrafficBreakdownItem] = []
    security_score_series: list[ScoreSeriesItem] = []
    threat_trends: list[ThreatTrendItem] = []
    recent_activity: list[RecentActivityItem] = []
    latest_simulation: dict[str, Any] | None = None
    implemented_engines: int
    total_engines: int
    data_available: bool
    pipeline_stages: list[ModuleStatusResponse]
