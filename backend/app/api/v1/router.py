"""Aggregates all API v1 routers under a single router object."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    analytics,
    attack_simulation,
    audit,
    experiments,
    health,
    qds_protocol,
    quantum_simulation,
    threat_detection,
)

api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(quantum_simulation.router)
api_v1_router.include_router(qds_protocol.router)
api_v1_router.include_router(attack_simulation.router)
api_v1_router.include_router(threat_detection.router)
api_v1_router.include_router(experiments.router)
api_v1_router.include_router(audit.router)
api_v1_router.include_router(analytics.router)
