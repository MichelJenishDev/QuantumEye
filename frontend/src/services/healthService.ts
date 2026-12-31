import { apiClient } from "@/services/apiClient";
import type { DatabaseHealthResponse, HealthResponse } from "@/types/api";

export const healthService = {
  async getSystemHealth(): Promise<HealthResponse> {
    const { data } = await apiClient.get<HealthResponse>("/health");
    return data;
  },

  async getDatabaseHealth(): Promise<DatabaseHealthResponse> {
    const { data } = await apiClient.get<DatabaseHealthResponse>("/health/db");
    return data;
  },
};
