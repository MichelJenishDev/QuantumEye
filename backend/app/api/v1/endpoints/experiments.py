"""Experiment management endpoints backed by SQLite."""

from fastapi import APIRouter, Query, Response, status

from app.api.deps import DBSession
from app.modules.experiments import ExperimentService
from app.schemas.common import PaginatedResponse
from app.schemas.experiment import ExperimentCreateRequest, ExperimentResponse

router = APIRouter(prefix="/experiments", tags=["Experiment Management"])


@router.get(
    "",
    response_model=PaginatedResponse[ExperimentResponse],
    summary="List registered experiments",
)
def list_experiments(
    db: DBSession,
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
) -> PaginatedResponse[ExperimentResponse]:
    """Return paginated experiment metadata records from SQLite."""
    service = ExperimentService(db)
    items, total = service.list_experiments(offset=offset, limit=limit)
    return PaginatedResponse(
        items=[ExperimentResponse.from_orm_model(item) for item in items],
        total=total,
        offset=offset,
        limit=limit,
    )


@router.post(
    "",
    response_model=ExperimentResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a draft experiment record",
)
def create_experiment(
    payload: ExperimentCreateRequest,
    db: DBSession,
) -> ExperimentResponse:
    """Persist a new draft experiment record without running any simulation."""
    service = ExperimentService(db)
    created = service.create_experiment(
        name=payload.name,
        description=payload.description,
        protocol_spec_ref=payload.protocol_spec_ref,
        config=payload.config,
        tags=payload.tags,
    )
    return ExperimentResponse.from_orm_model(created)


@router.get(
    "/{experiment_id}",
    response_model=ExperimentResponse,
    summary="Get experiment details",
)
def get_experiment(experiment_id: str, db: DBSession) -> ExperimentResponse:
    """Retrieve a single experiment record by ID."""
    service = ExperimentService(db)
    return ExperimentResponse.from_orm_model(service.get_experiment(experiment_id))


@router.delete(
    "/{experiment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an experiment record",
)
def delete_experiment(experiment_id: str, db: DBSession) -> Response:
    """Delete an experiment metadata record by ID."""
    service = ExperimentService(db)
    service.delete_experiment(experiment_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
