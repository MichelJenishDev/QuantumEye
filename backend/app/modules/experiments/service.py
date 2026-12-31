"""Application service for managing research experiment metadata."""

import json
from typing import Any

from sqlalchemy.orm import Session

from app.core.exceptions import EntityNotFoundError
from app.database.models.experiment import Experiment
from app.modules.experiments.repository import ExperimentRepository


class ExperimentService:
    """Orchestrates experiment lifecycle metadata without executing simulations."""

    def __init__(self, db: Session) -> None:
        self._repository = ExperimentRepository(db)

    def list_experiments(self, *, offset: int = 0, limit: int = 50) -> tuple[list[Experiment], int]:
        """List stored experiment records."""
        return self._repository.list_experiments(offset=offset, limit=limit)

    def get_experiment(self, experiment_id: str) -> Experiment:
        """Return a single experiment or raise EntityNotFoundError."""
        experiment = self._repository.get_by_id(experiment_id)
        if experiment is None:
            raise EntityNotFoundError(
                f"Experiment '{experiment_id}' was not found.",
                module="experiments",
            )
        return experiment

    def create_experiment(
        self,
        *,
        name: str,
        description: str | None = None,
        protocol_spec_ref: str | None = None,
        config: dict[str, Any] | None = None,
        tags: list[str] | None = None,
    ) -> Experiment:
        """Create a draft experiment metadata record."""
        return self._repository.create(
            name=name.strip(),
            description=description.strip() if description else None,
            protocol_spec_ref=protocol_spec_ref.strip() if protocol_spec_ref else None,
            config_json=json.dumps(config or {}),
            tags_json=json.dumps(tags or []),
        )

    def delete_experiment(self, experiment_id: str) -> None:
        """Delete an experiment record by ID."""
        experiment = self.get_experiment(experiment_id)
        self._repository.delete(experiment)
