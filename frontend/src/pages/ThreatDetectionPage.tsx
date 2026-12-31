import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Activity, ShieldCheck } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { ANALYTICS_OVERVIEW_QUERY_KEY } from "@/hooks/useExperiments";
import { quantumService } from "@/services/quantumService";
import { useAppStore } from "@/store/useAppStore";
import type { AttackType, PipelineAnalysisResponse } from "@/types/api";

export function ThreatDetectionPage() {
  const queryClient = useQueryClient();
  const defaultQberAlert = useAppStore((s) => s.defaultQberAlert);
  const defaultAlpha = useAppStore((s) => s.defaultAlpha);
  const [attackType, setAttackType] = useState<AttackType>("intercept_resend");
  const [qberAlert, setQberAlert] = useState(defaultQberAlert);
  const [alpha, setAlpha] = useState(defaultAlpha);
  const [seed, setSeed] = useState(123);
  const [output, setOutput] = useState<PipelineAnalysisResponse | null>(null);

  const mutation = useMutation({
    mutationFn: quantumService.runFullAnalysis,
    onSuccess: (data) => {
      setOutput(data);
      void queryClient.invalidateQueries({ queryKey: ANALYTICS_OVERVIEW_QUERY_KEY });
    },
  });

  const basisData = output
    ? Object.entries(output.result.basis_statistics).map(([basis, stat]) => ({
        basis: `${basis}-Basis`,
        qberPct: Number((stat.qber * 100).toFixed(2)),
        fidelityPct: Number((stat.mean_fidelity * 100).toFixed(2)),
      }))
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-white">
            <ShieldCheck className="h-5 w-5 text-sky-400" />
            Statistical Threat Detection Engine
          </h2>
          <p className="text-sm text-slate-400">
            Strictly non-ML hypothesis testing: QBER, exact binomial test, chi-square balance test, Wilson 95% CI, and Hoeffding bound.
          </p>
        </div>
        <Badge variant="success" className="w-fit font-mono">
          uses_ml: false
        </Badge>
      </div>

      <div className="qe-panel grid gap-4 rounded-2xl p-5 sm:grid-cols-5 sm:items-end text-xs">
        <div className="space-y-1">
          <label className="text-slate-300">Scenario</label>
          <select
            value={attackType}
            onChange={(e) => setAttackType(e.target.value as AttackType)}
            className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
          >
            <option value="none">Clean Baseline</option>
            <option value="intercept_resend">Intercept-Resend</option>
            <option value="depolarizing_noise">Depolarizing Noise</option>
            <option value="signature_forgery">Signature Forgery</option>
            <option value="message_tamper">Document Tamper</option>
            <option value="replay_attack">Replay Attack</option>
            <option value="impersonation">Impersonation</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-slate-300">QBER Abort Threshold ({(qberAlert * 100).toFixed(0)}%)</label>
          <input
            type="range"
            min={0.05}
            max={0.3}
            step={0.01}
            value={qberAlert}
            onChange={(e) => setQberAlert(Number(e.target.value))}
            className="mt-2 w-full accent-sky-400"
          />
        </div>
        <div className="space-y-1">
          <label className="text-slate-300">Significance α</label>
          <input
            type="number"
            min={0.005}
            max={0.2}
            step={0.005}
            value={alpha}
            onChange={(e) => setAlpha(Number(e.target.value))}
            className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
          />
        </div>
        <div className="space-y-1">
          <label className="text-slate-300">RNG Seed</label>
          <input
            type="number"
            min={0}
            value={seed}
            onChange={(e) => setSeed(Number(e.target.value))}
            className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
          />
        </div>
        <button
          type="button"
          onClick={() =>
            mutation.mutate({
              name: `Statistical Check: ${attackType}`,
              message: "Statistical verification payload",
              signature_bits: 36,
              channel_noise: 0.0,
              attack_type: attackType,
              intensity: 0.75,
              qber_alert_threshold: qberAlert,
              significance_alpha: alpha,
              seed,
            })
          }
          disabled={mutation.isPending}
          className="qe-glow-btn flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white"
        >
          <Activity className="h-4 w-4" />
          {mutation.isPending ? "Analyzing…" : "Run Statistical Audit"}
        </button>
      </div>

      {output && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Exact Binomial p-value", value: output.result.binomial_p_value.toExponential(3) },
              {
                label: "Wilson 95% CI (QBER)",
                value: `[${(output.result.wilson_ci_95.low * 100).toFixed(1)}%, ${(output.result.wilson_ci_95.high * 100).toFixed(1)}%]`,
              },
              {
                label: "Chi-Square Statistic (p)",
                value: `${output.result.chi_square_statistic.toFixed(2)} (${output.result.chi_square_p_value.toFixed(3)})`,
              },
              { label: "Hoeffding Upper Bound", value: output.result.hoeffding_upper_bound.toExponential(3) },
            ].map((stat) => (
              <div key={stat.label} className="qe-panel rounded-xl p-4">
                <p className="text-[11px] text-slate-400">{stat.label}</p>
                <p className="mt-1 font-mono text-base font-bold text-white">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="qe-panel rounded-2xl p-5">
              <h3 className="mb-3 text-sm font-semibold text-white">Per-Basis QBER vs. Fidelity (%)</h3>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={basisData}>
                    <CartesianGrid stroke="rgba(59,130,246,0.12)" vertical={false} />
                    <XAxis dataKey="basis" stroke="#94a3b8" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#09152d",
                        borderColor: "rgba(56,189,248,0.35)",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px", color: "#cbd5e1" }} />
                    <Bar dataKey="fidelityPct" name="Fidelity %" fill="#38bdf8" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="qberPct" name="QBER %" fill="#f43f5e" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="qe-panel space-y-3 rounded-2xl p-5 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Rule-Based Classification</h3>
                <Badge variant={output.result.threat_detected ? "destructive" : "success"}>
                  {output.result.traffic_class}
                </Badge>
              </div>
              <p className="text-base font-bold text-white">{output.result.threat_label}</p>
              <p className="text-slate-300">{output.result.recommendation}</p>
              <div className="space-y-1.5 rounded-xl border border-blue-500/20 bg-[#050d20] p-3">
                <p className="font-semibold text-sky-400">Decision Rationale</p>
                {output.result.classification_rationale.map((line) => (
                  <p key={line} className="text-slate-300">• {line}</p>
                ))}
              </div>
              <div className="flex justify-between font-mono text-[11px] text-slate-400">
                <span>Measured 0s: {output.result.measured_distribution.zeros}</span>
                <span>Measured 1s: {output.result.measured_distribution.ones}</span>
                <span>Security Score: {output.result.security_score.toFixed(1)}%</span>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
