import {
  AlertTriangle,
  Atom,
  BarChart3,
  ChevronRight,
  FilePlus2,
  FileText,
  FlaskConical,
  Home,
  Settings,
  ShieldCheck,
} from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";

import { QuantumEyeLogo } from "@/components/branding/QuantumEyeLogo";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";

const navItems = [
  { label: "Dashboard", to: "/", icon: Home, roles: ["all"] },
  { label: "New Experiment", to: "/experiments", icon: FilePlus2, roles: ["alice", "researcher"] },
  { label: "Quantum Simulation", to: "/quantum-simulation", icon: Atom, roles: ["alice", "researcher"] },
  { label: "QDS Protocol", to: "/qds-protocol", icon: ShieldCheck, roles: ["alice", "bob", "researcher"] },
  { label: "Attack Simulation", to: "/attack-simulation", icon: FlaskConical, roles: ["eve", "researcher"] },
  { label: "Threat Detection", to: "/threat-detection", icon: AlertTriangle, roles: ["bob", "eve", "researcher"] },
  { label: "Analytics", to: "/analytics", icon: BarChart3, roles: ["all"] },
  { label: "Reports", to: "/reports", icon: FileText, roles: ["all"] },
  { label: "Settings", to: "/settings", icon: Settings, roles: ["all"] },
];

export function Sidebar() {
  const navigate = useNavigate();
  const selectedRole = useAppStore((s) => s.selectedRole);
  const activeRoleKey = selectedRole ?? "researcher";
  const visibleNavItems = navItems.filter(
    (item) => item.roles.includes("all") || item.roles.includes(activeRoleKey),
  );

  return (
    <aside className="relative flex h-full w-[228px] shrink-0 flex-col border-r border-blue-500/15 bg-[#040c1d]/95 px-3 pb-3 pt-3.5 backdrop-blur-md">
      {/* Brand Header */}
      <div className="mb-3.5 flex flex-col items-center text-center">
        <QuantumEyeLogo size={68} withEye className="mb-1" />
        <p className="text-[18px] font-bold tracking-tight text-white">QuantumEye</p>
        <p className="mt-0.5 text-[10px] leading-tight text-slate-400">
          Quantum-Inspired Cyber Threat Detection
        </p>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto pr-0.5" aria-label="Primary navigation">
        {visibleNavItems.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              cn(
                "group flex items-center gap-3 rounded-xl px-3.5 py-2 text-[13px] font-medium transition-all duration-150",
                isActive
                  ? "qe-nav-active text-white"
                  : "text-slate-300/85 hover:bg-blue-500/10 hover:text-white",
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={cn(
                    "h-[17px] w-[17px] shrink-0 transition-colors",
                    isActive
                      ? "text-white"
                      : "text-slate-400 group-hover:text-sky-300",
                  )}
                />
                <span className="truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom Tagline Card */}
      <div className="mt-2.5 rounded-xl border border-blue-500/20 bg-gradient-to-b from-[#0b1933]/90 to-[#060e21]/95 px-3 py-2 text-center shadow-inner">
        <div className="mx-auto mb-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 shadow-[0_0_16px_rgba(34,197,94,0.45)]">
          <ShieldCheck className="h-4.5 w-4.5 text-emerald-400" />
        </div>
        <p className="text-[11.5px] font-semibold tracking-tight text-white">
          Secure. Simulate. Detect.
        </p>
        <p className="mt-0.5 text-[9.5px] text-slate-400">
          Powered by Quantum Intelligence
        </p>
      </div>

      {/* User Profile / Role Switcher */}
      <button
        type="button"
        onClick={() => navigate("/roles")}
        className="mt-3 flex w-full items-center gap-2.5 rounded-xl border border-slate-800/70 bg-slate-900/60 px-2.5 py-2 text-left transition-colors hover:border-cyan-500/40 hover:bg-slate-900"
        title="Switch QDS participant role"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-teal-600 text-xs font-bold text-slate-950">
          MJ
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[12.5px] font-semibold text-white">Michel Jenish</p>
          <p className="truncate text-[10.5px] text-slate-400">Security Analyst</p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
      </button>
    </aside>
  );
}
