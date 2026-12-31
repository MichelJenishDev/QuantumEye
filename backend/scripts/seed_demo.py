"""Seed real computed QuantumEye pipeline runs into local SQLite for demonstration.

Every single metric written to SQLite is genuinely computed by the NumPy, Qiskit,
and SciPy engines — zero hardcoded fake results.
"""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.database.session import SessionLocal, init_db
from app.modules.pipeline import PipelineOrchestrator


def main() -> None:
    init_db()
    db = SessionLocal()
    try:
        orchestrator = PipelineOrchestrator(db)
        # 1. Quantum simulation baseline validated by Qiskit
        orchestrator.run_quantum_simulation(
            actor_role="alice",
            experiment_name="Baseline 3-Qubit Teleportation",
            configuration={
                "circuit_type": "teleportation",
                "qubits": 3,
                "shots": 1024,
                "initial_state": "|+>",
                "measurement_basis": "X",
                "noise_level": 0.0,
                "seed": 42,
            },
        )
        # 2. Signed document verified cleanly
        signed = orchestrator.sign_document(
            title="QDS Research Charter v1.0",
            content_bytes=b"QuantumEye authentic digital signature charter document.",
            source_type="text",
            actor_role="alice",
            signature_bits=24,
            channel_noise=0.0,
            seed=101,
        )
        orchestrator.verify_document(
            document_id=signed["document_id"],
            content_bytes=b"QuantumEye authentic digital signature charter document.",
            actor_role="bob",
            attack_type="none",
            intensity=0.0,
            seed=101,
        )
        # 3. Real end-to-end runs covering clean + adversarial scenarios
        scenarios = [
            ("Authentic Transfer #1", "none", 0.0, 0.0, 10),
            ("Authentic Transfer #2", "none", 0.0, 0.0, 11),
            ("Low Channel Noise Check", "depolarizing_noise", 0.02, 0.06, 12),
            ("Intercept-Resend Probe", "intercept_resend", 0.0, 0.8, 13),
            ("Document Tampering Test", "message_tamper", 0.0, 0.5, 14),
            ("Replay Nonce Test", "replay_attack", 0.0, 0.5, 15),
            ("Signature Forgery Test", "signature_forgery", 0.0, 0.5, 16),
            ("Authentic Transfer #3", "none", 0.0, 0.0, 17),
            ("Impersonation Probe", "impersonation", 0.0, 0.8, 18),
        ]
        for name, attack, noise, intensity, seed in scenarios:
            orchestrator.run_full_pipeline(
                name=name,
                message=f"Payload for {name}",
                actor_role="eve" if attack != "none" else "alice",
                signature_bits=24,
                channel_noise=noise,
                attack_type=attack,
                intensity=intensity,
                seed=seed,
            )
        print("Seeded real QuantumEye pipeline runs successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
