import { useQuery } from "@tanstack/react-query";

import { healthService } from "@/services/healthService";

export const HEALTH_QUERY_KEY = ["system", "health"] as const;
export const DB_HEALTH_QUERY_KEY = ["system", "health", "db"] as const;

export function useSystemHealth() {
  return useQuery({
    queryKey: HEALTH_QUERY_KEY,
    queryFn: healthService.getSystemHealth,
    refetchInterval: 30_000,
    retry: 1,
  });
}

export function useDatabaseHealth() {
  return useQuery({
    queryKey: DB_HEALTH_QUERY_KEY,
    queryFn: healthService.getDatabaseHealth,
    retry: 1,
  });
}
