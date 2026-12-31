import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Download, FileText, ShieldCheck, ShieldX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { env } from "@/lib/env";
import { quantumService } from "@/services/quantumService";
import type { AuditVerifyResult } from "@/types/api";

export function ReportsPage() {
  const auditQuery = useQuery({
    queryKey: ["audit", "entries"],
    queryFn: () => quantumService.listAuditLogs(50),
  });
  const [chainResult, setChainResult] = useState<AuditVerifyResult | null>(null);
  const [verifying, setVerifying] = useState(false);

  const handleVerifyChain = async () => {
    setVerifying(true);
    try {
      const res = await quantumService.verifyAuditChain();
      setChainResult(res);
    } finally {
      setVerifying(false);
    }
  };

  const handleJsonExport = async () => {
    const data = await quantumService.getReportJson();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "quantumeye_report.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-white">
            <FileText className="h-5 w-5 text-sky-400" />
            Reports & Hash-Chained Audit Log
          </h2>
          <p className="text-sm text-slate-400">
            Export real SQLite pipeline reports and verify tamper-evident SHA-256 audit chain integrity.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`${env.apiBaseUrl}/analytics/reports/csv`}
            className="flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-[#0d1c38] px-3 py-2 text-xs font-medium text-sky-300 hover:bg-blue-500/15"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
          <button
            type="button"
            onClick={() => void handleJsonExport()}
            className="flex items-center gap-1.5 rounded-lg border border-blue-500/30 bg-[#0d1c38] px-3 py-2 text-xs font-medium text-sky-300 hover:bg-blue-500/15"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => void handleVerifyChain()}
            disabled={verifying}
            className="qe-glow-btn flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {verifying ? "Verifying…" : "Verify Audit Chain"}
          </button>
        </div>
      </div>

      {chainResult && (
        <div
          className={`flex items-center justify-between rounded-xl border p-4 text-xs ${
            chainResult.valid
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
          }`}
        >
          <div className="flex items-center gap-2">
            {chainResult.valid ? (
              <CheckCircle2 className="h-4.5 w-4.5 text-emerald-400" />
            ) : (
              <ShieldX className="h-4.5 w-4.5 text-rose-400" />
            )}
            <span>
              {chainResult.valid
                ? `SHA-256 hash chain verified across ${chainResult.total_entries} audit entries. No tampering detected.`
                : `Chain integrity failure at sequence #${chainResult.broken_at_sequence}: ${chainResult.reason}`}
            </span>
          </div>
          {chainResult.head_hash && (
            <span className="hidden font-mono text-[10px] text-emerald-300 md:inline">
              head: {chainResult.head_hash.slice(0, 16)}…
            </span>
          )}
        </div>
      )}

      <div className="qe-panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-blue-500/20 bg-[#060f22] text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Summary</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">SHA-256 Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-500/10 text-slate-200">
              {auditQuery.data?.map((entry) => (
                <tr key={entry.id} className="hover:bg-blue-500/5">
                  <td className="px-4 py-3 font-mono text-slate-400">{entry.sequence}</td>
                  <td className="px-4 py-3 font-medium text-white">
                    {entry.event_type.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3 capitalize text-sky-300">{entry.actor_role}</td>
                  <td className="max-w-sm truncate px-4 py-3 text-slate-300">{entry.summary}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        entry.severity === "warning" || entry.severity === "critical"
                          ? "destructive"
                          : "success"
                      }
                    >
                      {entry.severity}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-[10.5px] text-slate-400">
                    {entry.entry_hash.slice(0, 14)}…
                  </td>
                </tr>
              ))}
              {auditQuery.data?.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                    No audit entries recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
