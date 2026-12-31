import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Dices,
  Download,
  FileBarChart2,
  Layers,
  ShieldAlert,
  Table2,
  Zap,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { ANALYTICS_OVERVIEW_QUERY_KEY, EXPERIMENTS_QUERY_KEY } from "@/hooks/useExperiments";
import { quantumService } from "@/services/quantumService";
import { useAppStore } from "@/store/useAppStore";
import type { AttackType, BatchAttackResponse, PipelineAnalysisResponse } from "@/types/api";

const SCENARIOS: Array<{ id: AttackType; label: string; desc: string }> = [
  { id: "none", label: "None (Baseline)", desc: "Ideal honest Alice → Bob teleportation." },
  { id: "intercept_resend", label: "Intercept-Resend", desc: "Eve measures qubits in random basis & re-sends." },
  { id: "message_tamper", label: "Document Tamper", desc: "Modifies message payload after signing (SHA-256 mismatch)." },
  { id: "signature_forgery", label: "Signature Forgery", desc: "Corrupts Bell-correction bits (X^m2 Z^m1') & commitment." },
  { id: "replay_attack", label: "Replay Attack", desc: "Reuses a previously consumed one-time nonce." },
  { id: "impersonation", label: "Sender Impersonation", desc: "Unauthorized actor spoofs Alice without secret key." },
  { id: "depolarizing_noise", label: "Depolarizing Noise", desc: "Models physical channel decoherence." },
];

type ReportTab = "summary" | "breakdown" | "json";
type RunMode = "single" | "batch";

