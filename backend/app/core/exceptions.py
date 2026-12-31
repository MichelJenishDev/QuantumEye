"""Centralized exception hierarchy and FastAPI exception handlers."""

import logging
from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

logger = logging.getLogger(__name__)


class QuantumEyeError(Exception):
    """Base application error carrying HTTP semantics and structured metadata."""

    status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR
    error_code: str = "INTERNAL_ERROR"

    def __init__(
        self,
        message: str,
        *,
        module: str | None = None,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.module = module
        self.details = details or {}


class ModuleNotImplementedError(QuantumEyeError):
    """Raised when a placeholder engine operation is called before implementation."""

    status_code = status.HTTP_501_NOT_IMPLEMENTED
    error_code = "MODULE_NOT_IMPLEMENTED"


class EntityNotFoundError(QuantumEyeError):
    """Raised when a requested resource does not exist."""

    status_code = status.HTTP_404_NOT_FOUND
    error_code = "ENTITY_NOT_FOUND"


class ForbiddenActionError(QuantumEyeError):
    """Raised when the active participant role is not authorized for an action."""

    status_code = status.HTTP_403_FORBIDDEN
    error_code = "FORBIDDEN_ROLE"


class DomainValidationError(QuantumEyeError):
    """Raised when a domain rule or input contract is violated."""

    status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
    error_code = "DOMAIN_VALIDATION_ERROR"


class DatabaseUnavailableError(QuantumEyeError):
    """Raised when the database cannot be reached or queried."""

    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    error_code = "DATABASE_UNAVAILABLE"


def _build_error_payload(
    *,
    code: str,
    message: str,
    module: str | None = None,
    details: dict[str, Any] | None = None,
    request_id: str | None = None,
) -> dict[str, Any]:
    return {
        "error": {
            "code": code,
            "message": message,
            "module": module,
            "details": details or {},
        },
        "request_id": request_id,
    }


def register_exception_handlers(app: FastAPI) -> None:
    """Attach centralized JSON exception handlers to the FastAPI application."""

    @app.exception_handler(QuantumEyeError)
    async def handle_quantumeye_error(request: Request, exc: QuantumEyeError) -> JSONResponse:
        request_id = getattr(request.state, "request_id", None)
        return JSONResponse(
            status_code=exc.status_code,
            content=_build_error_payload(
                code=exc.error_code,
                message=exc.message,
                module=exc.module,
                details=exc.details,
                request_id=request_id,
            ),
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        request_id = getattr(request.state, "request_id", None)
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            content=_build_error_payload(
                code="REQUEST_VALIDATION_ERROR",
                message="Request payload failed schema validation.",
                details={"errors": exc.errors()},
                request_id=request_id,
            ),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(request: Request, exc: Exception) -> JSONResponse:
        request_id = getattr(request.state, "request_id", None)
        logger.exception("Unhandled exception [request_id=%s]: %s", request_id, exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=_build_error_payload(
                code="INTERNAL_SERVER_ERROR",
                message="An unexpected internal error occurred.",
                request_id=request_id,
            ),
        )
