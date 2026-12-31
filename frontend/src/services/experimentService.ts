import { apiClient } from "@/services/apiClient";
import type {
  Experiment,
  ExperimentCreatePayload,
  PaginatedResponse,
} from "@/types/api";

export const experimentService = {
  async list(offset = 0, limit = 50): Promise<PaginatedResponse<Experiment>> {
    const { data } = await apiClient.get<PaginatedResponse<Experiment>>("/experiments", {
      params: { offset, limit },
    });
    return data;
  },

  async create(payload: ExperimentCreatePayload): Promise<Experiment> {
    const { data } = await apiClient.post<Experiment>("/experiments", payload);
    return data;
  },

  async remove(experimentId: string): Promise<void> {
    await apiClient.delete(`/experiments/${experimentId}`);
  },
};