function downloadJsonFile(filename: string, payload: unknown) {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AttackSimulationPage() {
  const queryClient = useQueryClient();
  const defaultAlpha = useAppStore((s) => s.defaultAlpha);
  const defaultQberAlert = useAppStore((s) => s.defaultQberAlert);

  const [mode, setMode] = useState<RunMode>("single");
  const [attackType, setAttackType] = useState<AttackType>("intercept_resend");
  const [intensity, setIntensity] = useState(0.75);
  const [signatureBits, setSignatureBits] = useState(32);
  const [channelNoise, setChannelNoise] = useState(0.0);
  const [trials, setTrials] = useState(10);
  const [seed, setSeed] = useState(77);
  const [activeTab, setActiveTab] = useState<ReportTab>("summary");
  const [copied, setCopied] = useState(false);

  const [singleOutput, setSingleOutput] = useState<PipelineAnalysisResponse | null>(null);
  const [batchOutput, setBatchOutput] = useState<BatchAttackResponse | null>(null);

  const singleMutation = useMutation({
    mutationFn: quantumService.runFullAnalysis,
    onSuccess: (data) => {
      setSingleOutput(data);
      setBatchOutput(null);
      setActiveTab("summary");
      void queryClient.invalidateQueries({ queryKey: ANALYTICS_OVERVIEW_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: EXPERIMENTS_QUERY_KEY });
    },
  });

  const batchMutation = useMutation({
    mutationFn: quantumService.runBatchAttack,
    onSuccess: (data) => {
      setBatchOutput(data);
      setSingleOutput(null);
      setActiveTab("summary");
      void queryClient.invalidateQueries({ queryKey: ANALYTICS_OVERVIEW_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: EXPERIMENTS_QUERY_KEY });
    },
  });

  const isRunning = singleMutation.isPending || batchMutation.isPending;
  const activeJsonPayload = singleOutput ?? batchOutput;
  const confidencePct = ((1 - defaultAlpha) * 100).toFixed(1);

  const handleRun = () => {
    if (mode === "single") {
      singleMutation.mutate({
        name: `Attack Sim: ${attackType}`,
        message: "High-value signed firmware manifest",
        signature_bits: signatureBits,
        channel_noise: channelNoise,
        attack_type: attackType,
        intensity,
        qber_alert_threshold: defaultQberAlert,
        significance_alpha: defaultAlpha,
        seed,
      });
    } else {
      batchMutation.mutate({
        name: `Batch Stress Test: ${attackType}`,
        message: "High-value signed firmware manifest",
        signature_bits: signatureBits,
        channel_noise: channelNoise,
        attack_type: attackType,
        intensity,
        trials,
        qber_alert_threshold: defaultQberAlert,
        significance_alpha: defaultAlpha,
        seed,
      });
    }
  };

  const handleCopyJson = async () => {
    if (!activeJsonPayload) return;
    await navigator.clipboard.writeText(JSON.stringify(activeJsonPayload, null, 2));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const trialChartData = batchOutput
    ? batchOutput.trials.map((t) => ({
        trial: `#${t.trial}`,
        qberPct: Number((t.qber * 100).toFixed(2)),
        fidelityPct: Number((t.mean_fidelity * 100).toFixed(2)),
      }))
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-white">
            <ShieldAlert className="h-5 w-5 text-rose-400" />
            Adversarial Attack Simulation Studio
          </h2>
          <p className="text-sm text-slate-400">
            Execute single-shot or multi-trial batch attacks with {confidencePct}% confidence statistical hypothesis testing, live reports, and exportable JSON transcripts.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-blue-500/25 bg-[#081226] p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode("single")}
            className={`rounded-lg px-3.5 py-1.5 font-medium transition-colors ${
              mode === "single" ? "bg-sky-500/20 text-sky-300" : "text-slate-400 hover:text-white"
            }`}
          >
            Single Attack
          </button>
          <button
            type="button"
            onClick={() => setMode("batch")}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-medium transition-colors ${
              mode === "batch" ? "bg-rose-500/20 text-rose-300" : "text-slate-400 hover:text-white"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Batch Stress Test
          </button>
        </div>
      </div>

      {/* Scenario Selector Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SCENARIOS.map((s) => {
          const active = attackType === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setAttackType(s.id)}
              className={`rounded-xl border p-3.5 text-left transition-all ${
                active
                  ? "border-rose-400/80 bg-rose-500/12 shadow-[0_0_20px_rgba(244,63,94,0.25)]"
                  : "border-blue-500/20 bg-[#081226]/70 hover:border-blue-400/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-white">{s.label}</p>
                {active && (
                  <span className="h-2 w-2 rounded-full bg-rose-400 shadow-[0_0_8px_#fb7185]" />
                )}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{s.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Active Control Bar */}
      <div className="qe-panel flex flex-col gap-4 rounded-2xl p-5 lg:flex-row lg:items-end">
        <div className="flex-1 space-y-1 text-xs">
          <label className="flex justify-between text-slate-300">
            <span>Attack Intensity / Probability</span>
            <span className="font-mono text-rose-400">{(intensity * 100).toFixed(0)}%</span>
          </label>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={intensity}
            onChange={(e) => setIntensity(Number(e.target.value))}
            className="w-full accent-rose-500"
          />
        </div>
        <div className="w-28 space-y-1 text-xs">
          <label className="text-slate-300">Qubits</label>
          <input
            type="number"
            min={8}
            max={64}
            value={signatureBits}
            onChange={(e) => setSignatureBits(Number(e.target.value))}
            className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
          />
        </div>
        <div className="w-28 space-y-1 text-xs">
          <label className="text-slate-300">Noise ({channelNoise.toFixed(2)})</label>
          <input
            type="number"
            min={0}
            max={0.5}
            step={0.02}
            value={channelNoise}
            onChange={(e) => setChannelNoise(Number(e.target.value))}
            className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
          />
        </div>
        {mode === "batch" && (
          <div className="w-28 space-y-1 text-xs">
            <label className="text-slate-300">Batch Trials</label>
            <select
              value={trials}
              onChange={(e) => setTrials(Number(e.target.value))}
              className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-2.5 py-2 text-white"
            >
              <option value={10}>10 trials</option>
              <option value={25}>25 trials</option>
              <option value={50}>50 trials</option>
            </select>
          </div>
        )}
        <div className="w-32 space-y-1 text-xs">
          <label className="text-slate-300">RNG Seed</label>
          <div className="flex gap-1">
            <input
              type="number"
              min={0}
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value))}
              className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-2.5 py-2 text-white"
            />
            <button
              type="button"
              onClick={() => setSeed(Math.floor(Math.random() * 10000))}
              title="Randomize seed"
              className="rounded-lg border border-blue-500/30 bg-[#081226] px-2 text-sky-300 hover:bg-blue-500/15"
            >
              <Dices className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRun}
          disabled={isRunning}
          className="qe-glow-btn flex items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Zap className="h-4 w-4" />
          {isRunning
            ? "Running…"
            : mode === "batch"
              ? `Run ${trials} Trials`
              : "Execute Attack Scenario"}
        </button>
      </div>

      {/* Results, Report Tabs & Live JSON Inspector */}
      {activeJsonPayload && (
        <div className="qe-panel space-y-4 rounded-2xl p-5">
          {/* Header + Verdict + Export Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {(singleOutput?.result.threat_detected || batchOutput?.summary.verdict === "UNDER_ATTACK") ? (
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
                  <ShieldAlert className="h-5 w-5" />
                </div>
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              )}
              <div>
                <h3 className="text-base font-semibold text-white">
                  {singleOutput
                    ? singleOutput.result.threat_label
                    : `Batch Test: ${batchOutput?.summary.attack_type} × ${batchOutput?.summary.trials} trials`}
                </h3>
                <p className="text-xs text-slate-400">
                  {singleOutput
                    ? singleOutput.result.recommendation
                    : `Non-ML binomial hypothesis test at ${batchOutput?.summary.confidence_level_pct}% confidence (${batchOutput?.summary.total_execution_time_ms}ms total)`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant={
                  singleOutput?.result.threat_detected || batchOutput?.summary.verdict === "UNDER_ATTACK"
                    ? "destructive"
                    : "success"
                }
              >
                {singleOutput
                  ? singleOutput.result.threat_detected
                    ? `UNDER ATTACK · ${singleOutput.result.severity.toUpperCase()}`
                    : "SAFE · AUTHENTIC"
                  : batchOutput?.summary.verdict === "UNDER_ATTACK"
                    ? "UNDER ATTACK"
                    : "SAFE"}
              </Badge>
              <button
                type="button"
                onClick={() => void handleCopyJson()}
                className="flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-[#0d1c38] px-2.5 py-1.5 text-[11px] font-medium text-sky-300 hover:bg-blue-500/15"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy JSON"}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadJsonFile(
                    `quantumeye_${attackType}_${mode}_report.json`,
                    activeJsonPayload,
                  )
                }
                className="flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-[#0d1c38] px-2.5 py-1.5 text-[11px] font-medium text-sky-300 hover:bg-blue-500/15"
              >
                <Download className="h-3.5 w-3.5" />
                Download Report
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 border-b border-blue-500/20 text-xs">
            {[
              { id: "summary" as ReportTab, label: "Report Summary", icon: FileBarChart2 },
              {
                id: "breakdown" as ReportTab,
                label: singleOutput ? "Qubit Breakdown" : "Trial Breakdown",
                icon: Table2,
              },
              { id: "json" as ReportTab, label: "Raw JSON", icon: Code2 },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2 font-medium transition-colors ${
                  activeTab === id
                    ? "border-sky-400 text-sky-300"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          {/* Tab 1: Report Summary */}
          {activeTab === "summary" && singleOutput && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-5">
                {[
                  { label: "QBER", value: `${(singleOutput.result.qber * 100).toFixed(2)}%` },
                  { label: "Mean Fidelity", value: `${(singleOutput.result.mean_fidelity * 100).toFixed(2)}%` },
                  { label: "Affected Qubits", value: `${singleOutput.result.affected_qubit_count}/${singleOutput.result.total_samples}` },
                  { label: "Anomaly Score", value: `${singleOutput.result.anomaly_score.toFixed(1)}/100` },
                  { label: "Binomial p-value", value: singleOutput.result.binomial_p_value.toExponential(2) },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-blue-500/20 bg-[#050d20] p-3">
                    <p className="text-[11px] text-slate-400">{item.label}</p>
                    <p className="mt-1 font-mono text-base font-bold text-white">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-blue-500/20 bg-[#050d20] p-3.5 text-xs text-slate-300">
                <span className="font-semibold text-sky-400">Statistical Rationale (non-ML): </span>
                {singleOutput.result.classification_rationale.join(" ")}
              </div>
            </div>
          )}

          {activeTab === "summary" && batchOutput && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-5">
                {[
                  { label: "Detection Rate", value: `${batchOutput.summary.detection_rate_pct.toFixed(1)}%` },
                  { label: "False Acceptance", value: `${batchOutput.summary.false_acceptance_rate_pct.toFixed(1)}%` },
                  { label: "Mean QBER", value: `${(batchOutput.summary.mean_qber * 100).toFixed(2)}%` },
                  { label: "Mean Fidelity", value: `${(batchOutput.summary.mean_fidelity * 100).toFixed(2)}%` },
                  { label: "Avg Trial Time", value: `${batchOutput.summary.avg_trial_ms.toFixed(1)}ms` },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl border border-blue-500/20 bg-[#050d20] p-3">
                    <p className="text-[11px] text-slate-400">{item.label}</p>
                    <p className="mt-1 font-mono text-base font-bold text-white">{item.value}</p>
                  </div>
                ))}
              </div>
              <div className="h-60 w-full rounded-xl border border-blue-500/15 bg-[#050d20] p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trialChartData}>
                    <CartesianGrid stroke="rgba(59,130,246,0.12)" vertical={false} />
                    <XAxis dataKey="trial" stroke="#94a3b8" fontSize={10.5} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={10.5} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#09152d",
                        borderColor: "rgba(56,189,248,0.35)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Line type="monotone" dataKey="fidelityPct" name="Fidelity %" stroke="#38bdf8" strokeWidth={2} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="qberPct" name="QBER %" stroke="#f43f5e" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Tab 2: Breakdown Table */}
          {activeTab === "breakdown" && singleOutput && (
            <div className="max-h-72 overflow-auto rounded-xl border border-blue-500/20">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-blue-500/20 bg-[#060f22] text-[10.5px] uppercase text-slate-400">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Basis</th>
                    <th className="px-3 py-2">Expected</th>
                    <th className="px-3 py-2">Measured</th>
                    <th className="px-3 py-2">Fidelity</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-500/10 font-mono">
                  {singleOutput.result.qubit_records.map((rec) => (
                    <tr key={rec.index} className={rec.matched ? "" : "bg-rose-500/10"}>
                      <td className="px-3 py-1.5 text-slate-400">{rec.index}</td>
                      <td className="px-3 py-1.5 text-sky-300">{rec.basis}</td>
                      <td className="px-3 py-1.5 text-white">{rec.expected_bit}</td>
                      <td className="px-3 py-1.5 text-white">{rec.measured_bit}</td>
                      <td className="px-3 py-1.5 text-slate-200">{(rec.fidelity * 100).toFixed(1)}%</td>
                      <td className="px-3 py-1.5">
                        <Badge variant={rec.matched ? "success" : "destructive"} className="text-[10px]">
                          {rec.matched ? "MATCH" : "ERROR"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "breakdown" && batchOutput && (
            <div className="max-h-72 overflow-auto rounded-xl border border-blue-500/20">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-blue-500/20 bg-[#060f22] text-[10.5px] uppercase text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Trial</th>
                    <th className="px-3 py-2">Seed</th>
                    <th className="px-3 py-2">QBER</th>
                    <th className="px-3 py-2">Fidelity</th>
                    <th className="px-3 py-2">p-value</th>
                    <th className="px-3 py-2">Verdict</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-blue-500/10 font-mono">
                  {batchOutput.trials.map((row) => (
                    <tr key={row.trial} className={row.threat_detected ? "bg-rose-500/5" : ""}>
                      <td className="px-3 py-1.5 text-slate-300">#{row.trial}</td>
                      <td className="px-3 py-1.5 text-slate-400">{row.seed}</td>
                      <td className="px-3 py-1.5 text-white">{(row.qber * 100).toFixed(2)}%</td>
                      <td className="px-3 py-1.5 text-slate-200">{(row.mean_fidelity * 100).toFixed(2)}%</td>
                      <td className="px-3 py-1.5 text-slate-300">{row.binomial_p_value.toExponential(2)}</td>
                      <td className="px-3 py-1.5">
                        <Badge variant={row.threat_detected ? "destructive" : "success"} className="text-[10px]">
                          {row.verdict}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Tab 3: Raw JSON Inspector */}
          {activeTab === "json" && (
            <pre className="max-h-96 overflow-auto rounded-xl border border-blue-500/20 bg-[#040a18] p-4 font-mono text-[11px] leading-relaxed text-sky-200">
              {JSON.stringify(activeJsonPayload, null, 2)}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
