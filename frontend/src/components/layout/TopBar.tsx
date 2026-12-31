import { useEffect, useRef, useState } from "react";
import { ChevronDown, Clock, Plus, Server, Sun } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAnalyticsOverview } from "@/hooks/useModuleStatus";
import { useSystemHealth } from "@/hooks/useSystemHealth";
import { useAppStore } from "@/store/useAppStore";

function formatDisplayTimestamp(date: Date): string {
  const datePart = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  const timePart = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${datePart} • ${timePart}`;
}

const TIME_RANGES = ["24H", "7D", "30D"] as const;
const ENVIRONMENTS = ["Production", "Staging", "Sandbox"] as const;

export function TopBar() {
  const navigate = useNavigate();
  const { data, isError, refetch } = useSystemHealth();
  const overviewQuery = useAnalyticsOverview();
  const [now, setNow] = useState<Date>(() => new Date());
  const [timeRange, setTimeRange] = useState<(typeof TIME_RANGES)[number]>("24H");
  const [environment, setEnvironment] = useState<(typeof ENVIRONMENTS)[number]>("Production");
  const [statusOpen, setStatusOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  const highContrast = useAppStore((s) => s.highContrast);
  const toggleHighContrast = useAppStore((s) => s.toggleHighContrast);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setStatusOpen(false);
      }
    };
    if (statusOpen) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [statusOpen]);

  const isOnline = !isError && (data?.status === "ok" || data === undefined);
  const qkdReady = (overviewQuery.data?.implemented_engines ?? 0) >= 6;

  const services = [
    { label: "Web Console", healthy: true, detail: "Operational" },
    { label: "Core API", healthy: isOnline, detail: isError ? "Offline" : "Healthy" },
    { label: "QKD Engine", healthy: qkdReady || overviewQuery.isLoading, detail: qkdReady ? "Ready" : "Pending" },
  ];

  return (
    <header className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/60 px-7 py-4">
      <div className="min-w-0">
        <h1 className="text-[24px] font-semibold leading-tight tracking-tight text-white">
          <span className="bg-gradient-to-r from-cyan-400 to-teal-300 bg-clip-text text-transparent">
            QuantumEye
          </span>{" "}
          Dashboard
        </h1>
        <p className="mt-0.5 text-[12.5px] text-slate-400">
          Quantum-Resilient Threat Intelligence &amp; Posture
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
        {/* 1. Environment Selector Pill */}
        <label className="relative inline-flex items-center">
          <select
            value={environment}
            onChange={(e) => setEnvironment(e.target.value as (typeof ENVIRONMENTS)[number])}
            aria-label="Environment"
            className="cursor-pointer appearance-none rounded-full border border-slate-700/80 bg-slate-900/80 py-1.5 pl-3 pr-7 text-[11.5px] font-medium text-slate-200 outline-none transition-colors hover:border-cyan-500/50 focus:border-cyan-400"
          >
            {ENVIRONMENTS.map((env) => (
              <option key={env} value={env} className="bg-slate-900 text-slate-100">
                {env}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400" />
        </label>

        {/* 2. Segmented Time-Range Toggle */}
        <div
          className="inline-flex items-center rounded-full border border-slate-800 bg-slate-900/80 p-0.5"
          role="group"
          aria-label="Time range"
        >
          {TIME_RANGES.map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setTimeRange(range)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                timeRange === range
                  ? "bg-slate-800 text-cyan-300 shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {range}
            </button>
          ))}
        </div>

        {/* 3. Clickable System Online Pill + Popover */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => {
              setStatusOpen((v) => !v);
              void refetch();
            }}
            aria-expanded={statusOpen}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
              isError
                ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                : "border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isError ? "bg-rose-400" : "bg-emerald-400"
              }`}
            />
            {isError ? "System Offline" : "System Online"}
          </button>

          {statusOpen && (
            <div
              role="dialog"
              aria-label="System component status"
              className="absolute right-0 mt-2 w-60 rounded-xl border border-slate-700/80 bg-slate-950/95 p-3 shadow-2xl backdrop-blur-xl"
            >
              <div className="mb-2 flex items-center gap-2 border-b border-slate-800 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Server className="h-3.5 w-3.5 text-cyan-400" />
                Service Health
              </div>
              <div className="space-y-2 text-[12px]">
                {services.map((svc) => (
                  <div key={svc.label} className="flex items-center justify-between">
                    <span className="text-slate-200">{svc.label}</span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                        svc.healthy ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          svc.healthy ? "bg-emerald-400" : "bg-rose-400"
                        }`}
                      />
                      {svc.detail}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 4. Date / Time */}
        <div className="hidden items-center gap-1.5 px-1 text-[11.5px] text-slate-400 xl:flex">
          <Clock className="h-3.5 w-3.5" />
          <span className="tabular-nums">{formatDisplayTimestamp(now)}</span>
        </div>

        {/* Contrast Toggle */}
        <button
          type="button"
          onClick={toggleHighContrast}
          className={`rounded-full border border-slate-800 p-1.5 transition-colors hover:border-slate-700 hover:text-white ${
            highContrast ? "bg-cyan-500/20 text-cyan-300" : "bg-slate-900/70 text-slate-400"
          }`}
          aria-label="Theme contrast"
          aria-pressed={highContrast}
          title={highContrast ? "High-contrast mode active" : "Toggle high-contrast mode"}
        >
          <Sun className="h-3.5 w-3.5" />
        </button>

        {/* 5. Primary Cyan CTA */}
        <button
          type="button"
          onClick={() => navigate("/quantum-simulation")}
          className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500 px-3.5 py-1.5 text-[12px] font-semibold text-slate-950 shadow-sm transition-colors hover:bg-cyan-400"
        >
          <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
          New Simulation
        </button>
      </div>
    </header>
  );
}
