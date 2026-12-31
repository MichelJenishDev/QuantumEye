# API Documentation — QuantumEye (`/api/v1`)

All responses include `X-Request-ID`. Requests accept an optional `X-QuantumEye-Role` header (`alice` | `bob` | `eve` | `researcher`) for audit attribution.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/v1/health` | Service status & SQLite connectivity probe |
| `GET` | `/api/v1/health/db` | Direct SQLite `SELECT 1` probe |
| `GET` | `/api/v1/quantum-simulation/status` | Simulation engine readiness |
| `POST` | `/api/v1/quantum-simulation/simulate` | Execute NumPy + Qiskit validated simulation |
| `GET` | `/api/v1/qds-protocol/status` | QDS protocol readiness |
| `GET` | `/api/v1/qds-protocol/documents` | List signed documents (no private secrets) |
| `POST` | `/api/v1/qds-protocol/sign` | Sign text or base64 file (max 5 MB) |
| `POST` | `/api/v1/qds-protocol/verify` | Verify document + optional attack/replay injection |
| `GET` | `/api/v1/attack-simulation/scenarios` | List 7 supported attack scenarios |
| `POST` | `/api/v1/attack-simulation/simulate` | Run attack scenario through 6-stage pipeline |
| `GET` | `/api/v1/threat-detection/status` | Readiness for verifier, detector, classifier |
| `POST` | `/api/v1/threat-detection/analyze` | Run full 6-stage non-ML analysis |
| `GET/POST/DELETE` | `/api/v1/experiments` | Experiment metadata CRUD |
| `GET` | `/api/v1/audit` | List SHA-256 hash-chained audit logs |
| `GET` | `/api/v1/audit/verify` | Recompute & verify full SHA-256 audit chain |
| `GET` | `/api/v1/analytics/overview` | Live KPIs, series, trends, and activity |
| `GET` | `/api/v1/analytics/reports/csv` | Export pipeline runs as CSV |
| `GET` | `/api/v1/analytics/reports/json` | Export pipeline runs as JSON |
