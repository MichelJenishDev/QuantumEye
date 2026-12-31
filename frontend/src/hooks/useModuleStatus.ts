import { useQuery } from "@tanstack/react-query";

import { ANALYTICS_OVERVIEW_QUERY_KEY } from "@/hooks/useExperiments";
import { analyticsService } from "@/services/analyticsService";
import { modulesService } from "@/services/modulesService";

export function useAnalyticsOverview() {
  return useQuery({
    queryKey: ANALYTICS_OVERVIEW_QUERY_KEY,
    queryFn: analyticsService.getOverview,
  });
}

export function useQuantumSimulationStatus() {
  return useQuery({
    queryKey: ["module", "quantum-simulation"],
    queryFn: modulesService.getQuantumSimulationStatus,
  });
}

export function useQdsProtocolStatus() {
  return useQuery({
    queryKey: ["module", "qds-protocol"],
    queryFn: modulesService.getQdsProtocolStatus,
  });
}

export function useAttackSimulationStatus() {
  return useQuery({
    queryKey: ["module", "attack-simulation"],
    queryFn: modulesService.getAttackSimulationStatus,
  });
}

export function useThreatDetectionStatus() {
  return useQuery({
    queryKey: ["module", "threat-detection"],
    queryFn: modulesService.getThreatDetectionStatus,
  });
}
