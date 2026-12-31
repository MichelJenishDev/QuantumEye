import { apiClient } from "@/services/apiClient";
import type {
  AuditEntry,
  AuditVerifyResult,
  BatchAttackRequest,
  BatchAttackResponse,
  FullPipelineRequest,
  ModuleStatus,
  PipelineAnalysisResponse,
  QdsSignPayload,
  QdsSignResponse,
  QuantumSimulationRequest,
  QuantumSimulationResponse,
  SignedDocumentSummary,
} from "@/types/api";

export const quantumService = {
  async runSimulation(payload: QuantumSimulationRequest): Promise<QuantumSimulationResponse> {
    const { data } = await apiClient.post<QuantumSimulationResponse>(
      "/quantum-simulation/simulate",
      payload,
    );
    return data;
  },

  async listSignedDocuments(): Promise<SignedDocumentSummary[]> {
    const { data } = await apiClient.get<SignedDocumentSummary[]>("/qds-protocol/documents");
    return data;
  },

  async signDocument(payload: QdsSignPayload): Promise<QdsSignResponse> {
    const { data } = await apiClient.post<QdsSignResponse>("/qds-protocol/sign", payload);
    return data;
  },

  async verifyDocument(payload: {
    document_id: string;
    message?: string;
    file_base64?: string;
    attack_type: FullPipelineRequest["attack_type"];
    intensity: number;
    simulate_replay: boolean;
    seed: number;
  }): Promise<PipelineAnalysisResponse> {
    const { data } = await apiClient.post<PipelineAnalysisResponse>(
      "/qds-protocol/verify",
      payload,
    );
    return data;
  },

  async runFullAnalysis(payload: FullPipelineRequest): Promise<PipelineAnalysisResponse> {
    const { data } = await apiClient.post<PipelineAnalysisResponse>(
      "/threat-detection/analyze",
      payload,
    );
    return data;
  },

  async runBatchAttack(payload: BatchAttackRequest): Promise<BatchAttackResponse> {
    const { data } = await apiClient.post<BatchAttackResponse>(
      "/attack-simulation/batch",
      payload,
    );
    return data;
  },

  async listAuditLogs(limit = 50): Promise<AuditEntry[]> {
    const { data } = await apiClient.get<AuditEntry[]>("/audit", { params: { limit } });
    return data;
  },

  async verifyAuditChain(): Promise<AuditVerifyResult> {
    const { data } = await apiClient.get<AuditVerifyResult>("/audit/verify");
    return data;
  },

  async getReportJson(): Promise<{ total: number; records: Array<Record<string, unknown>> }> {
    const { data } = await apiClient.get("/analytics/reports/json");
    return data;
  },

  async getStatuses(): Promise<ModuleStatus[]> {
    const [q, qds, atk, td] = await Promise.all([
      apiClient.get<ModuleStatus>("/quantum-simulation/status"),
      apiClient.get<ModuleStatus>("/qds-protocol/status"),
      apiClient.get<ModuleStatus>("/attack-simulation/status"),
      apiClient.get<ModuleStatus[]>("/threat-detection/status"),
    ]);
    return [q.data, qds.data, atk.data, ...td.data];
  },
};
