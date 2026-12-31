# Development Guidelines

## 1. Non-Negotiable Engineering Constraints

1. **No Unapproved Quantum Algorithms:** Do not implement quantum state evolution, circuit synthesis, or mathematical kernels without explicit architect approval.
2. **No Assumed QDS Specification:** Do not hardcode a specific QDS protocol variant, key length, participant count, or message transcript until specified.
3. **Statistical Detection First (Non-ML):** Primary threat detection must be built on formal statistical methods (SciPy / NumPy). Do not substitute ML models as the primary mechanism.
4. **Modular Monolith Only:** Do not split into microservices or add message brokers / cloud infrastructure prematurely.
5. **Strict Backend/Frontend Separation:** Zero quantum math or detection logic belongs in React/TypeScript.
6. **No Fake Research Data:** UI charts and analytics endpoints must reflect real database state or explicit empty states.

## 2. Boundary Enforcement

The six scientific engine directories and `backend/app/core/math_models/` MUST NOT import:
- `fastapi`
- `starlette`
- `sqlalchemy`
- `pydantic`

This rule is continuously verified by `backend/tests/test_module_boundaries.py`.

## 3. Coding Conventions

### Backend (Python 3.12+)
- Full type annotations on all functions and methods (`mypy` enforces `disallow_untyped_defs = true`).
- Configuration exclusively via `app.core.config.get_settings()` (never scattered `os.getenv`).
- Domain errors raised as `NotImplementedError` or pure-Python exceptions inside engines; translated to HTTP responses inside API routes via `app.core.exceptions`.
- Keep SQLAlchemy queries isolated in `repository.py` modules.

### Frontend (TypeScript Strict)
- Server state lives in TanStack Query (`src/hooks/`); UI state lives in Zustand (`src/store/`).
- HTTP calls go exclusively through `src/services/apiClient.ts` so error envelopes remain normalized.
- Forms use React Hook Form + Zod validation.
- Use path alias `@/` for internal imports.

## 4. Verification Before Merging Changes

```bash
# Backend
cd backend && .venv/bin/pytest && .venv/bin/mypy app

# Frontend
cd frontend && npm run typecheck && npm test && npm run build
```
