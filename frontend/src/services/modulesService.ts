import { apiClient } from "@/services/apiClient";
import type { ModuleStatus } from "@/types/api";

export const modulesService = {
  async getQuantumSimulationStatus(): Promise<ModuleStatus> {
    const { data } = await apiClient.get<ModuleStatus>("/quantum-simulation/status");
    return data;
  },

  async getQdsProtocolStatus(): Promise<ModuleStatus> {
    const { data } = await apiClient.get<ModuleStatus>("/qds-protocol/status");
    return data;
  },

  async getAttackSimulationStatus(): Promise<ModuleStatus> {
    const { data } = await apiClient.get<ModuleStatus>("/attack-simulation/status");
    return data;
  },

  async getThreatDetectionStatus(): Promise<ModuleStatus[]> {
    const { data } = await apiClient.get<ModuleStatus[]>("/threat-detection/status");
    return data;
  },
};
