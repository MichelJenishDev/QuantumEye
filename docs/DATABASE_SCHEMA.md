# Database Schema — QuantumEye (SQLite + SQLAlchemy 2.x)

SQLite runs with `PRAGMA journal_mode=WAL;` and `PRAGMA foreign_keys=ON;`.

## Tables

1. **`experiments`**
   - `id` (PK, UUID str), `name`, `description`, `status`, `protocol_spec_ref`, `config_json`, `tags_json`, `created_at`, `updated_at`.
2. **`pipeline_runs`**
   - `id` (PK), `experiment_id` (FK → `experiments.id` CASCADE), `stage`, `status`, `summary_json`, `error_message`, `created_at`.
3. **`signed_documents`**
   - `id` (PK), `title`, `source_type` (`text`|`file`), `content_sha256`, `nonce` (UNIQUE), `commitment_token`, `signing_secret_hex` (**internal only — never exposed via API**), `signature_bits`, `signer_role`, `verification_count`, `last_status`, `transcript_json`, `created_at`.
4. **`audit_logs`**
   - `id` (PK), `sequence` (UNIQUE monotonic integer), `event_type`, `actor_role`, `experiment_id`, `severity`, `summary`, `payload_json`, `prev_hash`, `entry_hash` (UNIQUE SHA-256), `created_at`.
