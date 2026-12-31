import { create } from "zustand";

export type ParticipantRoleId = "alice" | "bob" | "eve";

export interface ParticipantRoleMeta {
  id: ParticipantRoleId;
  name: string;
  title: string;
  description: string;
  accentHex: string;
}

export const PARTICIPANT_ROLES: Record<ParticipantRoleId, ParticipantRoleMeta> = {
  alice: {
    id: "alice",
    name: "Alice",
    title: "The Signer",
    description: "Prepares and sends the quantum digital signature.",
    accentHex: "#38bdf8",
  },
  bob: {
    id: "bob",
    name: "Bob",
    title: "The Verifier",
    description: "Receives and verifies the digital signature.",
    accentHex: "#818cf8",
  },
  eve: {
    id: "eve",
    name: "Eve",
    title: "The Attacker",
    description: "Attempts to forge, alter or intercept the signature.",
    accentHex: "#f43f5e",
  },
};

const ROLE_STORAGE_KEY = "quantumeye.selectedRole";

function readInitialRole(): ParticipantRoleId | null {
  try {
    const raw = window.localStorage.getItem(ROLE_STORAGE_KEY);
    if (raw === "alice" || raw === "bob" || raw === "eve") {
      return raw;
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return null;
}

interface AppState {
  sidebarCollapsed: boolean;
  selectedStage: string | null;
  selectedRole: ParticipantRoleId | null;
  highContrast: boolean;
  defaultQberAlert: number;
  defaultAlpha: number;
  toggleSidebar: () => void;
  setSelectedStage: (stage: string | null) => void;
  setSelectedRole: (role: ParticipantRoleId) => void;
  toggleHighContrast: () => void;
  setDetectionDefaults: (qberAlert: number, alpha: number) => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  selectedStage: null,
  selectedRole: readInitialRole(),
  highContrast: false,
  defaultQberAlert: 0.11,
  defaultAlpha: 0.05,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSelectedStage: (stage) => set({ selectedStage: stage }),
  setSelectedRole: (role) => {
    try {
      window.localStorage.setItem(ROLE_STORAGE_KEY, role);
    } catch {
      // Ignore storage access errors
    }
    set({ selectedRole: role });
  },
  toggleHighContrast: () =>
    set((state) => {
      const next = !state.highContrast;
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("contrast-125", next);
      }
      return { highContrast: next };
    }),
  setDetectionDefaults: (defaultQberAlert, defaultAlpha) =>
    set({ defaultQberAlert, defaultAlpha }),
}));
