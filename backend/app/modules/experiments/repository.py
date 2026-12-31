"""SQLAlchemy repository for experiment records."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database.models.experiment import Experiment, PipelineRun


class ExperimentRepository:
    """Encapsulates persistence operations for Experiment and PipelineRun records."""

    def __init__(self, db: Session) -> None:
        self._db = db

    def list_experiments(self, *, offset: int = 0, limit: int = 50) -> tuple[list[Experiment], int]:
        """Return paginated experiments ordered by newest first along with total count."""
        total_stmt = select(func.count(Experiment.id))
        total = int(self._db.scalar(total_stmt) or 0)

        stmt = (
            select(Experiment)
            .order_by(Experiment.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        items = list(self._db.scalars(stmt).all())
        return items, total

    def get_by_id(self, experiment_id: str) -> Experiment | None:
        """Retrieve a single experiment by primary key."""
        return self._db.get(Experiment, experiment_id)

    def create(
        self,
        *,
        name: str,
        description: str | None,
        protocol_spec_ref: str | None,
        config_json: str,
        tags_json: str,
    ) -> Experiment:
        """Persist a new experiment in draft status."""
        experiment = Experiment(
            name=name,
            description=description,
            status="draft",
            protocol_spec_ref=protocol_spec_ref,
            config_json=config_json,
            tags_json=tags_json,
        )
        self._db.add(experiment)
        self._db.commit()
        self._db.refresh(experiment)
        return experiment

    def delete(self, experiment: Experiment) -> None:
        """Delete an experiment and its cascaded pipeline runs."""
        self._db.delete(experiment)
        self._db.commit()

    def count_pipeline_runs(self) -> int:
        """Count total recorded pipeline stage runs."""
        return int(self._db.scalar(select(func.count(PipelineRun.id))) or 0)
