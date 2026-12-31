"""Tests for root metadata and system/database health endpoints."""

from fastapi.testclient import TestClient


def test_root_endpoint(client: TestClient) -> None:
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["service"] == "QuantumEye API"
    assert data["health"] == "/api/v1/health"


def test_system_health_ok(client: TestClient) -> None:
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert "X-Request-ID" in response.headers
    data = response.json()
    assert data["status"] == "ok"
    assert data["database_status"] == "connected"
    assert data["api_prefix"] == "/api/v1"


def test_database_health_connected(client: TestClient) -> None:
    response = client.get("/api/v1/health/db")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "connected"
    assert data["dialect"] == "sqlite"
    assert data["detail"] is None
