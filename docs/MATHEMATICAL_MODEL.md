# Mathematical Model — QuantumEye

## 1. Single-Qubit Pauli Eigenstates
The simulator operates over the six eigenstates of the Pauli matrices $X, Y, Z$:
- $Z$-basis: $|0\rangle = [1, 0]^T$, $|1\rangle = [0, 1]^T$
- $X$-basis: $|+\rangle = \frac{1}{\sqrt{2}}[1, 1]^T$, $|-\rangle = \frac{1}{\sqrt{2}}[1, -1]^T$
- $Y$-basis: $|+i\rangle = \frac{1}{\sqrt{2}}[1, i]^T$, $|-i\rangle = \frac{1}{\sqrt{2}}[1, -i]^T$

## 2. Three-Qubit Quantum Teleportation
Given message qubit $|\psi\rangle_{q_0}$ and Bell pair $|\Phi^+\rangle_{q_1 q_2} = \frac{|00\rangle + |11\rangle}{\sqrt{2}}$:
1. Apply $\text{CNOT}(q_0 \to q_1)$ followed by $H(q_0)$.
2. Measure $(q_0, q_1)$ yielding classical bits $(m_1, m_2) \in \{0,1\}^2$ with Born probability $P(m_1, m_2) = \|\langle m_1 m_2 | \Psi \rangle\|^2$.
3. Bob applies the Pauli recovery operator $X^{m_2} Z^{m_1}$ to $q_2$, recovering $|\psi\rangle$ identically in the noiseless case.

## 3. State Fidelity, Purity & Bloch Vector
- Pure-state fidelity: $F(|\psi\rangle, |\phi\rangle) = |\langle\psi|\phi\rangle|^2 \in [0, 1]$.
- Mixed-state fidelity to target pure state: $F(\rho, |\psi\rangle\langle\psi|) = \langle\psi|\rho|\psi\rangle$.
- Purity: $\gamma = \operatorname{Tr}(\rho^2) \in [1/2, 1]$.
- Bloch coordinates: $(x, y, z) = (\operatorname{Tr}(\rho X), \operatorname{Tr}(\rho Y), \operatorname{Tr}(\rho Z))$.

## 4. Depolarizing Noise Channel
$$\mathcal{E}(\rho) = (1 - p)\rho + \frac{p}{3}(X\rho X + Y\rho Y + Z\rho Z), \quad p \in [0, 1]$$

## 5. Non-ML Statistical Detection Model
Given $n$ transmitted QDS qubits with $k$ bit mismatches:
- **Quantum Bit Error Rate:** $\text{QBER} = \frac{k}{n}$
- **Exact One-Sided Binomial Test:** $H_0: p \le p_0$ vs. $H_1: p > p_0$ (default baseline $p_0 = 0.02$, significance $\alpha = 0.05$).
- **Chi-Square Goodness-of-Fit:** $\chi^2 = \sum_{b \in \{0,1\}} \frac{(O_b - n/2)^2}{n/2}$.
- **Wilson 95% Confidence Interval:** $\frac{\hat{p} + z^2/2n \pm z\sqrt{(\hat{p}(1-\hat{p}) + z^2/4n)/n}}{1 + z^2/n}$ ($z = 1.959964$).
- **Hoeffding Upper Bound:** $P(\text{QBER} - p_0 \ge \epsilon) \le \exp(-2n\epsilon^2)$.
- **Audit Hash Chain:** $H_i = \text{SHA-256}(\text{canonical}(seq_i, event_i, role_i, summary_i, payload_i, H_{i-1}))$, with genesis $H_0 = 0^{64}$.
