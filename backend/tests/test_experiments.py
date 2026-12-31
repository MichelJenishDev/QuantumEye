"""Tests for Experiment Management persistence against SQLite."""

from fastapi.testclient import TestClient


def test_experiment_lifecycle_crud(client: TestClient) -> None:
    create_resp = client.post(
        "/api/v1/experiments",
        json={
            "name": "Baseline Channel Draft",
            "description": "Metadata placeholder awaiting protocol spec approval.",
            "protocol_spec_ref": "TBD-001",
            "tags": ["foundation", "draft"],
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    exp_id = created["id"]
    assert created["name"] == "Baseline Channel Draft"
    assert created["status"] == "draft"
    assert created["tags"] == ["foundation", "draft"]

    list_resp = client.get("/api/v1/experiments")
    assert list_resp.status_code == 200
    listed = list_resp.json()
    assert listed["total"] == 1
    assert listed["items"][0]["id"] == exp_id

    get_resp = client.get(f"/api/v1/experiments/{exp_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == exp_id

    overview_resp = client.get("/api/v1/analytics/overview")
    assert overview_resp.status_code == 200
    assert overview_resp.json()["total_experiments"] == 1

    del_resp = client.delete(f"/api/v1/experiments/{exp_id}")
    assert del_resp.status_code == 204

    missing_resp = client.get(f"/api/v1/experiments/{exp_id}")
    assert missing_resp.status_code == 404
    assert missing_resp.json()["error"]["code"] == "ENTITY_NOT_FOUND"


def test_experiment_validation_error_uses_central_envelope(client: TestClient) -> None:
    resp = client.post("/api/v1/experiments", json={"name": "ab"})
    assert resp.status_code == 422
    body = resp.json()
    assert body["error"]["code"] == "REQUEST_VALIDATION_ERROR"
