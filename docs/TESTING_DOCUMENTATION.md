# Testing & Verification Documentation — QuantumEye

**Last Updated:** 2026-12-31  
**Project:** QuantumEye — *Quantum-Inspired Cyber Threat Detection for Digital Signature Security* (`SIH26141`)  
**Overall Automated Status:** **ALL PASSED** (Backend `22/22`, `mypy` `0 issues`, Frontend `tsc` `PASS`, `vitest` `3/3`, `vite build` `PASS`)

---

## 1. Executive Summary

| Verification Layer | Tool / Method | Result | Notes |
| --- | --- | --- | --- |
| **Backend Unit & Integration Tests** | `pytest` (Python 3.14.3) | **22 / 22 PASSED** | `2.73s` (`1` Starlette/httpx deprecation warning) |
| **Backend Static Type Checking** | `mypy app` | **PASSED (0 issues)** | `Success: no issues found in 68 source files` |
| **Frontend Type Checking** | `tsc -b --noEmit` | **PASSED** | Strict mode, zero errors |
| **Frontend Unit Tests** | `vitest run` | **3 / 3 PASSED** | `9.94s` (Dashboard, Role Selection, Alice-only QDS guard) |
| **Frontend Production Build** | `vite build` | **PASSED** | Code-split via `React.lazy`, zero chunk-size warnings |
| **Live Browser QA (9 Pages)** | Chrome DevTools Browser Agent | **PASSED** | Interactive test of all routes; zero app JS runtime errors |
| **Real-World Use-Case Benchmarks** | Live REST API (`127.0.0.1:8000`) | **4 PASS, 1 PARTIAL, 1 GAP** | Detailed in Section 5 below |

---

## 2. Backend Automated Test Suite (`pytest` — 22 / 22 PASSED)

Run command:
```powershell
cd backend
.\venv\Scripts\pytest.exe -v
.\venv\Scripts\mypy.exe app
```

### 2.1 API Integration & Security Tests (`backend/tests/test_api_placeholders.py`)

| # | Test Name | What It Verifies | Status |
| --- | --- | --- | --- |
| 1 | `test_engine_status_endpoints_report_operational` | `/quantum-simulation/status`, `/qds-protocol/status`, `/attack-simulation/status`, and `/threat-detection/status` all return `200`, `implemented: true`, `readiness: "operational"` | **PASSED** |
| 2 | `test_quantum_simulation_endpoint_validates_with_qiskit` | `POST /quantum-simulation/simulate` (teleportation) returns `validated: true` and `state_fidelity >= 0.999` | **PASSED** |
| 3 | `test_qds_sign_verify_tamper_replay_and_secret_hygiene` | Signing never exposes `signing_secret_hex`; authentic verify passes; 1-char tamper fails as `message_tampering`; simulated replay fails as `replay_attack`; base64 file signing succeeds (`source_type: "file"`) | **PASSED** |
| 4 | `test_full_pipeline_audit_chain_and_exports` | `POST /threat-detection/analyze` detects `intercept_resend` (`uses_ml: false`, `statistical_non_ml`); `/analytics/overview` reflects live counts; `/audit/verify` confirms SHA-256 chain; `/analytics/reports/csv` and `/json` export live records | **PASSED** |
| 5 | `test_automatic_replay_rbac_and_bell_noise_physics` | `eve`, `bob`, and missing `X-QuantumEye-Role` header return `403 FORBIDDEN_ROLE` on `/qds-protocol/sign`; re-verifying same digest fails automatically as `replay_attack` even with `attack_type="intercept_resend"`; Bell pair noise (`p=0.8`) reports `qubits=2`, mixed `01`/`10` counts, `validation_scope="ideal_noiseless_statevector"`, `noise_applied=true`; superposition noise (`p=0.8`) contracts Bloch vector without inverting (`z >= 0`); all `pipeline_stages` report `implemented=true` | **PASSED** |
| 6 | `test_analytics_overview_reports_live_zero_state` | Fresh empty database returns honest zero counts (`data_available: false`), never synthetic numbers | **PASSED** |

### 2.2 Pure-Python Domain Engine Tests (`backend/tests/test_engines.py`)

