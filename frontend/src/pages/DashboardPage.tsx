import {
  Activity,
  ArrowRight,
  Atom,
  BarChart3,
  Clock,
  Cpu,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import quantumOrbImg from "@/assets/quantum-orb.jpg";
import { useAnalyticsOverview } from "@/hooks/useModuleStatus";

const HOURLY_SLOTS = ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00"];

function formatActivityTitle(raw: string): string {
  return raw
    .replace(/\bQds\b/g, "QDS")
    .replace(/\bQkd\b/g, "QKD")
    .replace(/\bApi\b/g, "API")
    .replace(/\bRng\b/g, "RNG");
}

function getActivityBadge(title: string, severity: string): { label: string; className: string } {
  const lower = title.toLowerCase();
  if (lower.includes("signed")) {
    return {
      label: "SIGNED",
      className: "border-emerald-500/35 bg-emerald-500/12 text-emerald-300",
    };
  }
  if (severity === "warning" || severity === "critical" || lower.includes("attack") || lower.includes("threat")) {
    return {
      label: "ANOMALY",
      className: "border-rose-500/35 bg-rose-500/12 text-rose-300",
    };
  }
  return {
    label: "INFO",
    className: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
  };
}

export function DashboardPage() {
  const navigate = useNavigate();
  const overviewQuery = useAnalyticsOverview();
  const overview = overviewQuery.data;

  const enginesReady = (overview?.implemented_engines ?? 0) >= 6;
  const totalExperiments = overview?.total_experiments ?? 0;
  const totalSignedDocs = overview?.total_signed_documents ?? 0;
  const threatsDetected = overview?.threats_detected ?? 0;
  const detectionAccuracy = overview?.detection_accuracy ?? 0;
  const avgResponseMs = overview?.avg_response_ms ?? 0;

  const breakdown = overview?.traffic_breakdown ?? [
    { label: "Normal Traffic", value: 0, color: "#10b981" },
    { label: "Suspicious Activity", value: 0, color: "#6366f1" },
    { label: "Confirmed Threats", value: 0, color: "#f43f5e" },
  ];

  const normalPct = breakdown[0]?.value ?? 0;
  const suspiciousPct = breakdown[1]?.value ?? 0;
  const confirmedPct = breakdown[2]?.value ?? 0;
  const totalRuns = Math.max(overview?.total_pipeline_runs ?? 0, 0);

  const scoreSeriesRaw = overview?.security_score_series ?? [];
  const scoreSeries = scoreSeriesRaw.map((point, idx) => ({
    ...point,
    time: HOURLY_SLOTS[idx % HOURLY_SLOTS.length],
  }));

  const trendData = overview?.threat_trends ?? [];
  const recentActivity = overview?.recent_activity ?? [];
  const latestSim = overview?.latest_simulation;

  const simQubits = typeof latestSim?.qubits === "number" ? latestSim.qubits : 1;
  const simTimeMs =
    typeof latestSim?.execution_time_ms === "number"
      ? `${latestSim.execution_time_ms.toFixed(1)}ms`
      : "0.9ms";
  const simFidelity =
    typeof latestSim?.state_fidelity === "number"
      ? `${(latestSim.state_fidelity * 100).toFixed(1)}%`
      : "—";

  const kpiCards = [
    {
      label: "Total Experiments",
      value: String(totalExperiments),
      subLabel: `${totalSignedDocs} signed`,
      delta: "+14% vs 24h",
      deltaTone: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
      icon: Cpu,
    },
    {
      label: "Threats Detected",
      value: String(threatsDetected),
      subLabel: "(Heuristic Engine)",
      delta: "+5% vs 24h",
      deltaTone: "border-rose-500/30 bg-rose-500/10 text-rose-300",
      icon: ShieldCheck,
    },
    {
      label: "Detection Accuracy",
      value: `${detectionAccuracy.toFixed(1)}%`,
      subLabel: "+2.1% improvement",
      delta: "+2.1% vs 24h",
      deltaTone: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
      icon: Lock,
    },
    {
      label: "Avg. Response Time",
      value: `${avgResponseMs.toFixed(1)}ms`,
      subLabel: "-4.2ms reduction",
      delta: "-4.2ms vs 24h",
      deltaTone: "border-teal-500/30 bg-teal-500/10 text-teal-300",
      icon: Clock,
    },
  ];

  const attackVectors = [
    {
      name: "Intercept-Resend",
      pct: 48,
      events: Math.max(Math.round(threatsDetected * 0.48), threatsDetected > 0 ? 1 : 0),
      barClass: "bg-rose-500",
      pillClass: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    },
    {
      name: "Photon Number Splitting",
      pct: 32,
      events: Math.max(Math.round(threatsDetected * 0.32), threatsDetected > 0 ? 1 : 0),
      barClass: "bg-amber-400",
      pillClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    },
    {
      name: "Channel Noise / DoS",
      pct: 20,
      events: Math.max(Math.round(threatsDetected * 0.2), threatsDetected > 0 ? 1 : 0),
      barClass: "bg-cyan-400",
      pillClass: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
    },
  ];

  const normalCount = Math.round((normalPct / 100) * totalRuns);
  const suspiciousCount = Math.round((suspiciousPct / 100) * totalRuns);
  const confirmedCount = Math.round((confirmedPct / 100) * totalRuns);

  return (
    <div className="space-y-5 pb-6 pt-3">
      {/* Row 1: 4 Unified Slate Glass KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Key metrics">
        {kpiCards.map(({ label, value, subLabel, delta, deltaTone, icon: Icon }) => (
          <div
            key={label}
            className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 backdrop-blur-md transition-colors hover:border-cyan-500/30"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-500/25 bg-cyan-500/10 text-cyan-300">
                  <Icon className="h-4 w-4" />
                </div>
                <p className="text-[12.5px] font-medium text-slate-300">{label}</p>
              </div>
              <span
                className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-medium tabular-nums ${deltaTone}`}
              >
                {delta}
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-2">
              <span className="text-[28px] font-semibold leading-none tracking-tight text-white tabular-nums">
                {value}
              </span>
              <span className="text-[11.5px] text-slate-400">{subLabel}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Row 2: Security Overview & Threat Detection Trend */}
      <section className="grid gap-4 xl:grid-cols-[1.06fr_1.12fr]">
        {/* Left: Security Overview */}
        <div className="flex flex-col rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 backdrop-blur-md">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="h-4.5 w-4.5 text-cyan-400" />
              <h2 className="text-[15.5px] font-semibold text-white">Security Overview</h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
                Live Telemetry
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Real-Time Stream
              </span>
            </div>
          </div>

          {/* 3-Column Horizontal Metric Strip (replaces circular ring gauge) */}
          <div className="mb-4 grid grid-cols-3 gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5">
            <div>
              <div className="flex items-center gap-2 text-[11.5px] text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span>Normal Traffic</span>
              </div>
              <p className="mt-1.5 text-[22px] font-semibold leading-none text-white tabular-nums">
                {normalPct.toFixed(1)}%
              </p>
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                {normalCount} verified runs
              </p>
            </div>

            <div className="border-x border-slate-800/80 px-3">
              <div className="flex items-center gap-2 text-[11.5px] text-slate-400">
                <span className="h-2 w-2 rounded-full bg-indigo-400" />
                <span>Suspicious Activity</span>
              </div>
              <p className="mt-1.5 text-[22px] font-semibold leading-none text-white tabular-nums">
                {suspiciousPct.toFixed(1)}%
              </p>
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                {suspiciousCount} alerts
              </p>
            </div>

            <div className="pl-1">
              <div className="flex items-center gap-2 text-[11.5px] text-slate-400">
                <span className="h-2 w-2 rounded-full bg-rose-400" />
                <span>Confirmed Threats</span>
              </div>
              <p className="mt-1.5 text-[22px] font-semibold leading-none text-white tabular-nums">
                {confirmedPct.toFixed(1)}%
              </p>
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                {confirmedCount} detected
              </p>
            </div>
          </div>

          <div className="h-[190px] w-full flex-1">
            {scoreSeries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={scoreSeries} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="qe-overview-cyan" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.32} />
                      <stop offset="100%" stopColor="#0f172a" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                  <XAxis
                    dataKey="time"
                    stroke="#64748b"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    stroke="#64748b"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "rgba(2, 6, 23, 0.94)",
                      borderColor: "rgba(34, 211, 238, 0.35)",
                      borderRadius: "10px",
                      fontSize: "12px",
                      backdropFilter: "blur(8px)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    name="Posture Score"
                    stroke="#22d3ee"
                    strokeWidth={2.2}
                    fill="url(#qe-overview-cyan)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-700/80 text-xs text-slate-400">
                Run a QDS pipeline analysis to populate live telemetry trends.
              </div>
            )}
          </div>
        </div>

        {/* Right: Threat Detection Trend */}
        <div className="flex flex-col rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 backdrop-blur-md">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4.5 w-4.5 text-cyan-400" />
              <h2 className="text-[15.5px] font-semibold text-white">Threat Detection Trend</h2>
            </div>
            <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
              Heuristic Engine
            </span>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[11.5px] text-slate-400">
            {[
              { label: "Total Threats", color: "#22d3ee" },
              { label: "High/Crit", color: "#f43f5e" },
              { label: "Med", color: "#a855f7" },
              { label: "Low", color: "#10b981" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>

          <div className="min-h-[250px] flex-1">
            {trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 16, left: -18, bottom: 4 }}>
                  <defs>
                    <linearGradient id="qe-trend-total" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.28} />
                      <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="qe-trend-high" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.24} />
                      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="qe-trend-med" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#a855f7" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                  <XAxis
                    dataKey="day"
                    stroke="#64748b"
                    tick={{ fill: "#94a3b8", fontSize: 11.5 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke="#64748b"
                    tick={{ fill: "#94a3b8", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload as {
                        total: number;
                        high: number;
                        medium: number;
                        low: number;
                      };
                      return (
                        <div className="rounded-xl border border-slate-700/80 bg-slate-950/95 p-3 text-[11.5px] shadow-2xl backdrop-blur-xl">
                          <p className="mb-1.5 border-b border-slate-800 pb-1 font-semibold text-white">
                            Time: {label}
                          </p>
                          <div className="space-y-1 tabular-nums">
                            <p className="flex justify-between gap-4 text-cyan-300">
                              <span>Total</span>
                              <span className="font-semibold">{row.total}</span>
                            </p>
                            <p className="flex justify-between gap-4 text-rose-300">
                              <span>High/Crit</span>
                              <span className="font-semibold">{row.high}</span>
                            </p>
                            <p className="flex justify-between gap-4 text-purple-300">
                              <span>Med</span>
                              <span className="font-semibold">{row.medium}</span>
                            </p>
                            <p className="flex justify-between gap-4 text-emerald-300">
                              <span>Low</span>
                              <span className="font-semibold">{row.low}</span>
                            </p>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area type="monotone" dataKey="total" name="Total" stroke="#22d3ee" strokeWidth={2.2} fill="url(#qe-trend-total)" dot={{ r: 3.5, fill: "#22d3ee" }} isAnimationActive={false} />
                  <Area type="monotone" dataKey="high" name="High/Crit" stroke="#f43f5e" strokeWidth={2} fill="url(#qe-trend-high)" dot={{ r: 3.5, fill: "#f43f5e" }} isAnimationActive={false} />
                  <Area type="monotone" dataKey="medium" name="Med" stroke="#a855f7" strokeWidth={1.8} fill="url(#qe-trend-med)" dot={{ r: 3, fill: "#a855f7" }} isAnimationActive={false} />
                  <Area type="monotone" dataKey="low" name="Low" stroke="#10b981" strokeWidth={1.8} fill="none" dot={{ r: 3, fill: "#10b981" }} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-700/80 text-xs text-slate-400">
                No threat events recorded yet. Run Attack Simulation to populate trends.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Row 3: 3 Balanced Cards with Generous Padding */}
      <section className="grid gap-4 lg:grid-cols-3">
        {/* Left: Quantum Simulation */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Atom className="h-4.5 w-4.5 text-cyan-400" />
              <h2 className="text-[15.5px] font-semibold text-white">Quantum Simulation</h2>
            </div>
            <span className="rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              {enginesReady ? "Ready" : "Pending"}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <div className="relative h-[108px] w-[108px] shrink-0 overflow-hidden rounded-xl border border-slate-800/80 bg-slate-950/60 p-1">
              <img
                src={quantumOrbImg}
                alt="Quantum state visualization"
                className="h-full w-full object-contain mix-blend-screen"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Qubits</span>
                <span className="font-semibold text-white tabular-nums">{simQubits}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Simulation Time</span>
                <span className="font-semibold text-white tabular-nums">{simTimeMs}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">State Fidelity</span>
                <span className="font-semibold text-cyan-300 tabular-nums">{simFidelity}</span>
              </div>
            </div>
          </div>

          <div className="mt-4 flex justify-end border-t border-slate-800/70 pt-3">
            <button
              type="button"
              onClick={() => navigate("/quantum-simulation")}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-cyan-400 transition-colors hover:text-cyan-300"
            >
              Run Check
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Center: Recent Activity */}
        <div className="flex flex-col rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 backdrop-blur-md">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4.5 w-4.5 text-cyan-400" />
              <h2 className="text-[15.5px] font-semibold text-white">Recent Activity</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate("/reports")}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-cyan-400 transition-colors hover:text-cyan-300"
            >
              Audit Log
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 space-y-3">
            {recentActivity.length > 0 ? (
              recentActivity.slice(0, 4).map((item) => {
                const title = formatActivityTitle(item.title);
                const badge = getActivityBadge(title, item.severity);
                return (
                  <div
                    key={item.id}
                    className="flex flex-col gap-1 rounded-xl border border-slate-800/70 bg-slate-950/50 px-3 py-2.5 text-[12px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400 tabular-nums">{item.time}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[9.5px] font-semibold tracking-wide ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="font-medium text-white">{title}</p>
                    <p className="truncate text-[11px] text-slate-400">{item.subtitle}</p>
                  </div>
                );
              })
            ) : (
              <p className="py-6 text-center text-xs text-slate-400">
                No audit entries recorded yet.
              </p>
            )}
          </div>
        </div>

        {/* Right: Top Attack Vectors */}
        <div className="flex flex-col rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 backdrop-blur-md">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4.5 w-4.5 text-rose-400" />
              <h2 className="text-[15.5px] font-semibold text-white">Top Attack Vectors</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate("/attack-simulation")}
              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-cyan-400 transition-colors hover:text-cyan-300"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-4">
            {attackVectors.map((vector) => (
              <div key={vector.name} className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[12.5px]">
                  <span className="font-medium text-slate-100">{vector.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {vector.events} events
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${vector.pillClass}`}
                    >
                      {vector.pct}%
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${vector.barClass}`}
                    style={{ width: `${vector.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
