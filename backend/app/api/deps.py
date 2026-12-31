"""Shared FastAPI dependencies, role context extraction, and schema mappers."""

from typing import Annotated

from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.math_models.contracts import ModuleDescriptor, ModuleReadiness
from app.database.session import get_db
from app.schemas.common import ModuleStatusResponse

ALLOWED_ROLES = {"alice", "bob", "eve", "researcher"}


def get_actor_role(
    x_quantumeye_role: Annotated[str | None, Header(alias="X-QuantumEye-Role")] = None,
) -> str:
    """Extract and normalize participant role attribution from request header."""
    if not x_quantumeye_role:
        return "researcher"
    normalized = x_quantumeye_role.strip().lower()
    return normalized if normalized in ALLOWED_ROLES else "researcher"


DBSession = Annotated[Session, Depends(get_db)]
AppSettings = Annotated[Settings, Depends(get_settings)]
ActorRole = Annotated[str, Depends(get_actor_role)]


def to_module_status_response(
    descriptor: ModuleDescriptor, *, note: str | None = None
) -> ModuleStatusResponse:
    """Map a framework-independent ModuleDescriptor into a Pydantic API response."""
    return ModuleStatusResponse(
        stage=descriptor.stage.value,
        name=descriptor.name,
        description=descriptor.description,
        readiness=descriptor.readiness.value,
        owner_boundary=descriptor.owner_boundary,
        planned_dependencies=list(descriptor.planned_dependencies),
        implemented=descriptor.readiness == ModuleReadiness.OPERATIONAL,
        note=note
        or (
            "Operational (classical CPU simulation; non-ML statistical verification)."
            if descriptor.readiness == ModuleReadiness.OPERATIONAL
            else "Scaffolded interface only."
        ),
    )
