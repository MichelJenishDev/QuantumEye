"""Statistical Detection Engine module.

Boundary: Non-ML statistical anomaly and deviation detection over verification and
experimental telemetry. Machine learning is intentionally NOT the primary mechanism.
"""

from app.modules.statistical_detection.interfaces import (
    MODULE_DESCRIPTOR,
    StatisticalDetectorPort,
)
from app.modules.statistical_detection.service import StatisticalDetectionService

__all__ = ["MODULE_DESCRIPTOR", "StatisticalDetectionService", "StatisticalDetectorPort"]
