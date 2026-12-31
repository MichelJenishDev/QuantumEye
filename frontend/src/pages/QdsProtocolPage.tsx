import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Code2, Copy, Download, FileKey2, ShieldAlert, Upload } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ANALYTICS_OVERVIEW_QUERY_KEY, EXPERIMENTS_QUERY_KEY } from "@/hooks/useExperiments";
import { quantumService } from "@/services/quantumService";
import { useAppStore } from "@/store/useAppStore";
import type { AttackType, PipelineAnalysisResponse, QdsSignResponse } from "@/types/api";

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      resolve(result.includes(",") ? result.split(",")[1] : result);
    };
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

export function QdsProtocolPage() {
  const queryClient = useQueryClient();
  const selectedRole = useAppStore((s) => s.selectedRole);
  const setSelectedRole = useAppStore((s) => s.setSelectedRole);
  const canSign = selectedRole === "alice";
  const docsQuery = useQuery({
    queryKey: ["qds", "documents"],
    queryFn: quantumService.listSignedDocuments,
  });

  const [title, setTitle] = useState("Academic Research Contract");
  const [message, setMessage] = useState("Authorized digital transfer payload #2026-01");
  const [fileBase64, setFileBase64] = useState<string | undefined>();
  const [fileName, setFileName] = useState<string | null>(null);
  const [signatureBits, setSignatureBits] = useState(24);
  const [channelNoise, setChannelNoise] = useState(0.0);

  const [selectedDocId, setSelectedDocId] = useState<string>("");
  const [verifyMessage, setVerifyMessage] = useState(message);
  const [attackType, setAttackType] = useState<AttackType>("none");
  const [simulateReplay, setSimulateReplay] = useState(false);

  const [signResult, setSignResult] = useState<QdsSignResponse | null>(null);
  const [verifyResult, setVerifyResult] = useState<PipelineAnalysisResponse | null>(null);
  const [showJson, setShowJson] = useState(false);

  const exportQdsSeal = () => {
    if (!signResult) return;
    const seal = {
      format: "quantumeye-qds-seal-v1",
      document_id: signResult.document_id,
      title: signResult.title,
      content_sha256: signResult.content_sha256,
      nonce: signResult.nonce,
      commitment_token: signResult.commitment_token,
      signature_bits: signResult.signature_bits,
      signer_role: signResult.signer_role,
      mean_fidelity: signResult.mean_fidelity,
      created_at: signResult.created_at,
    };
    const blob = new Blob([JSON.stringify(seal, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${signResult.title.replace(/[^a-z0-9_-]+/gi, "_")}.qds`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importQdsSeal = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { document_id?: string };
      if (parsed.document_id) {
        setSelectedDocId(parsed.document_id);
      }
    } catch {
      // Ignore invalid seal files
    }
  };

  const signMutation = useMutation({
    mutationFn: quantumService.signDocument,
    onSuccess: (data) => {
      setSignResult(data);
      setSelectedDocId(data.document_id);
      if (!fileBase64) setVerifyMessage(message);
      void queryClient.invalidateQueries({ queryKey: ["qds", "documents"] });
      void queryClient.invalidateQueries({ queryKey: ANALYTICS_OVERVIEW_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: EXPERIMENTS_QUERY_KEY });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: quantumService.verifyDocument,
    onSuccess: (data) => {
      setVerifyResult(data);
      void queryClient.invalidateQueries({ queryKey: ["qds", "documents"] });
      void queryClient.invalidateQueries({ queryKey: ANALYTICS_OVERVIEW_QUERY_KEY });
    },
  });

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const b64 = await fileToBase64(file);
    setFileBase64(b64);
    setFileName(file.name);
    setTitle(file.name);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-white">
          <FileKey2 className="h-5 w-5 text-sky-400" />
          QDS Document Signing & Verification
        </h2>
        <p className="text-sm text-slate-400">
          SHA-256 digest binding → Pauli eigenstate encoding → 3-qubit teleportation → projective verification. Private signing secrets remain strictly server-side.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Sign Panel (Alice) */}
        <div className="qe-panel rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">1. Sign Document (Alice)</h3>
            {!canSign && (
              <Badge variant="destructive" className="text-[10px]">
                Role: {selectedRole} (Read-Only)
              </Badge>
            )}
          </div>
          {!canSign && (
            <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
              <span>Only Alice can sign documents in this role-context simulation.</span>
              <button
                type="button"
                onClick={() => setSelectedRole("alice")}
                className="shrink-0 rounded-md bg-sky-500/20 px-2.5 py-1 font-semibold text-sky-300 hover:bg-sky-500/30"
              >
                Switch to Alice
              </button>
            </div>
          )}
          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <label className="text-slate-300">Document Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-slate-300">Message Content</label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setFileBase64(undefined);
                  setFileName(null);
                }}
                className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-blue-500/35 bg-[#060f22] px-3 py-2.5 text-slate-300 hover:border-sky-400/60">
              <Upload className="h-4 w-4 text-sky-400" />
              <span>{fileName ? `Selected file: ${fileName}` : "Or upload file (hashed via SHA-256 on backend)"}</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-slate-300">QDS Signature Qubits</label>
                <input
                  type="number"
                  min={4}
                  max={64}
                  value={signatureBits}
                  onChange={(e) => setSignatureBits(Number(e.target.value))}
                  className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-slate-300">Channel Noise ({channelNoise.toFixed(2)})</label>
                <input
                  type="range"
                  min={0}
                  max={0.5}
                  step={0.02}
                  value={channelNoise}
                  onChange={(e) => setChannelNoise(Number(e.target.value))}
                  className="mt-2 w-full accent-sky-400"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                signMutation.mutate({
                  title,
                  message: fileBase64 ? undefined : message,
                  file_base64: fileBase64,
                  signature_bits: signatureBits,
                  channel_noise: channelNoise,
                  seed: 42,
                })
              }
              disabled={signMutation.isPending || !canSign}
              className="qe-glow-btn w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {signMutation.isPending ? "Signing…" : "Sign with Teleportation QDS"}
            </button>
            {signMutation.isError && (
              <p className="text-[11px] text-rose-400">
                Signing blocked or failed. Ensure active role is Alice.
              </p>
            )}

            {signResult && (
              <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 font-mono text-[11px] text-emerald-200">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-sans text-xs font-semibold text-emerald-300">
                    Signed · Fidelity {(signResult.mean_fidelity * 100).toFixed(2)}%
                  </p>
                  <button
                    type="button"
                    onClick={exportQdsSeal}
                    className="flex items-center gap-1 rounded-md border border-emerald-400/40 bg-emerald-500/20 px-2 py-1 font-sans text-[10.5px] font-semibold text-emerald-200 hover:bg-emerald-500/30"
                  >
                    <Download className="h-3 w-3" />
                    Export .qds Seal
                  </button>
                </div>
                <p className="truncate">SHA-256: {signResult.content_sha256}</p>
                <p className="truncate">Nonce: {signResult.nonce}</p>
                <p className="truncate">Commitment: {signResult.commitment_token}</p>
              </div>
            )}
          </div>
        </div>

        {/* Verify Panel (Bob / Eve) */}
        <div className="qe-panel rounded-2xl p-5">
          <h3 className="mb-3 text-sm font-semibold text-white">2. Verify Document (Bob / Eve)</h3>
          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <label className="text-slate-300">Select Signed Document</label>
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
              >
                <option value="">— Choose a signed document —</option>
                {docsQuery.data?.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.title} ({doc.signature_bits}q · #{doc.id.slice(0, 6)} · {doc.last_status})
                  </option>
                ))}
              </select>
              <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-indigo-400/35 bg-[#060f22] px-3 py-1.5 text-[11px] text-indigo-300 hover:border-indigo-400/60">
                <Upload className="h-3.5 w-3.5" />
                <span>Import .qds Seal File</span>
                <input
                  type="file"
                  accept=".qds,.json"
                  className="hidden"
                  onChange={(e) => void importQdsSeal(e.target.files?.[0])}
                />
              </label>
            </div>

            <div className="space-y-1">
              <label className="text-slate-300">Presented Message (edit 1 character to test tamper detection)</label>
              <textarea
                rows={3}
                value={verifyMessage}
                onChange={(e) => setVerifyMessage(e.target.value)}
                className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-slate-300">Attack Injection</label>
                <select
                  value={attackType}
                  onChange={(e) => setAttackType(e.target.value as AttackType)}
                  className="w-full rounded-lg border border-blue-500/30 bg-[#081226] px-3 py-2 text-white"
                >
                  <option value="none">None (Authentic Check)</option>
                  <option value="intercept_resend">Intercept-Resend</option>
                  <option value="signature_forgery">Signature Forgery</option>
                  <option value="impersonation">Sender Impersonation</option>
                  <option value="depolarizing_noise">Depolarizing Noise</option>
                </select>
              </div>
              <label className="mt-5 flex items-center gap-2 text-slate-300">
                <input
                  type="checkbox"
                  checked={simulateReplay}
                  onChange={(e) => setSimulateReplay(e.target.checked)}
                  className="accent-rose-500"
                />
                Simulate Replay Nonce
              </label>
            </div>

            <button
              type="button"
              onClick={() =>
                verifyMutation.mutate({
                  document_id: selectedDocId,
                  message: verifyMessage,
                  attack_type: attackType,
                  intensity: 0.75,
                  simulate_replay: simulateReplay,
                  seed: 42,
                })
              }
              disabled={!selectedDocId || verifyMutation.isPending}
              className="qe-role-btn w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {verifyMutation.isPending ? "Verifying…" : "Verify Signature & Detect Threats"}
            </button>

            {verifyResult && (
              <div
                className={`space-y-2 rounded-xl border p-3.5 ${
                  verifyResult.result.signature_valid
                    ? "border-emerald-500/40 bg-emerald-500/10"
                    : "border-rose-500/40 bg-rose-500/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
                    {verifyResult.result.signature_valid ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-rose-400" />
                    )}
                    {verifyResult.result.threat_label}
                  </span>
                  <Badge variant={verifyResult.result.signature_valid ? "success" : "destructive"}>
                    {verifyResult.result.signature_valid ? "VALID" : verifyResult.result.severity.toUpperCase()}
                  </Badge>
                </div>
                <p className="text-[11.5px] text-slate-200">{verifyResult.result.recommendation}</p>
                <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
                  <div>
                    <span className="text-slate-400">QBER</span>
                    <p className="font-mono font-bold text-white">{(verifyResult.result.qber * 100).toFixed(2)}%</p>
                  </div>
                  <div>
                    <span className="text-slate-400">Fidelity</span>
                    <p className="font-mono font-bold text-white">{(verifyResult.result.mean_fidelity * 100).toFixed(2)}%</p>
                  </div>
                  <div>
                    <span className="text-slate-400">p-value</span>
                    <p className="font-mono font-bold text-white">{verifyResult.result.binomial_p_value.toExponential(2)}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transcript Table */}
      {verifyResult && (
        <div className="qe-panel rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Verification Invariant Checks</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void navigator.clipboard.writeText(JSON.stringify(verifyResult, null, 2))}
                className="flex items-center gap-1 rounded-lg border border-blue-500/30 bg-[#0d1c38] px-2.5 py-1 text-[11px] text-sky-300 hover:bg-blue-500/15"
              >
                <Copy className="h-3 w-3" />
                Copy JSON
              </button>
              <button
                type="button"
                onClick={() => setShowJson((v) => !v)}
                className="flex items-center gap-1 rounded-lg border border-blue-500/30 bg-[#0d1c38] px-2.5 py-1 text-[11px] text-sky-300 hover:bg-blue-500/15"
              >
                <Code2 className="h-3 w-3" />
                {showJson ? "Hide JSON" : "View JSON"}
              </button>
            </div>
          </div>
          {showJson && (
            <pre className="mb-4 max-h-72 overflow-auto rounded-xl border border-blue-500/20 bg-[#040a18] p-3 font-mono text-[11px] text-sky-200">
              {JSON.stringify(verifyResult, null, 2)}
            </pre>
          )}
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {verifyResult.result.verification_checks.map((c) => (
              <div
                key={c.name}
                className={`rounded-xl border p-3 text-xs ${
                  c.passed
                    ? "border-emerald-500/25 bg-emerald-500/5"
                    : "border-rose-500/35 bg-rose-500/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold text-white">{c.name}</span>
                  <Badge variant={c.passed ? "success" : "destructive"}>
                    {c.passed ? "PASS" : "FAIL"}
                  </Badge>
                </div>
                <p className="mt-1 text-[11px] text-slate-300">{c.detail}</p>
                <p className="mt-1 font-mono text-[10.5px] text-slate-400">
                  obs: {String(c.observed)} · exp: {String(c.expected)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
