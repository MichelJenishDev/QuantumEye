"""Shared API response envelopes and common DTOs."""

from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class ModuleStatusResponse(BaseModel):
    """Standard status metadata returned by scaffolded engine endpoints."""

    stage: str
    name: str
    description: str
    readiness: str
    owner_boundary: str
    planned_dependencies: list[str] = Field(default_factory=list)
    implemented: bool = False
    note: str = "Scaffolded interface only. Awaiting architect-approved specification."


class PaginatedResponse(BaseModel, Generic[T]):
    """Generic paginated collection response."""

    items: list[T]
    total: int
    offset: int
    limit: int


class PlaceholderActionRequest(BaseModel):
    """Generic request wrapper for unimplemented pipeline execution endpoints."""

    experiment_id: str | None = None
    parameters: dict[str, Any] = Field(default_factory=dict)
