"""Pydantic schemas for quantum simulation, QDS, attack, detection, and audit APIs."""

from typing import Any, Literal

from pydantic import BaseModel, Field


class QuantumSimulationRequest(BaseModel):
    """Configuration for a NumPy + Qiskit cross-validated simulation run."""

    experiment_name: str | None = Field(default=None, max_length=160)
    circuit_type: Literal["teleportation", "bell_pair", "superposition"] = "teleportation"
    qubits: int = Field(default=3, ge=1, le=10)
    shots: int = Field(default=1024, ge=64, le=8192)
    initial_state: Literal["|0>", "|1>", "|+>", "|->", "|+i>", "|-i>"] = "|+>"
    measurement_basis: Literal["Z", "X", "Y"] = "X"
    noise_level: float = Field(default=0.0, ge=0.0, le=1.0)
    seed: int = Field(default=42, ge=0, le=1_000_000)


class QdsSignRequest(BaseModel):
    """Request to sign a text message or base64-encoded file via teleportation-based QDS."""

    title: str = Field(..., min_length=2, max_length=200)
    message: str | None = Field(default=None, max_length=100_000)
    file_base64: str | None = Field(
        default=None,
        max_length=7_000_000,
        description="Optional base64-encoded file bytes (max ~5 MB decoded).",
    )
    signature_bits: int = Field(default=16, ge=4, le=64)
    channel_noise: float = Field(default=0.0, ge=0.0, le=1.0)
    seed: int = Field(default=42, ge=0, le=1_000_000)


class QdsVerifyRequest(BaseModel):
    """Request to verify a presented message or file against a stored QDS signature."""

    document_id: str = Field(..., min_length=1, max_length=64)
    message: str | None = Field(default=None, max_length=100_000)
    file_base64: str | None = Field(default=None, max_length=7_000_000)
    attack_type: Literal[
        "none",
        "intercept_resend",
        "message_tamper",
        "signature_forgery",
        "replay_attack",
        "impersonation",
        "depolarizing_noise",
    ] = "none"
    intensity: float = Field(default=0.5, ge=0.0, le=1.0)
    simulate_replay: bool = False
    seed: int = Field(default=42, ge=0, le=1_000_000)


class FullPipelineRequest(BaseModel):
    """Request to execute the complete 6-stage QDS threat detection pipeline."""

    name: str = Field(default="QDS Pipeline Run", min_length=2, max_length=160)
    message: str = Field(default="Authorized quantum signature payload", min_length=1, max_length=50_000)
    signature_bits: int = Field(default=24, ge=4, le=64)
    channel_noise: float = Field(default=0.0, ge=0.0, le=1.0)
    attack_type: Literal[
        "none",
        "intercept_resend",
        "message_tamper",
        "signature_forgery",
        "replay_attack",
        "impersonation",
        "depolarizing_noise",
    ] = "none"
    intensity: float = Field(default=0.6, ge=0.0, le=1.0)
    qber_warning_threshold: float = Field(default=0.05, ge=0.01, le=0.5)
    qber_alert_threshold: float = Field(default=0.11, ge=0.02, le=0.5)
    significance_alpha: float = Field(default=0.05, ge=0.001, le=0.25)
    seed: int = Field(default=42, ge=0, le=1_000_000)


class BatchAttackRequest(BaseModel):
    """Request to run a multi-trial statistical stress test for an attack scenario."""

    name: str = Field(default="Batch Attack Stress Test", min_length=2, max_length=160)
    message: str = Field(default="Authorized quantum signature payload", min_length=1, max_length=50_000)
    signature_bits: int = Field(default=32, ge=4, le=64)
    channel_noise: float = Field(default=0.0, ge=0.0, le=1.0)
    attack_type: Literal[
        "none",
        "intercept_resend",
        "message_tamper",
        "signature_forgery",
        "replay_attack",
        "impersonation",
        "depolarizing_noise",
    ] = "intercept_resend"
    intensity: float = Field(default=0.6, ge=0.0, le=1.0)
    trials: int = Field(default=10, ge=2, le=50)
    significance_alpha: float = Field(default=0.05, ge=0.001, le=0.25)
    qber_alert_threshold: float = Field(default=0.11, ge=0.02, le=0.5)
    seed: int = Field(default=42, ge=0, le=1_000_000)


class SignedDocumentSummary(BaseModel):
    """Safe public representation of a signed document (never exposes signing secret)."""

    id: str
    title: str
    source_type: str
    content_sha256: str
    nonce: str
    commitment_token: str
    signature_bits: int
    signer_role: str
    verification_count: int
    last_status: str
    created_at: str


class AuditEntryResponse(BaseModel):
    """Public representation of a SHA-256 hash-chained audit entry."""

    id: str
    sequence: int
    event_type: str
    actor_role: str
    experiment_id: str | None
    severity: str
    summary: str
    payload: dict[str, Any]
    prev_hash: str
    entry_hash: str
    created_at: str
