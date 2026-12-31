"""Integration tests for operational QuantumEye API endpoints & security guarantees."""

import base64

from fastapi.testclient import TestClient


def test_engine_status_endpoints_report_operational(client: TestClient) -> None:
    for path, expected_stage in [
        ("/api/v1/quantum-simulation/status", "quantum_simulation"),
        ("/api/v1/qds-protocol/status", "qds_protocol"),
        ("/api/v1/attack-simulation/status", "attack_simulation"),
    ]:
        resp = client.get(path)
        assert resp.status_code == 200
        data = resp.json()
        assert data["stage"] == expected_stage
        assert data["implemented"] is True
        assert data["readiness"] == "operational"

    td_resp = client.get("/api/v1/threat-detection/status")
    assert td_resp.status_code == 200
    items = td_resp.json()
    assert [i["stage"] for i in items] == [
        "protocol_verification",
        "statistical_detection",
        "threat_classification",
    ]
    assert all(i["implemented"] is True for i in items)


def test_quantum_simulation_endpoint_validates_with_qiskit(client: TestClient) -> None:
    resp = client.post(
        "/api/v1/quantum-simulation/simulate",
        headers={"X-QuantumEye-Role": "alice"},
        json={
            "experiment_name": "Teleportation Baseline",
            "circuit_type": "teleportation",
            "qubits": 3,
            "shots": 128,
            "initial_state": "|+>",
            "measurement_basis": "X",
            "noise_level": 0.0,
            "seed": 11,
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["result"]["validation"]["validated"] is True
    assert body["result"]["state_fidelity"] >= 0.999


def test_qds_sign_verify_tamper_replay_and_secret_hygiene(client: TestClient) -> None:
    original = "Wire transfer authorization: Invoice #2026-091"
    sign_resp = client.post(
        "/api/v1/qds-protocol/sign",
        headers={"X-QuantumEye-Role": "alice"},
        json={
            "title": "Invoice 2026-091",
            "message": original,
            "signature_bits": 24,
            "channel_noise": 0.0,
            "seed": 21,
        },
    )
    assert sign_resp.status_code == 200
    signed = sign_resp.json()
    assert "signing_secret_hex" not in signed
    doc_id = signed["document_id"]

    # Document list must also never expose private signing secret
    docs_resp = client.get("/api/v1/qds-protocol/documents")
    assert docs_resp.status_code == 200
    assert "signing_secret_hex" not in docs_resp.text

    # 1. Authentic verification passes
    ok_resp = client.post(
        "/api/v1/qds-protocol/verify",
        headers={"X-QuantumEye-Role": "bob"},
        json={"document_id": doc_id, "message": original, "attack_type": "none"},
    )
    assert ok_resp.status_code == 200
    assert ok_resp.json()["result"]["signature_valid"] is True
    assert ok_resp.json()["result"]["threat_detected"] is False

    # 2. Tampered document is caught immediately via SHA-256 mismatch
    tamper_resp = client.post(
        "/api/v1/qds-protocol/verify",
        headers={"X-QuantumEye-Role": "eve"},
        json={
            "document_id": doc_id,
            "message": original + " (altered)",
            "attack_type": "none",
        },
    )
    assert tamper_resp.status_code == 200
    assert tamper_resp.json()["result"]["signature_valid"] is False
    assert tamper_resp.json()["result"]["threat_category"] == "message_tampering"

    # 3. Replay attack is caught via nonce freshness check
    replay_resp = client.post(
        "/api/v1/qds-protocol/verify",
        headers={"X-QuantumEye-Role": "eve"},
        json={"document_id": doc_id, "message": original, "simulate_replay": True},
    )
    assert replay_resp.status_code == 200
    assert replay_resp.json()["result"]["signature_valid"] is False
    assert replay_resp.json()["result"]["threat_category"] == "replay_attack"

    # 4. File upload (base64) works cleanly
    encoded = base64.b64encode(b"Binary contract bytes 12345").decode("ascii")
    file_sign = client.post(
        "/api/v1/qds-protocol/sign",
        headers={"X-QuantumEye-Role": "alice"},
        json={"title": "Contract.bin", "file_base64": encoded, "signature_bits": 16},
    )
    assert file_sign.status_code == 200
    assert file_sign.json()["source_type"] == "file"


def test_full_pipeline_audit_chain_and_exports(client: TestClient) -> None:
    resp = client.post(
        "/api/v1/threat-detection/analyze",
        headers={"X-QuantumEye-Role": "eve"},
        json={
            "name": "Intercept-Resend Test",
            "message": "Critical firmware release manifest",
            "signature_bits": 32,
            "attack_type": "intercept_resend",
            "intensity": 0.9,
            "seed": 55,
        },
    )
    assert resp.status_code == 200
    res = resp.json()["result"]
    assert res["threat_detected"] is True
    assert res["detection_method"] == "statistical_non_ml"

    # Verify live analytics reflect the run
    overview = client.get("/api/v1/analytics/overview").json()
    assert overview["total_pipeline_runs"] >= 1
    assert overview["threats_detected"] >= 1
    assert overview["implemented_engines"] == 7
    assert overview["data_available"] is True

    # Verify SHA-256 hash-chained audit log integrity
    verify_resp = client.get("/api/v1/audit/verify").json()
    assert verify_resp["valid"] is True
    assert verify_resp["total_entries"] >= 1

    # Verify CSV & JSON exports work
    csv_resp = client.get("/api/v1/analytics/reports/csv")
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]
    assert "experiment_name" in csv_resp.text

    json_resp = client.get("/api/v1/analytics/reports/json")
    assert json_resp.status_code == 200
    assert json_resp.json()["total"] >= 1


def test_automatic_replay_rbac_and_bell_noise_physics(client: TestClient) -> None:
    # 1. RBAC: Eve, Bob, and missing header cannot sign documents (403 Forbidden)
    for blocked_role in ("eve", "bob"):
        forbid = client.post(
            "/api/v1/qds-protocol/sign",
            headers={"X-QuantumEye-Role": blocked_role},
            json={"title": "Unauthorized Sign", "message": "Should fail", "signature_bits": 16},
        )
        assert forbid.status_code == 403
        assert forbid.json()["error"]["code"] == "FORBIDDEN_ROLE"

    no_hdr = client.post(
        "/api/v1/qds-protocol/sign",
        json={"title": "Missing Header", "message": "Should fail", "signature_bits": 16},
    )
    assert no_hdr.status_code == 403
    assert no_hdr.json()["error"]["code"] == "FORBIDDEN_ROLE"

    # 2. Automatic one-time nonce replay detection without simulate_replay flag
    msg = "One-time QDS contract #99"
    signed = client.post(
        "/api/v1/qds-protocol/sign",
        headers={"X-QuantumEye-Role": "alice"},
        json={"title": "Nonce Test", "message": msg, "signature_bits": 16, "seed": 7},
    ).json()
    doc_id = signed["document_id"]

    first_verify = client.post(
        "/api/v1/qds-protocol/verify",
        headers={"X-QuantumEye-Role": "bob"},
        json={"document_id": doc_id, "message": msg, "attack_type": "none"},
    )
    assert first_verify.status_code == 200
    assert first_verify.json()["result"]["signature_valid"] is True

    second_verify = client.post(
        "/api/v1/qds-protocol/verify",
        headers={"X-QuantumEye-Role": "bob"},
        json={"document_id": doc_id, "message": msg, "attack_type": "intercept_resend"},
    )
    assert second_verify.status_code == 200
    assert second_verify.json()["result"]["signature_valid"] is False
    assert second_verify.json()["result"]["threat_category"] == "replay_attack"

    # 3. Bell pair depolarizing noise must produce mixed 01/10 counts, accurate qubits=2,
    #    and label Qiskit validation scope honestly as ideal_noiseless_statevector
    bell_resp = client.post(
        "/api/v1/quantum-simulation/simulate",
        json={
            "circuit_type": "bell_pair",
            "qubits": 3,
            "shots": 1024,
            "noise_level": 0.8,
            "seed": 19,
        },
    )
    assert bell_resp.status_code == 200
    bell = bell_resp.json()["result"]
    assert bell["qubits"] == 2
    assert bell["counts"]["01"] + bell["counts"]["10"] > 0
    assert bell["validation"]["validation_scope"] == "ideal_noiseless_statevector"
    assert bell["validation"]["noise_applied"] is True

    # 4. Superposition depolarizing noise must contract Bloch vector toward 0 without inverting
    sup_resp = client.post(
        "/api/v1/quantum-simulation/simulate",
        json={
            "circuit_type": "superposition",
            "initial_state": "|0>",
            "measurement_basis": "Z",
            "shots": 512,
            "noise_level": 0.8,
            "seed": 10,
        },
    )
    assert sup_resp.status_code == 200
    assert sup_resp.json()["result"]["bloch_vector"]["z"] >= 0.0

    # 5. Analytics pipeline_stages must report implemented=True
    overview = client.get("/api/v1/analytics/overview").json()
    assert all(stage["implemented"] is True for stage in overview["pipeline_stages"])


def test_batch_attack_stress_test_endpoint(client: TestClient) -> None:
    resp = client.post(
        "/api/v1/attack-simulation/batch",
        headers={"X-QuantumEye-Role": "eve"},
        json={
            "name": "Batch Intercept Test",
            "message": "High-value payload",
            "signature_bits": 32,
            "attack_type": "intercept_resend",
            "intensity": 0.9,
            "trials": 5,
            "seed": 100,
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert len(body["trials"]) == 5
    assert body["summary"]["trials"] == 5
    assert body["summary"]["uses_ml"] is False
    assert body["summary"]["detection_rate_pct"] >= 80.0
    assert body["summary"]["verdict"] == "UNDER_ATTACK"


def test_analytics_overview_reports_live_zero_state(client: TestClient) -> None:
    response = client.get("/api/v1/analytics/overview")
    assert response.status_code == 200
    data = response.json()
    assert data["total_experiments"] == 0
    assert data["total_pipeline_runs"] == 0
    assert data["implemented_engines"] == 7
    assert data["total_engines"] == 7
    assert data["data_available"] is False
    assert len(data["pipeline_stages"]) == 7
