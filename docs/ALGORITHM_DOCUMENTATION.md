# Algorithm Documentation — QuantumEye

## 1. NumPy + Qiskit Cross-Validation
- **Complexity:** $O(2^q)$ memory/time for statevector simulation ($q \le 10$ enforced; teleportation uses $q = 3$).
- **Cross-check:** `QiskitCircuitValidator` constructs an independent `QuantumCircuit`, computes `Statevector.from_instruction(qc)`, and verifies $F(\psi_{\text{NumPy}}, \psi_{\text{Qiskit}}) > 0.999999$ across all 4 Bell-measurement branches.

## 2. Digest-to-Pauli QDS Encoding
```text
input: document bytes D, secret K (256-bit), nonce N, length L
digest = SHA-256(D)
stream = HMAC-SHA256-CTR(key=K, msg=digest + ":" + N)
for i in 0..L-1:
    bit_i   = stream[2*i] & 1
    basis_i = [Z, X, Y][stream[2*i + 1] % 3]
    state_i = BASIS_STATES[basis_i][bit_i]
    teleport state_i through Bell pair |Phi+>
    apply Pauli recovery X^{m2} Z^{m1}
    measure in basis_i -> measured_bit_i
```
- **Time/Space:** $O(L)$ where $L \in [4, 64]$ qubits.

## 3. Intercept-Resend Attack Simulation
For each qubit selected with probability `intensity`, Eve chooses a uniformly random basis in $\{Z, X, Y\}$, performs a projective measurement, and re-sends the collapsed eigenstate. Because Eve picks the wrong basis $2/3$ of the time and flips Bob's outcome with probability $1/2$, full interception yields an expected $\text{QBER} \approx 33.3\%$.

## 4. Rule-Based Threat Classifier
Evaluated strictly in deterministic priority order:
1. `nonce_freshness` failed → `replay_attack` (High)
2. `sender_identity` failed → `impersonation_attack` (Critical)
3. `document_digest_integrity` failed → `message_tampering` (Critical)
4. `signature_commitment_match` failed → `signature_forgery` (Critical)
5. `QBER >= abort` or `fidelity < 0.75` → `channel_interception_or_noise` (High)
6. Elevated deviation / `p < alpha` → `suspicious_channel_deviation` (Medium)
7. Otherwise → `authentic` (None)
