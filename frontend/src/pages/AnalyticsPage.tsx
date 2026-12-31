import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useAnalyticsOverview } from "@/hooks/useModuleStatus";

export function AnalyticsPage() {
  const { data, isLoading } = useAnalyticsOverview();

  const summaryData = [
    { category: "Experiments", count: data?.total_experiments ?? 0 },
    { category: "Pipeline Runs", count: data?.total_pipeline_runs ?? 0 },
    { category: "Signed Docs", count: data?.total_signed_documents ?? 0 },
    { category: "Threats", count: data?.threats_detected ?? 0 },
  ];

  const series = data?.security_score_series ?? [];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-white">Security Analytics</h2>
        <p className="text-sm text-slate-400">
          Real-time telemetry computed exclusively from persisted SQLite pipeline runs.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="qe-panel rounded-2xl p-5">
          <h3 className="mb-3 text-sm font-semibold text-white">Platform Registry Counts</h3>
          <div className="h-64">
            {isLoading ? (
              <p className="text-xs text-slate-400">Loading telemetry…</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summaryData}>
                  <CartesianGrid stroke="rgba(59,130,246,0.12)" vertical={false} />
                  <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#09152d",
                      borderColor: "rgba(56,189,248,0.35)",
                      borderRadius: "10px",
                    }}
                  />
                  <Bar dataKey="count" fill="#38bdf8" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="qe-panel rounded-2xl p-5">
          <h3 className="mb-3 text-sm font-semibold text-white">QBER (%) Across Recent Runs</h3>
          <div className="h-64">
            {series.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series}>
                  <defs>
                    <linearGradient id="qe-qber-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.4} />
                      <stop offset="100%" stopColor="#f43f5e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="rgba(59,130,246,0.12)" vertical={false} />
                  <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#09152d",
                      borderColor: "rgba(56,189,248,0.35)",
                      borderRadius: "10px",
                    }}
                  />
                  <Area type="monotone" dataKey="qber" name="QBER %" stroke="#f43f5e" strokeWidth={2} fill="url(#qe-qber-grad)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-blue-500/20 text-xs text-slate-400">
                No experimental runs recorded yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
