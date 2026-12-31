# Final Project Report — QuantumEye

## Abstract
QuantumEye is a modular monolithic cybersecurity research platform demonstrating **Quantum-Inspired Cyber Threat Detection for Digital Signature Security** (aligned with SIH26141). It combines a classical-CPU NumPy quantum simulation engine independently cross-validated by Qiskit 2.x Statevector, a teleportation-based Quantum Digital Signature (QDS) workflow bound to SHA-256 document digests, seven reproducible adversarial attack models, six formal protocol verification invariants, a strictly non-ML SciPy statistical anomaly detector, rule-based threat classification, and a tamper-evident SHA-256 hash-chained SQLite audit log.

## Methodology & Implementation
- **Strict Modularity:** Scientific engines live in `backend/app/modules/` with AST-verified isolation from FastAPI, Pydantic, and SQLAlchemy.
- **Reproducibility:** Deterministic RNG seeding ensures identical simulation and attack transcripts can be audited repeatedly.
- **Transparency:** Every threat decision reports its exact QBER, mean state fidelity, one-sided binomial p-value, chi-square balance statistic, Wilson 95% CI, Hoeffding upper bound, and deterministic rule rationale (`uses_ml: false`).
- **Visualization:** A dark-mode React + TypeScript dashboard renders live SQLite metrics, interactive quantum lab controls, document signing/verification forms, adversarial simulations, statistical charts, and verifiable audit logs.

## Conclusion & Future Scope
QuantumEye establishes a mathematically sound, testable, and transparent foundation for demonstrating quantum-inspired digital signature security. Future extensions include optional IBM Quantum Runtime backend execution, multi-verifier QDS distribution protocols (three-party Alice–Bob–Charlie), full JWT authentication, Alembic migrations, and NIST FIPS 204 (ML-DSA) comparative benchmarks.
