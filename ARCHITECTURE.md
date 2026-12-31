# QuantumEye Architecture

## 1. Architectural Style

QuantumEye uses a **Modular Monolithic Architecture** with a decoupled React/TypeScript frontend communicating over REST (`/api/v1`). No microservices or external cloud dependencies are used.

```text
+-----------------------------------------------------------------------+
|                         React + TypeScript UI                         |
|  Pages | TanStack Query | Zustand | Axios | Recharts | shadcn/ui      |
+----------------------------------+------------------------------------+
                                   | REST / JSON (/api/v1)
+----------------------------------v------------------------------------+
|                            FastAPI API Layer                          |
|  Routers | Pydantic DTOs | CORS | Request ID | Exception Handlers     |
+----------------------------------+------------------------------------+
                                   |
        +--------------------------+--------------------------+
        |                                                     |
+-------v-----------------------------------+     +-----------v---------+
|         Scientific Domain Engines         |     |  Platform Services  |
|   (NO FastAPI / Pydantic / SQLAlchemy)    |     |                     |
|                                           |     | - experiments/      |
| 1. quantum_simulation                     |     | - analytics/        |
| 2. qds_protocol                           |     +-----------+---------+
| 3. attack_simulation                      |                 |
| 4. protocol_verification                  |                 |
| 5. statistical_detection (non-ML)         |     +-----------v---------+
| 6. threat_classification                  |     |  Database Layer     |
|                                           |     | SQLAlchemy + SQLite |
| Shared Contracts: core/math_models/       |     +---------------------+
+-------------------------------------------+
```

## 2. Expected Processing Pipeline

```text
Quantum Simulation
  -> QDS Protocol Execution
  -> Attack Simulation
  -> Protocol Verification
  -> Statistical Detection (non-ML primary path)
  -> Threat Classification
  -> Security Analytics Dashboard
```

## 3. Core Module Boundaries & Responsibilities

| # | Module | Location | Responsibility | Forbidden Responsibilities |
| --- | --- | --- | --- | --- |
| 0 | Core Math Models | `backend/app/core/math_models/` | Pure Python `PipelineStage`, `ModuleDescriptor`, `ModuleReadiness`, and `StageArtifact` envelopes | No HTTP, ORM, Pydantic, or algorithm logic |
| 1 | Quantum Simulation Engine | `backend/app/modules/quantum_simulation/` | Mathematical state modelling (NumPy) and independent circuit cross-validation (Qiskit) | No protocol rules, HTTP, or DB access |
| 2 | QDS Protocol Engine | `backend/app/modules/qds_protocol/` | Executes a formally approved Quantum Digital Signature specification | Must not invent or assume a QDS spec |
| 3 | Attack Simulation Engine | `backend/app/modules/attack_simulation/` | Applies controlled adversarial scenarios to protocol artifacts | No detection or UI coupling |
| 4 | Protocol Verification Engine | `backend/app/modules/protocol_verification/` | Verifies protocol invariants and integrity checks | No classification taxonomy or ORM coupling |
| 5 | Statistical Detection Engine | `backend/app/modules/statistical_detection/` | Statistical anomaly/threat detection (SciPy / NumPy; non-ML primary mechanism) | No ML as primary detector; no HTTP/ORM |
| 6 | Threat Classification Engine | `backend/app/modules/threat_classification/` | Rule-based mapping of statistical findings into an approved threat taxonomy | No direct raw quantum state manipulation |
| 7 | Experiment Management | `backend/app/modules/experiments/` | Persists experiment metadata and pipeline run tracking via SQLAlchemy repository | No scientific algorithm execution |
| 8 | Security Analytics | `backend/app/modules/analytics/` | Aggregates real persisted records and module readiness descriptors | Never fabricates synthetic metrics |
| 9 | API Layer | `backend/app/api/` | Versioned FastAPI routers, dependency injection, HTTP error translation | No mathematical computation |
| 10 | Database Layer | `backend/app/database/` | SQLAlchemy engine, SQLite pragmas (`foreign_keys`, `WAL`), ORM models | No API response shaping |

## 4. Inter-Module Communication & Data Flow

1. **Framework Isolation:** Scientific engines expose pure Python `Protocol` ports (`QuantumSimulatorBackend`, `QuantumCircuitValidator`, `QdsProtocolPort`, `AttackModelPort`, `ProtocolVerifierPort`, `StatisticalDetectorPort`, `ThreatClassifierPort`). This is automatically enforced by `backend/tests/test_module_boundaries.py`.
2. **Stage Handoff Envelope:** Each future pipeline stage consumes and emits immutable `StageArtifact` instances carrying:
   - `stage` (`PipelineStage`)
   - `experiment_id` (`str`)
   - `schema_version` (`str`)
   - `metadata` (`dict[str, Any]`)
   - `payload` (`dict[str, Any]`)
3. **Error Boundary:** Scientific engines raise standard Python `NotImplementedError` (or future pure-Python domain errors). The API layer translates these into structured HTTP errors (`ModuleNotImplementedError` -> `501 Not Implemented`) using centralized exception handlers.
4. **Frontend Communication:** All API calls flow through `frontend/src/services/apiClient.ts` (Axios), wrapped in TanStack Query hooks (`src/hooks/`). Client UI state (sidebar collapse, selected stage) lives in Zustand (`src/store/useAppStore.ts`).

## 5. Extension Interfaces for Future Phases

| Interface | File | Connected When |
| --- | --- | --- |
| `QuantumSimulatorBackend` | `quantum_simulation/interfaces.py` | Phase 1 (NumPy engine approved) |
| `QuantumCircuitValidator` | `quantum_simulation/interfaces.py` | Phase 1 (Qiskit cross-validation approved) |
| `QdsProtocolPort` | `qds_protocol/interfaces.py` | Phase 2 (Formal QDS specification supplied) |
| `AttackModelPort` | `attack_simulation/interfaces.py` | Phase 3 (Threat scenarios approved) |
| `ProtocolVerifierPort` | `protocol_verification/interfaces.py` | Phase 4 (Verification invariants defined) |
| `StatisticalDetectorPort` | `statistical_detection/interfaces.py` | Phase 5 (Statistical tests & thresholds approved) |
| `ThreatClassifierPort` | `threat_classification/interfaces.py` | Phase 6 (Threat taxonomy approved) |
