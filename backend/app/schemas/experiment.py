"""Experiment management API schemas."""

import json
from datetime import datetime
from typing import Any

from pydantic import BaseModel, Field, field_validator

from app.database.models.experiment import Experiment


class ExperimentCreateRequest(BaseModel):
    """Request payload for creating a draft research experiment record."""

    name: str = Field(..., min_length=3, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    protocol_spec_ref: str | None = Field(
        default=None,
        max_length=120,
        description="Optional reference ID for a future approved QDS protocol specification.",
    )
    config: dict[str, Any] = Field(default_factory=dict)
    tags: list[str] = Field(default_factory=list, max_length=12)

    @field_validator("name")
    @classmethod
    def validate_non_blank_name(cls, value: str) -> str:
        stripped = value.strip()
        if len(stripped) < 3:
            raise ValueError("Experiment name must contain at least 3 non-whitespace characters.")
        return stripped


class ExperimentResponse(BaseModel):
    """Serialized research experiment record."""

    id: str
    name: str
    description: str | None
    status: str
    protocol_spec_ref: str | None
    config: dict[str, Any]
    tags: list[str]
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_orm_model(cls, exp: Experiment) -> "ExperimentResponse":
        """Convert an Experiment ORM model into an API response DTO."""
        return cls(
            id=exp.id,
            name=exp.name,
            description=exp.description,
            status=exp.status,
            protocol_spec_ref=exp.protocol_spec_ref,
            config=json.loads(exp.config_json) if exp.config_json else {},
            tags=json.loads(exp.tags_json) if exp.tags_json else [],
            created_at=exp.created_at,
            updated_at=exp.updated_at,
        )
