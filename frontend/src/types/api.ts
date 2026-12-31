export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    module?: string | null;
    details?: Record<string, unknown>;
  };
  request_id?: string | null;
}

export interface HealthResponse {
  status: "ok" | "degraded";
  service: string;
  version: string;
  environment: string;
  api_prefix: string;
  database_status: "connected" | "unavailable";
  timestamp: string;
}

export interface DatabaseHealthResponse {
  status: "connected" | "unavailable";
  dialect: string;
  detail?: string | null;
  timestamp: string;
}

export interface ModuleStatus {
  stage: string;
  name: string;
  description: string;
  readiness: "operational" | "scaffolded" | "awaiting_specification";
  owner_boundary: string;
  planned_dependencies: string[];
  implemented: boolean;
  note: string;
}

export interface TrafficBreakdownItem {
  label: string;
  value: number;
  color: string;
}

export interface ScoreSeriesItem {
  label: string;
  score: number;
  qber: number;
}

export interface ThreatTrendItem {
  day: string;
  total: number;
  high: number;
  medium: number;
  low: number;
}

export interface RecentActivityItem {
  id: string;
  time: string;
  title: string;
  subtitle: string;
  severity: string;
}

export interface AnalyticsOverview {
  total_experiments: number;
  total_pipeline_runs: number;
  total_signed_documents: number;
  threats_detected: number;
  detection_accuracy: number;
  avg_response_ms: number;
  security_score: number;
  traffic_breakdown: TrafficBreakdownItem[];
  security_score_series: ScoreSeriesItem[];
  threat_trends: ThreatTrendItem[];
  recent_activity: RecentActivityItem[];
  latest_simulation: Record<string, unknown> | null;
  implemented_engines: number;
  total_engines: number;
  data_available: boolean;
  pipeline_stages: ModuleStatus[];
}

