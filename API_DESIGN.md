# API Design — QuantumEye

## 1. Base URL, Versioning & Role Context

- **Local Development:** `http://127.0.0.1:8000`
- **Version Prefix:** `/api/v1`
- **OpenAPI Schema:** `/api/v1/openapi.json`
- **Interactive Docs:** `/docs` (Swagger UI), `/redoc` (ReDoc)
- **Request Tracing:** Every response includes an `X-Request-ID` header (echoed if provided by the client or generated as UUIDv4).
- **Participant Role Context:** Clients send `X-QuantumEye-Role: alice | bob | eve | researcher` for audit-log attribution and role-context signing guards (`POST /qds-protocol/sign` requires `alice`). *Note: This is an interactive research role-context simulation, not production JWT/OAuth authentication.*

## 2. Standard Error Envelope

All application, authorization, and validation errors return a uniform JSON body:

```json
{
  "error": {
    "code": "FORBIDDEN_ROLE",
    "message": "Human-readable explanation",
    "module": "qds_protocol",
    "details": {}
  },
  "request_id": "uuid-v4"
}
```

## 3. Operational Endpoint Catalog (`/api/v1`)

### System Health
| Method | Path | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | `200` | Service metadata and live SQLite status (`ok` / `degraded`) |
| `GET` | `/health/db` | `200` | Direct database probe (`SELECT 1`), dialect, and error detail |

### Quantum Simulation Engine
| Method | Path | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/quantum-simulation/status` | `200` | Engine metadata and `operational` readiness |
| `POST` | `/quantum-simulation/simulate` | `200` / `422` | Run NumPy classical-CPU simulation (`teleportation`, `bell_pair`, `superposition`) with Qiskit 2.x ideal statevector cross-validation |

### QDS Protocol Engine
| Method | Path | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/qds-protocol/status` | `200` | Engine metadata and `operational` readiness |
| `GET` | `/qds-protocol/documents` | `200` | List public metadata for signed QDS documents (never exposes private signing secrets) |
| `POST` | `/qds-protocol/sign` | `200` / `403` / `422` | Sign text or base64 file (SHA-256 digest → Pauli eigenstates → 3-qubit teleportation). Requires `X-QuantumEye-Role: alice` |
| `POST` | `/qds-protocol/verify` | `200` / `404` / `422` | Verify a presented document against a stored signature with automatic one-time nonce replay detection and optional attack simulation |

### Attack Simulation Engine
| Method | Path | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/attack-simulation/status` | `200` | Engine metadata and `operational` readiness |

### Verification, Statistical Detection & Classification
| Method | Path | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/threat-detection/status` | `200` | Status list for `protocol_verification`, `statistical_detection`, and `threat_classification` |
| `POST` | `/threat-detection/analyze` | `200` / `422` | Execute full 6-stage pipeline end-to-end (strictly non-ML SciPy detection: QBER, exact binomial test, chi-square, Wilson 95% CI, Hoeffding bound) |

### Experiment Management (SQLite-backed)
| Method | Path | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/experiments` | `200` | Paginated list of experiments (`offset`, `limit`) |
| `POST` | `/experiments` | `201` / `422` | Create draft experiment metadata record |
| `GET` | `/experiments/{experiment_id}` | `200` / `404` | Retrieve single experiment record |
| `DELETE` | `/experiments/{experiment_id}` | `204` / `404` | Delete experiment and cascaded pipeline runs |

### Analytics, Reports & Audit Chain
| Method | Path | Status | Description |
| --- | --- | --- | --- |
| `GET` | `/analytics/overview` | `200` | Live SQLite KPIs, trends, recent activity, latest simulation, and operational descriptors for all 7 stages |
| `GET` | `/analytics/reports/csv` | `200` | Export persisted pipeline runs as CSV |
| `GET` | `/analytics/reports/json` | `200` | Export persisted pipeline runs as structured JSON |
| `GET` | `/audit` | `200` | List hash-chained audit log entries |
| `GET` | `/audit/verify` | `200` | Recompute and verify SHA-256 hash-chain integrity across all audit entries |
