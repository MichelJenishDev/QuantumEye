"""FastAPI application factory and entrypoint for QuantumEye."""

import logging
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from uuid import uuid4

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_v1_router
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.database.session import init_db

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Initialize logging and database tables on startup."""
    settings = get_settings()
    configure_logging(settings.LOG_LEVEL)
    init_db()
    logger.info(
        "QuantumEye API started [env=%s, version=%s, api_prefix=%s]",
        settings.APP_ENV,
        settings.APP_VERSION,
        settings.API_V1_PREFIX,
    )
    yield
    logger.info("QuantumEye API shutting down.")


def create_app() -> FastAPI:
    """Create and configure the QuantumEye FastAPI application."""
    settings = get_settings()

    application = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "QuantumEye – Quantum-Inspired Cyber Threat Detection for Digital Signature "
            "Security. Modular monolithic research backend foundation."
        ),
        debug=settings.DEBUG,
        lifespan=lifespan,
        openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.middleware("http")
    async def attach_request_id(
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        request_id = request.headers.get("X-Request-ID") or str(uuid4())
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response

    register_exception_handlers(application)
    application.include_router(api_v1_router, prefix=settings.API_V1_PREFIX)

    @application.get("/", tags=["Root"], summary="API root metadata")
    def read_root() -> dict[str, str]:
        return {
            "service": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "health": f"{settings.API_V1_PREFIX}/health",
            "docs": "/docs",
        }

    return application


app = create_app()
