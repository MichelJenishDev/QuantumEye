import { useState } from "react";
import { ArrowRight, Lock, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";

import roleAliceImg from "@/assets/role-alice.jpg";
import roleBobImg from "@/assets/role-bob.jpg";
import roleEveImg from "@/assets/role-eve.jpg";
import wireframeGlobeImg from "@/assets/wireframe-globe.jpg";
import { QuantumEyeLogo } from "@/components/branding/QuantumEyeLogo";
import { cn } from "@/lib/utils";
import {
  PARTICIPANT_ROLES,
  type ParticipantRoleId,
  useAppStore,
} from "@/store/useAppStore";

interface RoleCardConfig {
  id: ParticipantRoleId;
  image: string;
  titleColor: string;
  selectedBorder: string;
  idleBorder: string;
  selectedGlow: string;
  radioColor: string;
  fadeFrom: string;
}

const ROLE_CARDS: RoleCardConfig[] = [
  {
    id: "alice",
    image: roleAliceImg,
    titleColor: "text-sky-400",
    selectedBorder: "border-sky-400/90",
    idleBorder: "border-sky-500/35 hover:border-sky-400/70",
    selectedGlow: "shadow-[0_0_32px_rgba(56,189,248,0.45),inset_0_0_24px_rgba(56,189,248,0.12)]",
    radioColor: "bg-sky-400",
    fadeFrom: "from-[#061530] via-[#061530]/90 to-transparent",
  },
  {
    id: "bob",
    image: roleBobImg,
    titleColor: "text-indigo-400",
    selectedBorder: "border-indigo-400/90",
    idleBorder: "border-indigo-500/35 hover:border-indigo-400/70",
    selectedGlow: "shadow-[0_0_32px_rgba(129,140,248,0.42),inset_0_0_24px_rgba(129,140,248,0.12)]",
    radioColor: "bg-indigo-400",
    fadeFrom: "from-[#070f28] via-[#070f28]/90 to-transparent",
  },
  {
    id: "eve",
    image: roleEveImg,
    titleColor: "text-rose-400",
    selectedBorder: "border-pink-400/90",
    idleBorder: "border-pink-500/35 hover:border-pink-400/70",
    selectedGlow: "shadow-[0_0_32px_rgba(244,63,94,0.38),inset_0_0_24px_rgba(236,72,153,0.12)]",
    radioColor: "bg-pink-400",
    fadeFrom: "from-[#140a21] via-[#140a21]/90 to-transparent",
  },
];

export function RoleSelectionPage() {
  const navigate = useNavigate();
  const storedRole = useAppStore((s) => s.selectedRole);
  const setSelectedRole = useAppStore((s) => s.setSelectedRole);
  const [draftRole, setDraftRole] = useState<ParticipantRoleId>(storedRole ?? "alice");

  const handleConfirm = () => {
    setSelectedRole(draftRole);
    navigate("/");
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#020817] text-white">
      {/* Background grid & cosmic glows */}
      <div className="qe-grid-bg pointer-events-none absolute inset-0 opacity-60" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 10%, rgba(56,189,248,0.16), transparent 45%), radial-gradient(circle at 88% 22%, rgba(37,99,235,0.22), transparent 36%), radial-gradient(circle at 12% 24%, rgba(59,130,246,0.18), transparent 36%)",
        }}
      />

      {/* Faint ambient atom watermark top-left */}
      <div className="pointer-events-none absolute -left-8 top-10 opacity-[0.16]">
        <QuantumEyeLogo size={200} withEye={false} />
      </div>

      {/* Faint ambient padlock shield watermark top-right */}
      <div className="pointer-events-none absolute right-6 top-20 hidden opacity-25 md:block">
        <div className="relative flex h-36 w-32 items-center justify-center rounded-[40%] border border-sky-400/50 bg-blue-500/10 shadow-[0_0_50px_rgba(56,189,248,0.45)]">
          <Lock className="h-14 w-14 text-sky-300" />
        </div>
      </div>

      {/* Bottom-left glowing wireframe globe */}
      <img
        src={wireframeGlobeImg}
        alt=""
        aria-hidden="true"
        style={{
          maskImage: "radial-gradient(ellipse at 25% 80%, black 35%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 25% 80%, black 35%, transparent 75%)",
        }}
        className="pointer-events-none absolute bottom-0 left-0 h-[170px] w-[220px] object-contain object-left-bottom opacity-80 mix-blend-screen"
      />

      {/* Subtle circuit trace lines bottom-right */}
      <svg
        className="pointer-events-none absolute bottom-0 right-0 h-[180px] w-[300px] opacity-40"
        viewBox="0 0 300 180"
        fill="none"
        aria-hidden="true"
      >
        <path d="M300 40H210L170 80H90" stroke="#38bdf8" strokeWidth="1.5" />
        <path d="M300 90H230L195 125H130" stroke="#2563eb" strokeWidth="1.5" />
        <path d="M300 140H220L190 170H80" stroke="#38bdf8" strokeWidth="1.2" />
        <circle cx="90" cy="80" r="3" fill="#38bdf8" />
        <circle cx="130" cy="125" r="3" fill="#60a5fa" />
        <circle cx="80" cy="170" r="2.5" fill="#38bdf8" />
      </svg>

      {/* Top-right HUD Pill */}
      <div className="relative z-10 flex justify-end px-6 pt-5">
        <div className="rounded-md border border-sky-400/35 bg-[#061229]/80 px-4 py-1.5 text-[11px] font-medium tracking-wider text-slate-200 backdrop-blur-sm">
          Research  •  Simulate  •  Detect  •  Secure
        </div>
      </div>

      {/* Main Centered Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-[1160px] flex-1 flex-col items-center justify-center px-6 pb-4">
        {/* Hero Brand */}
        <div className="mb-7 flex flex-col items-center gap-3 text-center sm:flex-row sm:gap-6 sm:text-left">
          <QuantumEyeLogo size={132} withEye />
          <div>
            <h1 className="text-[40px] font-extrabold leading-none tracking-[0.06em] sm:text-[52px]">
              <span className="text-white">QUANTUM</span>{" "}
              <span className="bg-gradient-to-r from-sky-300 via-sky-400 to-blue-500 bg-clip-text text-transparent">
                EYE
              </span>
            </h1>
            <div className="mt-2.5 flex items-center justify-center gap-3 sm:justify-start">
              <span className="hidden h-px w-10 bg-sky-400/50 sm:block" />
              <p className="text-center text-[13.5px] leading-snug text-slate-200 sm:text-[14.5px]">
                Quantum-Inspired Cyber Threat Detection
                <br />
                for Digital Signature Security
              </p>
              <span className="hidden h-px w-10 bg-sky-400/50 sm:block" />
            </div>
          </div>
        </div>

        {/* Glowing Horizon Divider Bar */}
        <div className="relative mb-6 flex w-full items-center justify-center">
          <div className="h-[1.5px] flex-1 bg-gradient-to-r from-transparent via-sky-400/80 to-sky-400" />
          <div className="mx-3 flex flex-col items-center px-4 text-center">
            <div className="flex items-center gap-2.5">
              <Users className="h-6 w-6 text-sky-400" />
              <h2 className="text-[24px] font-bold tracking-tight text-white sm:text-[26px]">
                Select Your Role
              </h2>
            </div>
            <p className="mt-1 text-[13px] text-slate-300">
              Choose a participant in the Quantum Digital Signature protocol
            </p>
          </div>
          <div className="h-[1.5px] flex-1 bg-gradient-to-l from-transparent via-sky-400/80 to-sky-400" />
        </div>

        {/* Three Participant Cards */}
        <div className="grid w-full max-w-[1040px] gap-6 md:grid-cols-3">
          {ROLE_CARDS.map((card) => {
            const meta = PARTICIPANT_ROLES[card.id];
            const isSelected = draftRole === card.id;

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setDraftRole(card.id)}
                aria-pressed={isSelected}
                className={cn(
                  "group relative flex h-[356px] flex-col overflow-hidden rounded-2xl border-[1.75px] bg-[#071126]/95 text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
                  isSelected
                    ? `${card.selectedBorder} ${card.selectedGlow} -translate-y-0.5`
                    : card.idleBorder,
                )}
              >
                {/* Radio indicator top-left */}
                <span
                  className={cn(
                    "absolute left-3.5 top-3.5 z-20 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors",
                    isSelected ? "border-white bg-transparent" : "border-slate-300/75 bg-transparent",
                  )}
                >
                  {isSelected && (
                    <span className={cn("h-3 w-3 rounded-full", card.radioColor)} />
                  )}
                </span>

                {/* Portrait Artwork */}
                <div className="relative h-[238px] w-full overflow-hidden">
                  <img
                    src={card.image}
                    alt={`${meta.name} — ${meta.title}`}
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  {/* Smooth bottom gradient fade into card text area */}
                  <div
                    className={cn(
                      "pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t",
                      card.fadeFrom,
                    )}
                  />
                </div>

                {/* Role Info */}
                <div className="relative z-10 flex flex-1 flex-col items-center justify-start px-5 pb-5 pt-0.5">
                  <h3 className="text-[26px] font-bold leading-tight tracking-tight text-white">
                    {meta.name}
                  </h3>
                  <p className={cn("mt-0.5 text-[13.5px] font-semibold", card.titleColor)}>
                    {meta.title}
                  </p>
                  <div className="my-2.5 h-px w-full bg-white/15" />
                  <p className="max-w-[230px] text-[12.5px] leading-snug text-slate-200">
                    {meta.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Confirm CTA */}
        <button
          type="button"
          onClick={handleConfirm}
          className="qe-role-btn mt-7 flex items-center gap-2.5 rounded-full px-10 py-3 text-[15px] font-semibold text-white transition-all"
        >
          <ArrowRight className="h-4.5 w-4.5" />
          Confirm Role
        </button>
      </main>

      {/* Footer Tagline */}
      <footer className="relative z-10 mx-auto flex w-full max-w-[1040px] items-center gap-4 px-6 pb-5 pt-2">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-sky-400/50" />
        <p className="text-center text-[13px] tracking-wide text-slate-300">
          Explore the Quantum Frontier. Secure the Digital World.
        </p>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-sky-400/50" />
      </footer>
    </div>
  );
}
