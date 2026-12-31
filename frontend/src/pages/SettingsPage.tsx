import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useDatabaseHealth, useSystemHealth } from "@/hooks/useSystemHealth";
import { env } from "@/lib/env";
import { useAppStore } from "@/store/useAppStore";

export function SettingsPage() {
  const health = useSystemHealth();
  const dbHealth = useDatabaseHealth();
  const defaultQberAlert = useAppStore((s) => s.defaultQberAlert);
  const defaultAlpha = useAppStore((s) => s.defaultAlpha);
  const setDetectionDefaults = useAppStore((s) => s.setDetectionDefaults);
  const highContrast = useAppStore((s) => s.highContrast);
  const toggleHighContrast = useAppStore((s) => s.toggleHighContrast);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Environment & Diagnostics</h2>
        <p className="text-sm text-muted-foreground">
          Client runtime configuration, statistical threshold defaults, and backend connectivity checks.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Detection Threshold Defaults</CardTitle>
          <CardDescription>
            Customize default QBER abort threshold and binomial significance level (α) for Threat Detection.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 text-xs sm:grid-cols-3">
          <div className="space-y-1.5 rounded-md border border-border bg-background/60 p-3">
            <label className="flex justify-between text-muted-foreground">
              <span>QBER Alert Threshold</span>
              <span className="font-mono text-sky-400">{(defaultQberAlert * 100).toFixed(0)}%</span>
            </label>
            <input
              type="range"
              min={0.05}
              max={0.3}
              step={0.01}
              value={defaultQberAlert}
              onChange={(e) => setDetectionDefaults(Number(e.target.value), defaultAlpha)}
              className="w-full accent-sky-400"
            />
          </div>
          <div className="space-y-1.5 rounded-md border border-border bg-background/60 p-3">
            <label className="text-muted-foreground">Significance Level (α)</label>
            <input
              type="number"
              min={0.005}
              max={0.2}
              step={0.005}
              value={defaultAlpha}
              onChange={(e) => setDetectionDefaults(defaultQberAlert, Number(e.target.value))}
              className="w-full rounded border border-border bg-background px-2.5 py-1.5 font-mono text-foreground"
            />
          </div>
          <div className="flex items-center justify-between rounded-md border border-border bg-background/60 p-3">
            <div>
              <p className="text-muted-foreground">High Contrast Mode</p>
              <p className="mt-0.5 font-mono text-foreground">{highContrast ? "Enabled" : "Standard"}</p>
            </div>
            <button
              type="button"
              onClick={toggleHighContrast}
              className="rounded-lg border border-blue-500/30 bg-[#0d1c38] px-3 py-1.5 font-medium text-sky-300 hover:bg-blue-500/15"
            >
              Toggle
            </button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Frontend Configuration</CardTitle>
          <CardDescription>Loaded from Vite environment variables.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-md border border-border bg-background/60 p-3">
            <p className="text-muted-foreground">Application</p>
            <p className="mt-1 font-mono text-foreground">{env.appName}</p>
          </div>
          <div className="rounded-md border border-border bg-background/60 p-3">
            <p className="text-muted-foreground">Environment</p>
            <p className="mt-1 font-mono text-foreground">{env.appEnv}</p>
          </div>
          <div className="rounded-md border border-border bg-background/60 p-3">
            <p className="text-muted-foreground">API Base URL</p>
            <p className="mt-1 break-all font-mono text-foreground">{env.apiBaseUrl}</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Live Connectivity Probes</CardTitle>
          <CardDescription>Direct responses from FastAPI health endpoints.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-md border border-border bg-background/60 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono text-muted-foreground">GET /health</span>
              <Badge variant={health.data?.status === "ok" ? "success" : "destructive"}>
                {health.isLoading ? "checking" : (health.data?.status ?? "error")}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              Service: <span className="font-mono text-foreground">{health.data?.service ?? "—"}</span>
            </p>
            <p className="text-muted-foreground">
              Version: <span className="font-mono text-foreground">{health.data?.version ?? "—"}</span>
            </p>
          </div>

          <div className="space-y-2 rounded-md border border-border bg-background/60 p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono text-muted-foreground">GET /health/db</span>
              <Badge variant={dbHealth.data?.status === "connected" ? "success" : "destructive"}>
                {dbHealth.isLoading ? "checking" : (dbHealth.data?.status ?? "error")}
              </Badge>
            </div>
            <p className="text-muted-foreground">
              Dialect: <span className="font-mono text-foreground">{dbHealth.data?.dialect ?? "—"}</span>
            </p>
            <p className="text-muted-foreground">
              Detail: <span className="font-mono text-foreground">{dbHealth.data?.detail ?? "none"}</span>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
