import { Suspense, lazy } from "react";
import { createBrowserRouter } from "react-router-dom";

import { AppShell } from "@/components/layout/AppShell";

const AnalyticsPage = lazy(() =>
  import("@/pages/AnalyticsPage").then((m) => ({ default: m.AnalyticsPage })),
);
const AttackSimulationPage = lazy(() =>
  import("@/pages/AttackSimulationPage").then((m) => ({ default: m.AttackSimulationPage })),
);
const DashboardPage = lazy(() =>
  import("@/pages/DashboardPage").then((m) => ({ default: m.DashboardPage })),
);
const ExperimentsPage = lazy(() =>
  import("@/pages/ExperimentsPage").then((m) => ({ default: m.ExperimentsPage })),
);
const NotFoundPage = lazy(() =>
  import("@/pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })),
);
const QdsProtocolPage = lazy(() =>
  import("@/pages/QdsProtocolPage").then((m) => ({ default: m.QdsProtocolPage })),
);
const QuantumSimulationPage = lazy(() =>
  import("@/pages/QuantumSimulationPage").then((m) => ({ default: m.QuantumSimulationPage })),
);
const ReportsPage = lazy(() =>
  import("@/pages/ReportsPage").then((m) => ({ default: m.ReportsPage })),
);
const RoleSelectionPage = lazy(() =>
  import("@/pages/RoleSelectionPage").then((m) => ({ default: m.RoleSelectionPage })),
);
const SettingsPage = lazy(() =>
  import("@/pages/SettingsPage").then((m) => ({ default: m.SettingsPage })),
);
const ThreatDetectionPage = lazy(() =>
  import("@/pages/ThreatDetectionPage").then((m) => ({ default: m.ThreatDetectionPage })),
);

function withSuspense(node: React.ReactNode) {
  return (
    <Suspense
      fallback={
        <div className="flex h-48 items-center justify-center text-xs text-slate-400">
          Loading module…
        </div>
      }
    >
      {node}
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    path: "/roles",
    element: withSuspense(<RoleSelectionPage />),
  },
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: withSuspense(<DashboardPage />) },
      { path: "quantum-simulation", element: withSuspense(<QuantumSimulationPage />) },
      { path: "qds-protocol", element: withSuspense(<QdsProtocolPage />) },
      { path: "attack-simulation", element: withSuspense(<AttackSimulationPage />) },
      { path: "threat-detection", element: withSuspense(<ThreatDetectionPage />) },
      { path: "experiments", element: withSuspense(<ExperimentsPage />) },
      { path: "analytics", element: withSuspense(<AnalyticsPage />) },
      { path: "reports", element: withSuspense(<ReportsPage />) },
      { path: "settings", element: withSuspense(<SettingsPage />) },
      { path: "*", element: withSuspense(<NotFoundPage />) },
    ],
  },
]);
