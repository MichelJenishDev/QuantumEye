# Implementation Roadmap

## Phase 0 — Project Foundation & Architecture (Completed)
- [x] Repository layout with clean backend/frontend separation.
- [x] FastAPI backend with Pydantic settings, CORS, request tracing, centralized exception handling, and API v1 versioning.
- [x] SQLAlchemy 2 + SQLite configuration (WAL mode, FK enforcement) with generic `Experiment` and `PipelineRun` models.
- [x] Framework-independent contracts and interfaces for all 6 scientific engines.
- [x] React + TypeScript + Vite + Tailwind v4 + shadcn/ui dashboard shell wired to live backend health, analytics overview, and experiment CRUD.
- [x] Boundary test, backend Pytest suite, mypy type check, and frontend Vitest test suite.

## Phase 1 — Quantum Simulation Engine (Blocked on Approval)
- Define state representation, operators, noise/channel scope, and reproducibility rules.
- Implement `QuantumSimulatorBackend` (NumPy).
- Implement `QuantumCircuitValidator` (Qiskit) for independent cross-validation.
- Add analytical/reference unit tests.

## Phase 2 — QDS Protocol Engine (Blocked on Formal Specification)
- Approve exact QDS protocol specification (participants, phases, distribution/verification rules, abort thresholds).
- Define concrete transcript schema inside `StageArtifact.payload`.
- Implement `QdsProtocolPort`.

## Phase 3 — Attack Simulation Engine (Blocked on Threat Model)
- Define threat model taxonomy and adversarial capabilities.
- Implement `AttackModelPort` scenarios against protocol transcripts.

## Phase 4 — Protocol Verification Engine
- Define formal protocol invariants and verification checks.
- Implement `ProtocolVerifierPort`.

## Phase 5 — Statistical Detection Engine (Non-ML Primary)
- Select statistical tests, baseline calibration strategy, significance levels, and SciPy/NumPy implementations.
- Implement `StatisticalDetectorPort`.

## Phase 6 — Threat Classification Engine
- Define deterministic/rule-based threat taxonomy and severity mapping.
- Implement `ThreatClassifierPort`.

## Phase 7 — Pipeline Persistence, Analytics & Reproducibility
- Add Alembic migrations once domain schemas stabilize.
- Persist full `PipelineRun` summaries and experiment artifacts.
- Enable Pandas/Matplotlib export pipelines and live Recharts scientific visualizations.

## Open Architectural Decisions Requiring Approval

1. **QDS Protocol Specification:** Which specific QDS scheme and security parameters will be modelled?
2. **Quantum Simulation Representation:** Statevector vs. density-matrix simulation as default (and maximum qubit budget)?
3. **Noise & Channel Modelling:** Will physical channel noise (depolarizing, loss, phase damping) be modelled in Phase 1 or Phase 3?
4. **Statistical Detection Framework:** Which hypothesis tests / divergence metrics and false-positive thresholds form the primary non-ML detector?
5. **Threat Taxonomy:** Exact attack classes and severity rubric for `threat_classification`.
6. **Artifact Storage Format:** Keep serialized JSON summaries in SQLite only, or store large numerical arrays as local `.npz` / `.parquet` files referenced by path?
7. **Database Migrations:** Adopt Alembic before Phase 2 domain tables are added.
