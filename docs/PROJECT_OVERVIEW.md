# Project Overview — QuantumEye

## 1. Title
**QuantumEye: Quantum-Inspired Cyber Threat Detection for Digital Signature Security**  
*(Problem Statement Alignment: SIH26141 — Teleportation-Based Quantum Digital Signature Security)*

## 2. Problem Statement
Classical public-key digital signature algorithms (RSA, ECDSA, EdDSA) rely on computational hardness assumptions vulnerable to Shor's algorithm on cryptographically relevant quantum computers. Quantum Digital Signatures (QDS) leverage quantum mechanics (entanglement, teleportation, Pauli eigenstates, and the no-cloning theorem) to provide tamper-evident signature verification. However, QDS deployments still require **auditable, non-ML threat detection** capable of identifying forgery, document tampering, impersonation, replay attacks, and channel interception.

## 3. Proposed Solution
QuantumEye implements an end-to-end modular monolithic research platform featuring:
1. **NumPy Quantum Simulation Engine** cross-validated independently with **Qiskit 2.x Statevector**.
2. **Teleportation-Based QDS Protocol Engine** binding SHA-256 document/file digests via HMAC-SHA256 to Pauli eigenstates (`|0⟩, |1⟩, |+⟩, |-⟩, |+i⟩, |-i⟩`).
3. **Adversarial Attack Simulation Engine** covering 7 scenarios (`none`, `intercept_resend`, `message_tamper`, `signature_forgery`, `replay_attack`, `impersonation`, `depolarizing_noise`).
4. **Protocol Verification Engine** enforcing 6 formal invariants (digest integrity, commitment token, nonce freshness, sender identity, fidelity, and QBER).
5. **Statistical Detection Engine (Strictly Non-ML)** computing QBER, exact one-sided binomial test, chi-square balance test, Wilson 95% confidence interval, and Hoeffding upper bound.
6. **Rule-Based Threat Classification Engine** with transparent rationale and remediation guidance.
7. **Tamper-Evident Audit Log & Live Dashboard** backed by SHA-256 hash-chained SQLite records.

## 4. Scientific Honesty Scope
- All quantum simulation executes **mathematically on a classical CPU** (NumPy + Qiskit Statevector), not on live QPU hardware.
- Classical integrity hashing uses standard `hashlib.sha256` / `hmac`.
- This platform is a research and educational prototype, **not** a certified FIPS 204 (ML-DSA) production PKI replacement.
