"""Threat Classification Engine module.

Boundary: Maps verified statistical anomaly signals into structured threat categories
and severity assessments according to an architect-approved taxonomy.
"""

from app.modules.threat_classification.interfaces import (
    MODULE_DESCRIPTOR,
    ThreatClassifierPort,
)
from app.modules.threat_classification.service import ThreatClassificationService

__all__ = ["MODULE_DESCRIPTOR", "ThreatClassificationService", "ThreatClassifierPort"]
