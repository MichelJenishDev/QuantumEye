import { cn } from "@/lib/utils";

interface QuantumEyeLogoProps {
  className?: string;
  size?: number;
  withEye?: boolean;
}

/**
 * Crisp scalable SVG emblem combining three quantum orbitals with a glowing iris eye.
 */
export function QuantumEyeLogo({
  className,
  size = 56,
  withEye = true,
}: QuantumEyeLogoProps) {
  const gradId = withEye ? "qe-eye-orbit" : "qe-atom-orbit";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0 overflow-visible", className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="12" y1="10" x2="128" y2="110" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38bdf8" />
          <stop offset="0.5" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#a855f7" />
        </linearGradient>
        <radialGradient id="qe-iris-glow" cx="50%" cy="50%" r="50%">
          <stop stopColor="#67e8f9" />
          <stop offset="0.45" stopColor="#2563eb" />
          <stop offset="1" stopColor="#0f172a" />
        </radialGradient>
        <filter id="qe-soft-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter="url(#qe-soft-glow)">
        {/* Three tilted quantum orbital rings */}
        <ellipse
          cx="70"
          cy="60"
          rx="58"
          ry="21"
          transform="rotate(-32 70 60)"
          stroke={`url(#${gradId})`}
          strokeWidth="2.4"
          opacity="0.95"
        />
        <ellipse
          cx="70"
          cy="60"
          rx="58"
          ry="21"
          transform="rotate(32 70 60)"
          stroke={`url(#${gradId})`}
          strokeWidth="2.4"
          opacity="0.92"
        />
        <ellipse
          cx="70"
          cy="60"
          rx="20"
          ry="50"
          stroke={`url(#${gradId})`}
          strokeWidth="2"
          opacity="0.58"
        />

        {/* Orbiting electron nodes */}
        <circle cx="24" cy="31" r="3.4" fill="#38bdf8" />
        <circle cx="116" cy="89" r="3.2" fill="#a855f7" />
        <circle cx="70" cy="10" r="3" fill="#67e8f9" />
        <circle cx="24" cy="88" r="2.8" fill="#60a5fa" />
        <circle cx="116" cy="32" r="2.8" fill="#38bdf8" />

        {withEye ? (
          <>
            {/* Eye almond outline */}
            <path
              d="M36 60C45.5 44.5 57 39 70 39C83 39 94.5 44.5 104 60C94.5 75.5 83 81 70 81C57 81 45.5 75.5 36 60Z"
              fill="#07122a"
              fillOpacity="0.92"
              stroke="#60a5fa"
              strokeWidth="2.4"
            />
            {/* Iris */}
            <circle cx="70" cy="60" r="15.5" fill="url(#qe-iris-glow)" stroke="#67e8f9" strokeWidth="1.4" />
            {/* Radial iris detail ring */}
            <circle
              cx="70"
              cy="60"
              r="11.5"
              stroke="#93c5fd"
              strokeWidth="1"
              strokeDasharray="2 3"
              opacity="0.85"
            />
            {/* Pupil */}
            <circle cx="70" cy="60" r="6.2" fill="#030712" />
            {/* Specular highlight */}
            <circle cx="74.5" cy="55.5" r="2.4" fill="#e0f2fe" />
          </>
        ) : (
          <circle cx="70" cy="60" r="8" fill="#38bdf8" />
        )}
      </g>
    </svg>
  );
}
