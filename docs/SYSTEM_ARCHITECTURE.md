# System Architecture — QuantumEye

## 1. Architecture Style
QuantumEye is a **Modular Monolith** pairing a React 18 + TypeScript + Vite dashboard with a FastAPI + SQLAlchemy 2 + SQLite backend.

```text
React/TS Frontend (Alice / Bob / Eve role context)
  └─ Axios (X-QuantumEye-Role header, normalized error envelopes)
       └─ FastAPI API Layer (/api/v1/*)
            ├─ PipelineOrchestrator
            │    ├─ 1. quantum_simulation     (NumPy + Qiskit Statevector)
            │    ├─ 2. qds_protocol           (SHA-256 + Bell teleportation QDS)
            │    ├─ 3. attack_simulation      (7 reproducible attack scenarios)
            │    ├─ 4. protocol_verification  (6 formal invariants)
            │    ├─ 5. statistical_detection  (SciPy non-ML hypothesis testing)
            │    └─ 6. threat_classification  (Deterministic rule engine)
            ├─ AuditLogService                (SHA-256 hash-chained append-only log)
            ├─ AnalyticsService               (Live SQLite aggregations & CSV/JSON export)
            └─ SQLite (WAL + Foreign Keys): experiments, pipeline_runs, signed_documents, audit_logs
```

## 2. Boundary Enforcement
An automated AST test (`backend/tests/test_module_boundaries.py`) verifies that `app/core/math_models/` and all 6 domain engines **never import** `fastapi`, `starlette`, `sqlalchemy`, or `pydantic`.

## 3. Private Key Hygiene
`SignedDocument.signing_secret_hex` is generated server-side via `secrets.token_hex(32)` and persisted strictly inside SQLite. No endpoint DTO, API response, audit payload, or log statement ever exposes `signing_secret_hex`.
