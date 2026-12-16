import {useId} from 'react';

interface OrbitPlanetMarkProps {
  size?: number;
  className?: string;
}

/**
 * Canonical ORBIT identity mark: ALWAYS the ringed planet.
 * Adapts stroke/glow automatically to the active theme via CSS variables
 * (--orb-logo-primary, --orb-logo-secondary, --orb-logo-ring).
 */
export function OrbitPlanetMark({size = 26, className = ''}: OrbitPlanetMarkProps) {
  const uid = useId().replace(/:/g, '');
  const gradId = `orbit-planet-${uid}`;
  return (
    <svg
      viewBox="0 0 36 36"
      width={size}
      height={size}
      fill="none"
      className={`orb-planet-svg ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="6" x2="32" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--orb-logo-secondary, #38BDF8)" />
          <stop offset="100%" stopColor="var(--orb-logo-primary, #2563EB)" />
        </linearGradient>
      </defs>
      {/* Back arc of the planetary ring */}
      <path
        d="M5.2 22.8C2.5 21.3 2.7 17.7 6.8 14.3"
        stroke={`url(#${gradId})`}
        strokeWidth="2.3"
        strokeLinecap="round"
        opacity="0.72"
      />
      {/* Planet sphere */}
      <circle
        cx="18"
        cy="18"
        r="8.8"
        stroke={`url(#${gradId})`}
        strokeWidth="2.3"
        fill="var(--orb-logo-core, rgba(10, 16, 30, 0.72))"
      />
      {/* Front tilted orbital ring */}
      <path
        d="M4.5 23.6C8.8 25.8 18.7 23.2 26.2 17.6C31.9 13.4 33.4 10.2 31.3 8.8C29.7 7.7 26.5 8.5 23.6 10"
        stroke={`url(#${gradId})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Orbital satellite dot */}
      <circle cx="29.4" cy="10.2" r="1.9" fill="var(--orb-logo-primary, #38BDF8)" />
    </svg>
  );
}

interface OrbitLogoProps {
  variant?: 'compact' | 'hero';
  subtitle?: string;
  showWordmark?: boolean;
  className?: string;
}

export function OrbitLogo({
  variant = 'compact',
  subtitle,
  showWordmark = true,
  className = '',
}: OrbitLogoProps) {
  return (
    <span className={`orbit-brand orbit-brand--${variant} ${className}`.trim()}>
      <span className="orbit-brand-planet" aria-hidden="true">
        <OrbitPlanetMark size={variant === 'hero' ? 32 : 24} />
      </span>
      {showWordmark && (
        <span className="orbit-brand-text">
          <span className="orbit-brand-name">ORBIT</span>
          {subtitle && <span className="orbit-brand-sub orbit-truncate">{subtitle}</span>}
        </span>
      )}
    </span>
  );
}
