import {useId} from 'react';

export type WaveVariant = 'hero-right' | 'corner-br' | 'bottom-edge' | 'tree-corner' | 'banner-right';

interface OrbitWaveDecorProps {
  variant?: WaveVariant;
  className?: string;
}

/**
 * Pure SVG luminous multi-ribbon wave accent powered by theme CSS tokens:
 * - Cobalto: deep electric cobalt -> vibrant azure -> luminous cyan silk ribbons
 * - Neon scuro: neon lime -> electric cyan -> vivid violet silk ribbons
 * Strictly positioned in decorative margins (pointer-events: none; z-index: 0)
 * so text, tree lines, and controls remain 100% legible.
 */
export function OrbitWaveDecor({variant = 'corner-br', className = ''}: OrbitWaveDecorProps) {
  const uid = useId().replace(/:/g, '');
  const g1 = `ow-g1-${uid}`;
  const g2 = `ow-g2-${uid}`;
  const g3 = `ow-g3-${uid}`;
  const core = `ow-core-${uid}`;
  const blur = `ow-b-${uid}`;
  const softBlur = `ow-sb-${uid}`;

  if (variant === 'hero-right') {
    return (
      <svg
        className={`orb-wave orb-wave--hero-right ${className}`.trim()}
        viewBox="0 0 420 160"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={g1} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0.22" />
            <stop offset="42%" stopColor="var(--orb-wave-2)" stopOpacity="0.96" />
            <stop offset="100%" stopColor="var(--orb-wave-3)" stopOpacity="1" />
          </linearGradient>
          <linearGradient id={g2} x1="10%" y1="95%" x2="100%" y2="8%">
            <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0.1" />
            <stop offset="45%" stopColor="var(--orb-wave-2)" stopOpacity="0.72" />
            <stop offset="100%" stopColor="var(--orb-wave-3)" stopOpacity="0.94" />
          </linearGradient>
          <linearGradient id={g3} x1="0%" y1="100%" x2="100%" y2="20%">
            <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0.35" />
            <stop offset="55%" stopColor="var(--orb-wave-2)" stopOpacity="0.88" />
            <stop offset="100%" stopColor="var(--orb-wave-3)" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id={core} x1="15%" y1="90%" x2="100%" y2="5%">
            <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0.2" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0.88" />
            <stop offset="100%" stopColor="var(--orb-wave-3)" stopOpacity="0.95" />
          </linearGradient>
          <filter id={blur} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
          <filter id={softBlur} x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>
        {/* Broad luminous bloom */}
        <path
          d="M22 152C108 134 166 78 242 60C316 42 364 16 420 -4L420 160L12 160Z"
          fill={`url(#${g2})`}
          filter={`url(#${blur})`}
        />
        {/* Sculpted translucent wave crest */}
        <path
          d="M68 156C148 128 198 76 276 58C338 44 378 22 420 0L420 160L54 160Z"
          fill={`url(#${g3})`}
          opacity="0.48"
        />
        {/* Glowing neon spine */}
        <path
          d="M44 148C130 120 184 66 264 48C328 33 372 14 420 -2"
          stroke={`url(#${g1})`}
          strokeWidth="6"
          strokeLinecap="round"
          filter={`url(#${softBlur})`}
        />
        <path
          d="M44 148C130 120 184 66 264 48C328 33 372 14 420 -2"
          stroke={`url(#${core})`}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Secondary silk filaments */}
        <path
          d="M78 156C160 130 216 86 292 70C346 58 386 38 420 18"
          stroke={`url(#${g1})`}
          strokeWidth="2.6"
          strokeOpacity="0.88"
        />
        <path
          d="M118 160C196 138 252 104 324 90C366 82 396 66 420 48"
          stroke={`url(#${g1})`}
          strokeWidth="1.6"
          strokeOpacity="0.62"
        />
      </svg>
    );
  }

  if (variant === 'bottom-edge') {
    return (
      <svg
        className={`orb-wave orb-wave--bottom-edge ${className}`.trim()}
        viewBox="0 0 800 64"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={g1} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0.16" />
            <stop offset="28%" stopColor="var(--orb-wave-2)" stopOpacity="0.96" />
            <stop offset="66%" stopColor="var(--orb-wave-3)" stopOpacity="0.98" />
            <stop offset="100%" stopColor="var(--orb-wave-1)" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id={core} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0.12" />
            <stop offset="35%" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="70%" stopColor="var(--orb-wave-3)" stopOpacity="0.92" />
            <stop offset="100%" stopColor="var(--orb-wave-1)" stopOpacity="0.1" />
          </linearGradient>
          <filter id={blur} x="-5%" y="-40%" width="110%" height="180%">
            <feGaussianBlur stdDeviation="6.5" />
          </filter>
          <filter id={softBlur} x="-5%" y="-40%" width="110%" height="180%">
            <feGaussianBlur stdDeviation="2.5" />
          </filter>
        </defs>
        <path
          d="M0 48C165 18 315 56 475 30C615 8 715 40 800 20L800 64L0 64Z"
          fill={`url(#${g1})`}
          opacity="0.52"
          filter={`url(#${blur})`}
        />
        <path
          d="M0 46C165 16 315 54 475 28C615 6 715 38 800 18"
          stroke={`url(#${g1})`}
          strokeWidth="4.6"
          filter={`url(#${softBlur})`}
        />
        <path
          d="M0 46C165 16 315 54 475 28C615 6 715 38 800 18"
          stroke={`url(#${core})`}
          strokeWidth="1.9"
        />
        <path
          d="M0 54C195 34 355 58 525 40C655 26 735 46 800 32"
          stroke={`url(#${g1})`}
          strokeWidth="1.5"
          strokeOpacity="0.75"
        />
      </svg>
    );
  }

  if (variant === 'banner-right') {
    return (
      <svg
        className={`orb-wave orb-wave--banner-right ${className}`.trim()}
        viewBox="0 0 560 120"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={g1} x1="0%" y1="95%" x2="100%" y2="8%">
            <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0" />
            <stop offset="28%" stopColor="var(--orb-wave-1)" stopOpacity="0.88" />
            <stop offset="62%" stopColor="var(--orb-wave-2)" stopOpacity="0.98" />
            <stop offset="100%" stopColor="var(--orb-wave-3)" stopOpacity="1" />
          </linearGradient>
          <linearGradient id={core} x1="15%" y1="90%" x2="100%" y2="10%">
            <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0" />
            <stop offset="48%" stopColor="#ffffff" stopOpacity="0.86" />
            <stop offset="100%" stopColor="var(--orb-wave-3)" stopOpacity="0.96" />
          </linearGradient>
          <filter id={blur} x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <filter id={softBlur} x="-10%" y="-30%" width="120%" height="160%">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
        </defs>
        <path
          d="M24 118C145 102 212 42 332 34C424 28 492 8 560 0L560 120L24 120Z"
          fill={`url(#${g1})`}
          opacity="0.46"
          filter={`url(#${blur})`}
        />
        <path
          d="M42 114C162 94 222 36 342 28C432 22 496 6 560 -2"
          stroke={`url(#${g1})`}
          strokeWidth="5.4"
          filter={`url(#${softBlur})`}
        />
        <path
          d="M42 114C162 94 222 36 342 28C432 22 496 6 560 -2"
          stroke={`url(#${core})`}
          strokeWidth="2.1"
        />
        <path
          d="M96 118C208 100 268 58 380 48C456 42 512 24 560 14"
          stroke={`url(#${g1})`}
          strokeWidth="1.9"
          strokeOpacity="0.78"
        />
        <path
          d="M168 120C272 106 326 76 426 68C486 63 528 50 560 40"
          stroke={`url(#${g1})`}
          strokeWidth="1.2"
          strokeOpacity="0.54"
        />
      </svg>
    );
  }

  if (variant === 'tree-corner') {
    return (
      <svg
        className={`orb-wave orb-wave--tree-corner ${className}`.trim()}
        viewBox="0 0 280 185"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={g1} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0.96" />
            <stop offset="50%" stopColor="var(--orb-wave-2)" stopOpacity="0.98" />
            <stop offset="100%" stopColor="var(--orb-wave-3)" stopOpacity="1" />
          </linearGradient>
          <linearGradient id={core} x1="0%" y1="100%" x2="100%" y2="5%">
            <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0.88" />
            <stop offset="52%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="var(--orb-wave-3)" stopOpacity="0.96" />
          </linearGradient>
          <filter id={blur} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="10" />
          </filter>
          <filter id={softBlur} x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="3.4" />
          </filter>
        </defs>
        <path
          d="M6 178C78 136 154 142 212 96C248 68 266 36 278 2L280 185L0 185Z"
          fill={`url(#${g1})`}
          opacity="0.46"
          filter={`url(#${blur})`}
        />
        <path
          d="M10 176C82 132 158 138 216 92C250 64 266 36 278 6"
          stroke={`url(#${g1})`}
          strokeWidth="5.2"
          strokeLinecap="round"
          filter={`url(#${softBlur})`}
        />
        <path
          d="M10 176C82 132 158 138 216 92C250 64 266 36 278 6"
          stroke={`url(#${core})`}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M42 182C114 150 174 152 228 112C254 92 268 70 278 44"
          stroke={`url(#${g1})`}
          strokeWidth="2"
          strokeOpacity="0.82"
        />
        <path
          d="M84 184C150 162 200 162 242 130C260 116 270 100 279 78"
          stroke={`url(#${g1})`}
          strokeWidth="1.4"
          strokeOpacity="0.62"
        />
      </svg>
    );
  }

  return (
    <svg
      className={`orb-wave orb-wave--corner-br ${className}`.trim()}
      viewBox="0 0 320 165"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={g1} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0.18" />
          <stop offset="48%" stopColor="var(--orb-wave-2)" stopOpacity="0.95" />
          <stop offset="100%" stopColor="var(--orb-wave-3)" stopOpacity="1" />
        </linearGradient>
        <linearGradient id={core} x1="15%" y1="95%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="var(--orb-wave-1)" stopOpacity="0.1" />
          <stop offset="52%" stopColor="#ffffff" stopOpacity="0.82" />
          <stop offset="100%" stopColor="var(--orb-wave-3)" stopOpacity="0.96" />
        </linearGradient>
        <filter id={blur} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id={softBlur} x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>
      <path
        d="M20 160C106 136 164 96 232 62C272 42 300 20 320 -2L320 165L20 165Z"
        fill={`url(#${g1})`}
        opacity="0.46"
        filter={`url(#${blur})`}
      />
      <path
        d="M36 156C120 130 174 90 238 58C276 38 302 18 320 0"
        stroke={`url(#${g1})`}
        strokeWidth="5"
        filter={`url(#${softBlur})`}
      />
      <path
        d="M36 156C120 130 174 90 238 58C276 38 302 18 320 0"
        stroke={`url(#${core})`}
        strokeWidth="2"
      />
      <path
        d="M84 164C158 140 208 110 264 82C290 68 308 54 320 38"
        stroke={`url(#${g1})`}
        strokeWidth="1.8"
        strokeOpacity="0.74"
      />
      <path
        d="M140 165C202 148 246 126 288 104C304 95 314 86 320 74"
        stroke={`url(#${g1})`}
        strokeWidth="1.2"
        strokeOpacity="0.52"
      />
    </svg>
  );
}
