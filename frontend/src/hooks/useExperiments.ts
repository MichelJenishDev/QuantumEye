import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { experimentService } from "@/services/experimentService";
import type { ExperimentCreatePayload } from "@/types/api";

export const EXPERIMENTS_QUERY_KEY = ["experiments"] as const;
export const ANALYTICS_OVERVIEW_QUERY_KEY = ["analytics", "overview"] as const;

export function useExperiments() {
  return useQuery({
    queryKey: EXPERIMENTS_QUERY_KEY,
    queryFn: () => experimentService.list(),
  });
}

export function useCreateExperiment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ExperimentCreatePayload) => experimentService.create(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: EXPERIMENTS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ANALYTICS_OVERVIEW_QUERY_KEY });
    },
  });
}

export function useDeleteExperiment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => experimentService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: EXPERIMENTS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ANALYTICS_OVERVIEW_QUERY_KEY });
    },
  });
}
