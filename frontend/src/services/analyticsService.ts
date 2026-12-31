import { apiClient } from "@/services/apiClient";
import type { AnalyticsOverview } from "@/types/api";

export const analyticsService = {
  async getOverview(): Promise<AnalyticsOverview> {
    const { data } = await apiClient.get<AnalyticsOverview>("/analytics/overview");
    return data;
  },
};
