# Project Limitations & Research Scope — QuantumEye

1. **Classical CPU Simulation:** NumPy and Qiskit `Statevector` emulate quantum states mathematically on classical hardware. No physical photons, optical fibers, or live IBM Quantum QPUs are invoked.
2. **Simulation Scale Cap:** Single-run statevector width is capped at 10 qubits (`MAX_SIM_QUBITS = 10`) to keep local CPU execution instantaneous.
3. **Not a Post-Quantum PKI Standard:** While demonstrating physics-inspired QDS verification principles, this research prototype is **not** a substitute for standardized post-quantum signatures such as NIST FIPS 204 (ML-DSA) or FIPS 205 (SLH-DSA).
4. **Role Context vs. Full Authentication:** Role switching (`Alice`, `Bob`, `Eve`) provides interactive workspace attribution via `X-QuantumEye-Role` rather than full multi-user OAuth/JWT authentication.
5. **Database Migrations:** Tables initialize via `Base.metadata.create_all()`; adopting Alembic is recommended for production schema evolution.