| # | Test Name | What It Verifies | Status |
| --- | --- | --- | --- |
| 7 | `test_quantum_simulation_teleportation_cross_validated_by_qiskit` | 3-qubit teleportation fidelity $\approx 1.0$, Qiskit `Statevector` cross-check $\approx 1.0$ | **PASSED** |
| 8 | `test_quantum_simulation_other_circuits[bell_pair]` | Bell pair (`|Φ+⟩`) simulation validated by Qiskit | **PASSED** |
| 9 | `test_quantum_simulation_other_circuits[superposition]` | Single-qubit Pauli eigenstate simulation validated by Qiskit | **PASSED** |
| 10 | `test_full_pipeline_authentic_baseline_passes` | Honest Alice → Bob run yields `signature_valid=true`, `qber=0.0`, `uses_ml=false`, `traffic_class="normal"` | **PASSED** |
| 11 | `test_full_pipeline_detects_all_attack_scenarios[intercept_resend]` | Classified as `channel_interception_or_noise` / `confirmed_threat` | **PASSED** |
| 12 | `test_full_pipeline_detects_all_attack_scenarios[message_tamper]` | Classified as `message_tampering` / `confirmed_threat` | **PASSED** |
| 13 | `test_full_pipeline_detects_all_attack_scenarios[signature_forgery]` | Corrupted Pauli recovery ($X^{m_2} Z^{m_1'}$) classified as `signature_forgery` / `confirmed_threat` | **PASSED** |
| 14 | `test_full_pipeline_detects_all_attack_scenarios[replay_attack]` | Classified as `replay_attack` / `confirmed_threat` | **PASSED** |
| 15 | `test_full_pipeline_detects_all_attack_scenarios[impersonation]` | Classified as `impersonation_attack` / `confirmed_threat` | **PASSED** |
| 16 | `test_full_pipeline_detects_all_attack_scenarios[depolarizing_noise]` | Classified as `channel_interception_or_noise` / `confirmed_threat` | **PASSED** |

### 2.3 Platform, Health & Architecture Tests

| # | Test File & Name | What It Verifies | Status |
| --- | --- | --- | --- |
| 17 | `test_experiments.py::test_experiment_lifecycle_crud` | `POST` (`201`) → `GET` → `LIST` → `DELETE` (`204`) SQLite persistence | **PASSED** |
| 18 | `test_experiments.py::test_experiment_validation_error_uses_central_envelope` | Invalid payload returns standardized `422` JSON error envelope with `request_id` | **PASSED** |
| 19 | `test_health.py::test_root_endpoint` | `GET /` returns service metadata | **PASSED** |
| 20 | `test_health.py::test_system_health_ok` | `GET /api/v1/health` returns `status: "ok"` | **PASSED** |
| 21 | `test_health.py::test_database_health_connected` | `GET /api/v1/health/db` verifies SQLite `SELECT 1` | **PASSED** |
| 22 | `test_module_boundaries.py::test_domain_engines_and_math_models_have_no_web_or_db_imports` | AST check confirming zero FastAPI, Pydantic, or SQLAlchemy imports in scientific engines | **PASSED** |

---

## 3. Frontend Automated Tests & Build (`frontend/`)

Run commands:
```powershell
cd frontend
npm run typecheck
npm test
npm run build
```

| # | Check / Test | What It Verifies | Status |
| --- | --- | --- | --- |
| 1 | `tsc -b --noEmit` | Full TypeScript strict type checking | **PASSED** |
| 2 | `App.test.tsx`: `renders dashboard KPI cards, live analytics, and backend health` | Live KPI rendering, Security Overview, Threat Trend, Recent Activity, 5/5 Healthy probes | **PASSED** |
| 3 | `App.test.tsx`: `allows selecting and confirming a QDS participant role` | Role selection (`Bob`) and Zustand store update | **PASSED** |
| 4 | `App.test.tsx`: `enforces Alice-only signing guard on QdsProtocolPage when role is Bob` | Disables signing for `Bob`, renders warning banner, **Switch to Alice** button updates role | **PASSED** |
| 5 | `vite build` | Production bundle built cleanly (`dist/`), lazy-loaded route chunks (no >500 kB warning) | **PASSED** |

---

## 4. Live Browser QA Summary (All 9 Routes at `http://127.0.0.1:5173`)

Tested interactively with Chrome DevTools as an SIH 2026 Judge:

- **Dashboard (`/`):** Live backend health (`200 ok`), SQLite-backed KPIs updated dynamically across runs (`36 → 48` runs, `18 → 23` threats), Recent Activity populated from `AuditLog`.
- **Role Selection (`/roles`):** Switching between Alice, Bob, and Eve updates sidebar badge and sends `X-QuantumEye-Role` header.
- **Quantum Simulation (`/quantum-simulation`):** Verified `teleportation`, `bell_pair`, and `superposition` runs, Qiskit circuit diagram, Bloch vector, and depolarizing noise controls.
- **QDS Protocol (`/qds-protocol`):** Signed document, verified authentic (`QBER 0%`, `Fidelity 100%`, 6/6 invariants `PASS`), tampered 1 character (`CRITICAL · Document Tampering`), tested replay (`HIGH · Replay Attack`), confirmed zero secret leakage.
- **Attack Simulation (`/attack-simulation`):** Verified `intercept_resend` (`QBER 18.75%`, `p=3.71e-5`, `HIGH`) and `signature_forgery` (`QBER 75.00%`, `p=0.00e+0`, `CRITICAL`).
- **Threat Detection (`/threat-detection`):** Verified `uses_ml: false`, exact binomial p-value, Wilson 95% CI, chi-square statistic, Hoeffding bound, per-basis chart, and rule-based rationale.
- **Experiments (`/experiments`):** Verified listing, creating (`201`), inspecting metadata, and deleting (`204`).
- **Analytics (`/analytics`) & Reports (`/reports`):** Verified live SQLite charts, SHA-256 hash-chain audit verification (`valid: true`), CSV export (`200 OK`), and JSON export (`200 OK`).
- **Settings (`/settings`):** Verified environment diagnostics, live health probes, configurable default QBER/α thresholds, and high-contrast toggle.

---

## 5. Real-World International Hackathon Use-Case Tests

Executed live against `http://127.0.0.1:8000/api/v1`:

| # | Use Case | Scenario | Measured Result | Verdict |
| --- | --- | --- | --- | --- |
| **UC1** | **Healthcare Prescription Integrity** | Sign `{"patient_id":"P-88412","drug":"Warfarin","dosage":"5mg"}` → verify clean → alter to `50mg` | Clean: `valid=true`, `QBER=0.0%`, `F=1.0`, `2.24ms`, `secret_leaked=false`. Tamper: `valid=false`, `message_tampering` (`critical`), failed `document_digest_integrity`. | **PASSED** |
| **UC2** | **OTA Firmware Binary Signing + Replay** | Sign base64 binary `firmware-v4.2.1.bin` (`48q`) → verify → replay same binary | `source_type="file"`, clean verify `valid=true`, delayed replay automatically flagged `replay_attack` (`high`). | **PASSED** |
| **UC3** | **SWIFT Wire Transfer Eavesdropping** | `intercept_resend` at `15%`, `50%`, `100%` intensity across `16q` vs `64q` | `16q @ 15%`: `QBER=6.2%`, `p=0.276` (**missed**, `37.8ms`). `64q @ 15%`: `QBER=7.8%`, `p=0.0092` (`suspicious`, `70.7ms`). `50%`/`100%` on `16q` & `64q`: **all detected** (`QBER=12.5%–40.6%`, `p ≤ 0.00024`, `42.8ms–95.8ms`). | **PARTIAL** *(use ≥64q for stealthy attacks)* |
| **UC4** | **Fiber Noise vs. Active Eavesdropper** | Compare `depolarizing_noise (0.50)` vs `intercept_resend (0.75)` at `64q` | Both flagged `channel_interception_or_noise` (`QBER=31.25%, F=0.667` vs `QBER=25.0%, F=0.773`). | **KNOWN GAP** *(distinguishing natural noise vs. Eve)* |
| **UC5** | **Insider / Unauthorized Signing** | Valid signing requests as `bob`, `eve`, and no header | Codebase & `pytest` block all three with **`403 FORBIDDEN_ROLE`**. *(Pre-fix running daemon returned `403` for `bob`/`eve` and `200` for missing header; restart `uvicorn` to activate latest edit.)* | **PASSED (in pytest)** |
| **UC6** | **Post-Incident Forensics & Export** | Verify SHA-256 hash chain + export CSV | `audit_valid=true` across `78` entries (`head: f3c72198e5b08019`), CSV `200 OK` (`78` lines). | **PASSED** |

---

## 6. Issues Found & Fixed During Verification

1. **Bell Pair Depolarizing Noise Sampling:** Fixed `quantum_simulation/engine.py` to sample from the noisy density matrix diagonal `(1-p)|Φ+⟩⟨Φ+| + (p/4)I_4` instead of noiseless probabilities, and report accurate effective qubit counts (`2`, `1`, `3`).
2. **Single-Qubit Depolarizing Inversion ($p > 0.75$):** Updated `apply_depolarizing_channel` in `quantum_ops.py` and `superposition` noise to `(1-p)ρ + (p/2)I`, smoothly contracting the Bloch vector to `(0, 0, 0)`.
3. **Automatic One-Time Nonce Replay Enforcement:** Fixed `pipeline/service.py` to automatically reject re-submissions of already-verified document digests across all attack types.
4. **Role-Context Signing Guard (`403 FORBIDDEN_ROLE`):** Restricted `POST /qds-protocol/sign` strictly to `X-QuantumEye-Role: alice` (including rejecting missing headers) and disabled signing UI for non-Alice roles with a **Switch to Alice** action.
5. **Qiskit Validation Scope Transparency:** Added `validation_scope: "ideal_noiseless_statevector"` and `noise_applied` flags with explicit UI messaging when noise is active.
6. **Physical `signature_forgery` Attack:** Switched from hardcoded `fidelity = 0.0` to `simulate_teleportation_single_qubit(..., pauli_correction_override=...)`.
7. **Metadata, UI & Documentation Polish:** Fixed `pipeline_stages.implemented`, removed synthetic dashboard fallback sparklines, added `<Legend />` to Threat Detection chart, added expandable experiment metadata, added `favicon.svg`, added lazy route splitting, and updated `README.md` and `API_DESIGN.md`.
