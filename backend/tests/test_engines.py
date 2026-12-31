"""Independent unit tests for all 6 pure-Python QuantumEye domain engines."""

import pytest

from app.core.math_models.contracts import PipelineStage, StageArtifact
from app.modules.attack_simulation import AttackSimulationService
from app.modules.protocol_verification import ProtocolVerificationService
from app.modules.qds_protocol import QdsProtocolService
from app.modules.quantum_simulation import QuantumSimulationService
from app.modules.statistical_detection import StatisticalDetectionService
from app.modules.threat_classification import ThreatClassificationService


def test_quantum_simulation_teleportation_cross_validated_by_qiskit() -> None:
    svc = QuantumSimulationService()
    artifact = svc.run_simulation(
        "exp-qsim",
        {
            "circuit_type": "teleportation",
            "qubits": 3,
            "shots": 256,
            "initial_state": "|+i>",
            "measurement_basis": "Y",
            "noise_level": 0.0,
            "seed": 7,
        },
    )
    assert artifact.payload["state_fidelity"] == pytest.approx(1.0, abs=1e-5)
    validation = artifact.metadata["validation"]
    assert validation["validator"] == "qiskit_statevector"
    assert validation["validated"] is True
    assert validation["cross_check_fidelity"] == pytest.approx(1.0, abs=1e-6)


@pytest.mark.parametrize("circuit_type", ["bell_pair", "superposition"])
def test_quantum_simulation_other_circuits(circuit_type: str) -> None:
    svc = QuantumSimulationService()
    artifact = svc.run_simulation(
        "exp-qsim",
        {"circuit_type": circuit_type, "shots": 128, "initial_state": "|+>", "measurement_basis": "X"},
    )
    assert artifact.metadata["validation"]["validated"] is True
    assert artifact.payload["execution_time_ms"] >= 0.0


def test_full_pipeline_authentic_baseline_passes() -> None:
    sim = QuantumSimulationService().run_simulation(
        "exp-auth", {"circuit_type": "teleportation", "shots": 128, "seed": 42}
    )
    qds = QdsProtocolService().execute(
        "exp-auth",
        sim,
        {"message": "Contract #42 approved", "signature_bits": 24, "channel_noise": 0.0, "seed": 42},
    )
    atk = AttackSimulationService().simulate_attack(
        "exp-auth", qds, {"attack_type": "none", "intensity": 0.0, "seed": 42}
    )
    ver = ProtocolVerificationService().verify_protocol("exp-auth", atk, {})
    det = StatisticalDetectionService().run_detection("exp-auth", ver, {})
    cls = ThreatClassificationService().classify_threats("exp-auth", det, {})

    assert ver.payload["signature_valid"] is True
    assert det.payload["qber"] == 0.0
    assert det.payload["statistically_anomalous"] is False
    assert det.metadata["uses_ml"] is False
    assert cls.payload["threat_detected"] is False
    assert cls.payload["threat_category"] == "authentic"
    assert cls.payload["traffic_class"] == "normal"


@pytest.mark.parametrize(
    "attack_type,expected_category,expected_traffic",
    [
        ("intercept_resend", "channel_interception_or_noise", "confirmed_threat"),
        ("message_tamper", "message_tampering", "confirmed_threat"),
        ("signature_forgery", "signature_forgery", "confirmed_threat"),
        ("replay_attack", "replay_attack", "confirmed_threat"),
        ("impersonation", "impersonation_attack", "confirmed_threat"),
        ("depolarizing_noise", "channel_interception_or_noise", "confirmed_threat"),
    ],
)
def test_full_pipeline_detects_all_attack_scenarios(
    attack_type: str,
    expected_category: str,
    expected_traffic: str,
) -> None:
    base_sim = StageArtifact(
        stage=PipelineStage.QUANTUM_SIMULATION,
        experiment_id="exp-atk",
        payload={"seed": 99, "noise_level": 0.0},
    )
    qds = QdsProtocolService().execute(
        "exp-atk",
        base_sim,
        {"message": "Sensitive Transfer Order", "signature_bits": 48, "seed": 99},
    )
    atk = AttackSimulationService().simulate_attack(
        "exp-atk", qds, {"attack_type": attack_type, "intensity": 0.85, "seed": 99}
    )
    ver = ProtocolVerificationService().verify_protocol("exp-atk", atk, {})
    det = StatisticalDetectionService().run_detection("exp-atk", ver, {})
    cls = ThreatClassificationService().classify_threats("exp-atk", det, {})

    assert ver.payload["signature_valid"] is False
    assert det.payload["statistically_anomalous"] is True
    assert cls.payload["threat_detected"] is True
    assert cls.payload["threat_category"] == expected_category
    assert cls.payload["traffic_class"] == expected_traffic
