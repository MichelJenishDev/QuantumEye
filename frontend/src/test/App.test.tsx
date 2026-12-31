import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import { DashboardPage } from "@/pages/DashboardPage";
import { QdsProtocolPage } from "@/pages/QdsProtocolPage";
import { RoleSelectionPage } from "@/pages/RoleSelectionPage";
import { analyticsService } from "@/services/analyticsService";
import { healthService } from "@/services/healthService";
import { useAppStore } from "@/store/useAppStore";

vi.mock("@/services/healthService", () => ({
  healthService: {
    getSystemHealth: vi.fn(),
    getDatabaseHealth: vi.fn(),
  },
}));

vi.mock("@/services/analyticsService", () => ({
  analyticsService: {
    getOverview: vi.fn(),
  },
}));

describe("QuantumEye UI", () => {
  it("renders dashboard KPI cards, live analytics, and backend health", async () => {
    vi.mocked(healthService.getSystemHealth).mockResolvedValue({
      status: "ok",
      service: "QuantumEye API",
      version: "0.1.0",
      environment: "testing",
      api_prefix: "/api/v1",
      database_status: "connected",
      timestamp: "2026-12-30T00:00:00Z",
    });

    vi.mocked(analyticsService.getOverview).mockResolvedValue({
      total_experiments: 12,
      total_pipeline_runs: 11,
      total_signed_documents: 1,
      threats_detected: 6,
      detection_accuracy: 100.0,
      avg_response_ms: 8.5,
      security_score: 52.4,
      traffic_breakdown: [
        { label: "Normal Traffic", value: 40, color: "#22c55e" },
        { label: "Suspicious Activity", value: 0, color: "#2563eb" },
        { label: "Confirmed Threats", value: 60, color: "#f43f5e" },
      ],
      security_score_series: [
        { label: "#1", score: 100, qber: 0 },
        { label: "#2", score: 25, qber: 35 },
      ],
      threat_trends: [{ day: "Dec 30", total: 6, high: 6, medium: 0, low: 0 }],
      recent_activity: [
        {
          id: "a1",
          time: "08:45 PM",
          title: "Full Pipeline Run",
          subtitle: "Intercept-Resend Probe detected",
          severity: "warning",
        },
      ],
      latest_simulation: { qubits: 3, execution_time_ms: 4.2, state_fidelity: 1.0 },
      implemented_engines: 7,
      total_engines: 7,
      data_available: true,
      pipeline_stages: [],
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DashboardPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText("Total Experiments")).toBeInTheDocument();
    expect(await screen.findByText("12")).toBeInTheDocument();
    expect(screen.getAllByText("100.0%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Security Overview")).toBeInTheDocument();
    expect(screen.getByText("Threat Detection Trend")).toBeInTheDocument();
    expect(screen.getByText("Full Pipeline Run")).toBeInTheDocument();
    expect(screen.getByText("Top Attack Vectors")).toBeInTheDocument();
    expect(screen.getByText("Intercept-Resend")).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("Ready")).toBeInTheDocument();
    });
  });

  it("allows selecting and confirming a QDS participant role", () => {
    render(
      <MemoryRouter>
        <RoleSelectionPage />
      </MemoryRouter>,
    );

    expect(screen.getByText("Select Your Role")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Bob"));
    fireEvent.click(screen.getByRole("button", { name: /Confirm Role/i }));
    expect(useAppStore.getState().selectedRole).toBe("bob");
  });

  it("enforces Alice-only signing guard on QdsProtocolPage when role is Bob", () => {
    useAppStore.getState().setSelectedRole("bob");
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <QdsProtocolPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText(/Only Alice can sign documents/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sign with Teleportation QDS/i })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /Switch to Alice/i }));
    expect(useAppStore.getState().selectedRole).toBe("alice");
  });
});