export interface Experiment {
  id: string;
  name: string;
  description: string | null;
  status: string;
  protocol_spec_ref: string | null;
  config: Record<string, unknown>;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ExperimentCreatePayload {
  name: string;
  description?: string;
  protocol_spec_ref?: string;
  tags?: string[];
  config?: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  offset: number;
  limit: number;
}

export interface QuantumSimulationRequest {
  experiment_name?: string;
  circuit_type: "teleportation" | "bell_pair" | "superposition";
  qubits: number;
  shots: number;
  initial_state: "|0>" | "|1>" | "|+>" | "|->" | "|+i>" | "|-i>";
  measurement_basis: "Z" | "X" | "Y";
  noise_level: number;
  seed: number;
}

export interface QiskitValidationReport {
  validator: string;
  circuit_depth: number;
  circuit_width: number;
  gate_counts: Record<string, number>;
  cross_check_fidelity: number;
  validated: boolean;
  circuit_diagram: string;
}

export interface QuantumSimulationResponse {
  experiment_id: string;
  result: {
    computation_mode: string;
    circuit_type: string;
    qubits: number;
    shots: number;
    seed: number;
    noise_level: number;
    initial_state: string;
    measurement_basis: string;
    counts: Record<string, number>;
    state_fidelity: number;
    purity: number;
    bloch_vector: { x: number; y: number; z: number };
    execution_time_ms: number;
    pipeline_elapsed_ms?: number;
    bell_outcome_counts?: Record<string, number>;
    bob_measurement_counts?: Record<string, number>;
    validation: QiskitValidationReport;
  };
}

export interface QubitRecord {
  index: number;
  basis: string;
  expected_bit: number;
  eigenstate: string;
  bell_m1: number;
  bell_m2: number;
  measured_bit: number;
  fidelity: number;
  p_zero: number;
  p_one: number;
  matched: boolean;
  intercepted_by_eve?: boolean;
  forged_correction?: boolean;
}

export interface SignedDocumentSummary {
  id: string;
  title: string;
  source_type: string;
  content_sha256: string;
  nonce: string;
  commitment_token: string;
  signature_bits: number;
  signer_role: string;
  verification_count: number;
  last_status: string;
  created_at: string;
}

export interface QdsSignPayload {
  title: string;
  message?: string;
  file_base64?: string;
  signature_bits: number;
  channel_noise: number;
  seed: number;
}

export interface QdsSignResponse {
  document_id: string;
  experiment_id: string;
  title: string;
  source_type: string;
  content_sha256: string;
  nonce: string;
  commitment_token: string;
  signature_bits: number;
  signer_role: string;
  mean_fidelity: number;
  qber: number;
  qubit_records: QubitRecord[];
  created_at: string;
}

export type AttackType =
  | "none"
  | "intercept_resend"
  | "message_tamper"
  | "signature_forgery"
  | "replay_attack"
  | "impersonation"
  | "depolarizing_noise";

export interface VerificationCheck {
  name: string;
  passed: boolean;
  observed: string | number;
  expected: string | number;
  detail: string;
}

export interface PipelineAnalysisResult {
  document_id?: string;
  title?: string;
  content_sha256: string;
  nonce: string;
  commitment_token: string;
  signature_bits: number;
  attack_type: AttackType;
  attack_intensity: number;
  affected_qubit_count: number;
  signature_valid: boolean;
  verification_checks: VerificationCheck[];
  failed_checks: string[];
  detection_method: string;
  total_samples: number;
  error_count: number;
  qber: number;
  mean_fidelity: number;
  baseline_error_rate: number;
  qber_warning_threshold: number;
  qber_alert_threshold: number;
  significance_alpha: number;
  binomial_p_value: number;
  chi_square_statistic: number;
  chi_square_p_value: number;
  wilson_ci_95: { low: number; high: number };
  hoeffding_upper_bound: number;
  anomaly_score: number;
  security_score: number;
  statistically_anomalous: boolean;
  threat_detected: boolean;
  threat_category: string;
  threat_label: string;
  severity: string;
  traffic_class: string;
  recommendation: string;
  classification_rationale: string[];
  basis_statistics: Record<
    string,
    { total: number; errors: number; qber: number; mean_fidelity: number }
  >;
  measured_distribution: { zeros: number; ones: number };
  qubit_records: QubitRecord[];
  execution_time_ms: number;
}

export interface PipelineAnalysisResponse {
  experiment_id: string;
  result: PipelineAnalysisResult;
}

export interface FullPipelineRequest {
  name: string;
  message: string;
  signature_bits: number;
  channel_noise: number;
  attack_type: AttackType;
  intensity: number;
  qber_warning_threshold?: number;
  qber_alert_threshold?: number;
  significance_alpha?: number;
  seed: number;
}

export interface BatchAttackRequest {
  name: string;
  message: string;
  signature_bits: number;
  channel_noise: number;
  attack_type: AttackType;
  intensity: number;
  trials: number;
  significance_alpha?: number;
  qber_alert_threshold?: number;
  seed: number;
}

export interface BatchTrialRow {
  trial: number;
  seed: number;
  qber: number;
  mean_fidelity: number;
  binomial_p_value: number;
  anomaly_score: number;
  security_score: number;
  threat_detected: boolean;
  threat_category: string;
  severity: string;
  verdict: "SAFE" | "UNDER_ATTACK";
  execution_time_ms: number;
}

export interface BatchAttackSummary {
  attack_type: AttackType;
  intensity: number;
  signature_bits: number;
  channel_noise: number;
  trials: number;
  detected_count: number;
  false_acceptance_count: number;
  detection_rate_pct: number;
  false_acceptance_rate_pct: number;
  mean_qber: number;
  mean_fidelity: number;
  confidence_level_pct: number;
  significance_alpha: number;
  qber_alert_threshold: number;
  total_execution_time_ms: number;
  avg_trial_ms: number;
  uses_ml: boolean;
  verdict: "SAFE" | "UNDER_ATTACK";
}

export interface BatchAttackResponse {
  experiment_id: string;
  summary: BatchAttackSummary;
  trials: BatchTrialRow[];
}

export interface AuditEntry {
  id: string;
  sequence: number;
  event_type: string;
  actor_role: string;
  experiment_id: string | null;
  severity: string;
  summary: string;
  payload: Record<string, unknown>;
  prev_hash: string;
  entry_hash: string;
  created_at: string;
}

export interface AuditVerifyResult {
  valid: boolean;
  checked_entries: number;
  total_entries: number;
  broken_at_sequence: number | null;
  head_hash?: string;
  reason?: string;
}
