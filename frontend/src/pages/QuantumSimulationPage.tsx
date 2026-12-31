import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Atom, CheckCircle2, Play, Sparkles } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { ANALYTICS_OVERVIEW_QUERY_KEY, EXPERIMENTS_QUERY_KEY } from "@/hooks/useExperiments";
import { quantumService } from "@/services/quantumService";
import type { QuantumSimulationRequest, QuantumSimulationResponse } from "@/types/api";

export function QuantumSimulationPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<QuantumSimulationRequest>({
    experiment_name: "Teleportation Experiment",
    circuit_type: "teleportation",
    qubits: 3,
    shots: 1024,
    initial_state: "|+>",
    measurement_basis: "X",
    noise_level: 0.0,
    seed: 42,
  });
  const [output, setOutput] = useState<QuantumSimulationResponse | null>(null);

  const mutation = useMutation({
    mutationFn: quantumService.runSimulation,
    onSuccess: (data) => {
      setOutput(data);
      void queryClient.invalidateQueries({ queryKey: ANALYTICS_OVERVIEW_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: EXPERIMENTS_QUERY_KEY });
    },
  });

  const chartData = output
    ? Object.entries(output.result.counts).map(([outcome, count]) => ({ outcome, count }))
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-white">
            <Atom className="h-5 w-5 text-sky-400" />
            Quantum Simulation Lab
          </h2>
          <p className="text-sm text-slate-400">
            Classical CPU linear algebra simulation (NumPy) independently cross-validated with Qiskit 2.x Statevector.
          </p>
        </div>
        <Badge variant="default" className="w-fit font-mono">
          CPU Emulation · Not Live QPU
        </Badge>
      </div>

      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        {/* Controls */}
        <div className="qe-panel rounded-2xl p-5">
          <h3 className="mb-4 text-sm font-semibold text-white">Experiment Configuration</h3>
          <div className="space-y-3.5 text-xs">
            <div className="space-y-1">
              <label className="text-slate-300">Circuit Type</label>
              <select
                value={form.circuit_type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    circuit_type: e.target.value as QuantumSimulationRequest["circuit_type"],
                  })
                }
                className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
              >
                <option value="teleportation">3-Qubit Quantum Teleportation</option>
                <option value="bell_pair">Bell Pair Entanglement (|Φ+⟩)</option>
                <option value="superposition">Single-Qubit Pauli Eigenstate</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-slate-300">Initial State</label>
                <select
                  value={form.initial_state}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      initial_state: e.target.value as QuantumSimulationRequest["initial_state"],
                    })
                  }
                  className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 font-mono text-white"
                >
                  {["|0>", "|1>", "|+>", "|->", "|+i>", "|-i>"].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-slate-300">Basis</label>
                <select
                  value={form.measurement_basis}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      measurement_basis: e.target.value as QuantumSimulationRequest["measurement_basis"],
                    })
                  }
                  className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 font-mono text-white"
                >
                  <option value="Z">Z (Pauli-Z)</option>
                  <option value="X">X (Hadamard)</option>
                  <option value="Y">Y (Circular)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-slate-300">Shots ({form.shots})</label>
                <input
                  type="number"
                  min={64}
                  max={8192}
                  value={form.shots}
                  onChange={(e) => setForm({ ...form, shots: Number(e.target.value) })}
                  className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-slate-300">Seed</label>
                <input
                  type="number"
                  min={0}
                  value={form.seed}
                  onChange={(e) => setForm({ ...form, seed: Number(e.target.value) })}
                  className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="flex justify-between text-slate-300">
                <span>Depolarizing Noise (p)</span>
                <span className="font-mono text-sky-400">{form.noise_level.toFixed(2)}</span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={form.noise_level}
                onChange={(e) => setForm({ ...form, noise_level: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>

            <button
              type="button"
              onClick={() => mutation.mutate(form)}
              disabled={mutation.isPending}
              className="qe-glow-btn mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition-all disabled:opacity-60"
            >
              <Play className="h-4 w-4 fill-current" />
              {mutation.isPending ? "Simulating…" : "Run NumPy + Qiskit Simulation"}
            </button>

            {mutation.isError && (
              <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-rose-300">
                {(mutation.error as Error).message}
              </p>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="space-y-4">
          {!output ? (
            <div className="qe-panel flex min-h-[340px] flex-col items-center justify-center rounded-2xl p-8 text-center">
              <Sparkles className="mb-3 h-8 w-8 text-sky-400/70" />
              <p className="text-sm font-medium text-white">Ready to Simulate</p>
              <p className="mt-1 max-w-md text-xs text-slate-400">
                Configure circuit parameters and run to inspect measurement distributions, Bloch vector coordinates, state fidelity, and independent Qiskit Statevector validation.
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-4">
                {[
                  { label: "State Fidelity", value: `${(output.result.state_fidelity * 100).toFixed(2)}%` },
                  { label: "Purity Tr(ρ²)", value: output.result.purity.toFixed(4) },
                  {
                    label: form.noise_level > 0 ? "Qiskit Check (Ideal)" : "Qiskit Cross-Check",
                    value: `${(output.result.validation.cross_check_fidelity * 100).toFixed(4)}%`,
                  },
                  { label: "Execution Time", value: `${output.result.execution_time_ms.toFixed(2)}ms` },
                ].map((m) => (
                  <div key={m.label} className="qe-panel rounded-xl p-3.5">
                    <p className="text-[11px] text-slate-400">{m.label}</p>
                    <p className="mt-1 text-lg font-bold text-white tabular-nums">{m.value}</p>
                  </div>
                ))}
              </div>

              {output.result.noise_level > 0 && (
                <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-[11px] text-amber-200">
                  Note: Qiskit Statevector cross-check verifies the <strong>ideal noiseless circuit</strong>. Completely depolarizing noise (p = {output.result.noise_level.toFixed(2)}) is applied via the NumPy density-matrix channel.
                </p>
              )}

              <div className="qe-panel rounded-2xl p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">Measurement Outcome Histogram</h3>
                  <Badge variant={output.result.validation.validated ? "success" : "destructive"} className="gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    {output.result.validation.validated ? "Qiskit Verified" : "Mismatch"}
                  </Badge>
                </div>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid stroke="rgba(59,130,246,0.12)" vertical={false} />
                      <XAxis dataKey="outcome" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#09152d",
                          borderColor: "rgba(56,189,248,0.35)",
                          borderRadius: "10px",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="count" fill="#38bdf8" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="qe-panel rounded-2xl p-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Qiskit Circuit Diagram
                  </h3>
                  <pre className="overflow-x-auto rounded-lg bg-[#040a18] p-3 font-mono text-[11px] leading-relaxed text-sky-300">
                    {output.result.validation.circuit_diagram}
                  </pre>
                </div>
                <div className="qe-panel rounded-2xl p-4 text-xs">
                  <h3 className="mb-2 font-semibold uppercase tracking-wider text-slate-400">
                    Bloch Vector & Circuit Stats
                  </h3>
                  <div className="space-y-2 text-slate-300">
                    <div className="flex justify-between">
                      <span>Bloch (x, y, z)</span>
                      <span className="font-mono text-white">
                        ({output.result.bloch_vector.x}, {output.result.bloch_vector.y}, {output.result.bloch_vector.z})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Circuit Depth / Width</span>
                      <span className="font-mono text-white">
                        {output.result.validation.circuit_depth} / {output.result.validation.circuit_width}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Gate Counts</span>
                      <span className="font-mono text-white">
                        {JSON.stringify(output.result.validation.gate_counts)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
