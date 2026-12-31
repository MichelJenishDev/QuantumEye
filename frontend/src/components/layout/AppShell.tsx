import { Outlet } from "react-router-dom";

import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";

export function AppShell() {
  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-[#030816] text-foreground">
      {/* Ambient cosmic blue orbital arc & subtle quantum grid matching reference */}
      <div className="qe-grid-bg pointer-events-none absolute inset-0 opacity-65" />
      <svg
        className="pointer-events-none absolute -top-24 right-0 h-[360px] w-[760px] opacity-90"
        viewBox="0 0 760 360"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="qe-arc-bloom" cx="62%" cy="18%" r="58%">
            <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#0f2964" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#030816" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="qe-arc-stroke" x1="180" y1="260" x2="620" y2="10" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2563eb" stopOpacity="0" />
            <stop offset="0.4" stopColor="#3b82f6" stopOpacity="0.9" />
            <stop offset="0.7" stopColor="#38bdf8" stopOpacity="0.95" />
            <stop offset="1" stopColor="#60a5fa" stopOpacity="0" />
          </linearGradient>
          <filter id="qe-arc-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>
        <rect width="760" height="360" fill="url(#qe-arc-bloom)" />
        <path
          d="M210 340C310 190 470 90 730 15"
          stroke="url(#qe-arc-stroke)"
          strokeWidth="12"
          filter="url(#qe-arc-blur)"
          opacity="0.65"
        />
        <path
          d="M210 340C310 190 470 90 730 15"
          stroke="url(#qe-arc-stroke)"
          strokeWidth="2.5"
        />
      </svg>

      <Sidebar />

      <div className="relative z-10 flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar />
        <main className="flex-1 overflow-y-auto px-7 pb-6 pt-1">
          <div className="mx-auto max-w-[1440px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
