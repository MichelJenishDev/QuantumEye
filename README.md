# QuantumEye

**Quantum-Inspired Cyber Threat Detection for Digital Signature Security (SIH26141)**

QuantumEye is a modular monolithic cybersecurity research and simulation platform investigating threats against digital signature security. It integrates a classical-CPU NumPy quantum simulation kernel cross-validated with Qiskit 2.x `Statevector`, a teleportation-based Quantum Digital Signature (QDS) signing and verification workflow bound to SHA-256 digests, seven adversarial attack models, six protocol verification invariants, a strictly non-ML SciPy statistical anomaly detector, rule-based threat classification, and a tamper-evident SHA-256 hash-chained SQLite audit log.

## Architectural Principles

- **Modular Monolith:** Independently maintainable backend domain engines within a single FastAPI application.
- **Strict Separation of Concerns:** All quantum computation, mathematical modelling, protocol verification, and detection logic live exclusively inside the Python backend — decoupled from HTTP, Pydantic, and SQLAlchemy (enforced by AST boundary tests).
- **Transparent Non-ML Detection:** Threat detection uses exact binomial hypothesis testing, chi-square goodness-of-fit, Wilson 95% confidence intervals, and Hoeffding bounds (`uses_ml: false`).
- **Role-Aware Attribution & Signing Guard:** Participant role selection (`Alice`, `Bob`, `Eve`) attributes audit logs via `X-QuantumEye-Role` and restricts document signing to `Alice` (or `researcher`).

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, React Router, TanStack Query, Zustand, Axios, React Hook Form, Zod, Recharts, Lucide React |
| **Backend** | Python 3.12, FastAPI, Pydantic v2, pydantic-settings, SQLAlchemy 2, SQLite (WAL + FK enforcement) |
| **Scientific & Quantum** | NumPy, Qiskit, SciPy, Pandas, Matplotlib |
| **Testing & Quality** | Pytest, httpx, mypy, Vitest, Testing Library, TypeScript strict mode |

## Quick Start

### 1. Backend Setup

```bash
cd backend
cp .env.example .env  # Already pre-created for local dev
.venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Interactive OpenAPI docs: http://127.0.0.1:8000/docs
- Health probe: http://127.0.0.1:8000/api/v1/health
- DB health probe: http://127.0.0.1:8000/api/v1/health/db

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env  # Already pre-created for local dev
npm run dev
```

- Research console: http://127.0.0.1:5173

### 3. Running Verification Checks

```bash
# Backend tests & type checking
cd backend
.venv/bin/pytest
.venv/bin/mypy app

# Frontend type checking, tests & production build
cd frontend
npm run typecheck
npm test
npm run build
```

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System design, processing pipeline, module boundaries, and data flow.
- [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) — Directory-by-directory responsibilities.
- [API_DESIGN.md](./API_DESIGN.md) — REST API versioning, error envelopes, and endpoint catalog.
- [DEVELOPMENT_GUIDELINES.md](./DEVELOPMENT_GUIDELINES.md) — Engineering constraints, testing rules, and conventions.
- [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md) — Incremental phases and decisions requiring architect approval.
