import { useId } from 'react';
import '../styles/orbit-logo.css';

interface OrbitPlanetMarkProps {
  size?: number;
  className?: string;
}

/**
 * Detect whether a project/website entry represents ORBIT 777 itself
 * so Dashboard, Projects and Hero emblems render the live animated logo.
 */
export function isOrbit777Site(url?: string, name?: string): boolean {
  const normalizedName = (name ?? '').replace(/[\s_-]+/g, '').toUpperCase();
  if (normalizedName === 'ORBIT777') return true;
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return (
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') &&
      parsed.port === '5777'
    );
  } catch {
    return false;
  }
}

function SatelliteEyeball({
  clipId,
  scleraId,
  irisId,
  lidTopId,
  lidBotId,
  isBack = false,
}: {
  clipId: string;
  scleraId: string;
  irisId: string;
  lidTopId: string;
  lidBotId: string;
  isBack?: boolean;
}) {
  return (
    /* Counter-rotate +34deg so the eyelid always opens/closes vertically */
    <g transform="rotate(34)" opacity={isBack ? 0.84 : 1}>
      {/* Soft shadow halo */}
      <circle cx="0" cy="0.7" r="9.6" fill="rgba(10, 4, 14, 0.42)" />
      {/* Mini eyeball sclera + iris + eyelids clipped to the circular sphere */}
      <g clipPath={`url(#${clipId})`}>
        <circle cx="0" cy="0" r="9.5" fill={`url(#${scleraId})`} />
        {/* Tiny organic edge veins */}
        <path
          d="M 5.6 -6.5 Q 4.5 -4.2 6.8 -2.8 M 7.2 3.2 Q 5.2 2.8 4.4 5.8"
          stroke="#9d293a"
          strokeWidth="0.65"
          strokeLinecap="round"
          fill="none"
          opacity="0.72"
        />
        {/* Green iris + pupil */}
        <circle cx="-1.3" cy="0.2" r="5.35" fill="#2c5915" />
        <circle cx="-1.3" cy="0.2" r="4.6" fill={`url(#${irisId})`} />
        <circle cx="-1.4" cy="0.2" r="2.75" fill="#170607" />
        {/* Specular highlight */}
        <circle cx="-3.1" cy="-1.7" r="1.25" fill="#ffffff" opacity="0.92" />
        <circle cx="-0.2" cy="-2.2" r="0.55" fill="#ffffff" opacity="0.7" />
        {/* Lower-right shading */}
        <path
          d="M -6.5 7.5 A 9.5 9.5 0 0 0 8.5 -5.2 A 8.4 8.4 0 0 1 -6.5 7.5 Z"
          fill="rgba(45, 22, 34, 0.34)"
        />
        {/* Upper fleshy eyelid (closes down) */}
        <g className="orb-sat-lid-top">
          <path
            d="M -11 -12 L 11 -12 L 11 1.6 Q 0 4.6 -11 1.6 Z"
            fill={`url(#${lidTopId})`}
          />
          <path
            d="M -10.5 1.4 Q 0 4.6 10.5 1.4"
            stroke="#240812"
            strokeWidth="1.25"
            strokeLinecap="round"
            fill="none"
          />
          {/* Subtle upper eyelid highlight crease */}
          <path
            d="M -7 -2.4 Q 0 -0.3 7 -2.4"
            stroke="rgba(255, 210, 218, 0.28)"
            strokeWidth="0.7"
            strokeLinecap="round"
            fill="none"
          />
        </g>
        {/* Lower fleshy eyelid (closes up to meet upper lid) */}
        <g className="orb-sat-lid-bot">
          <path
            d="M -11 12 L 11 12 L 11 -1.2 Q 0 -3.4 -11 -1.2 Z"
            fill={`url(#${lidBotId})`}
          />
          <path
            d="M -10.5 -1.1 Q 0 -3.2 10.5 -1.1"
            stroke="#240812"
            strokeWidth="0.95"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </g>
      {/* Crisp subtle rim */}
      <circle
        cx="0"
        cy="0"
        r="9.4"
        stroke={isBack ? 'rgba(62, 22, 36, 0.6)' : 'rgba(130, 44, 62, 0.45)'}
        strokeWidth="0.6"
        fill="none"
      />
    </g>
  );
}

/**
 * Canonical ORBIT 777 animated identity mark:
 * Cosmic eyeball-planet with organic crimson vein orbital rings,
 * expressive moving main eye, and a blinking satellite eyeball orbiting in 3D.
 */
export function OrbitPlanetMark({ size = 26, className = '' }: OrbitPlanetMarkProps) {
  const uid = useId().replace(/:/g, '');
  const scleraId = `orb-sclera-${uid}`;
  const irisId = `orb-iris-${uid}`;
  const pupilId = `orb-pupil-${uid}`;
  const corneaId = `orb-cornea-${uid}`;
  const veinGradId = `orb-vein-${uid}`;
  const mainClipId = `orb-main-clip-${uid}`;
  const satBackClipId = `orb-sat-back-clip-${uid}`;
  const satFrontClipId = `orb-sat-front-clip-${uid}`;
  const satScleraId = `orb-sat-sclera-${uid}`;
  const lidTopId = `orb-lid-top-${uid}`;
  const lidBotId = `orb-lid-bot-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      fill="none"
      className={`orb-planet-svg ${className}`.trim()}
      aria-hidden="true"
    >
      <defs>
        {/* Main sclera 3D sphere shading */}
        <radialGradient id={scleraId} cx="38%" cy="32%" r="68%" fx="34%" fy="28%">
          <stop offset="0%" stopColor="#fffef8" />
          <stop offset="50%" stopColor="#f4ece2" />
          <stop offset="78%" stopColor="#dacac3" />
          <stop offset="93%" stopColor="#b2989e" />
          <stop offset="100%" stopColor="#846b75" />
        </radialGradient>

        {/* Satellite sclera */}
        <radialGradient id={satScleraId} cx="36%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fffdf7" />
          <stop offset="58%" stopColor="#ece1d8" />
          <stop offset="88%" stopColor="#bda5a6" />
          <stop offset="100%" stopColor="#8a6f77" />
        </radialGradient>

        {/* Vibrant emerald-lime iris */}
        <radialGradient id={irisId} cx="46%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#bdf564" />
          <stop offset="48%" stopColor="#82cf34" />
          <stop offset="82%" stopColor="#4f961d" />
          <stop offset="100%" stopColor="#2e6012" />
        </radialGradient>

        {/* Deep dark mahogany-black pupil */}
        <radialGradient id={pupilId} cx="44%" cy="42%" r="60%">
          <stop offset="0%" stopColor="#1b0707" />
          <stop offset="68%" stopColor="#2e0e0b" />
          <stop offset="92%" stopColor="#491713" />
          <stop offset="100%" stopColor="#140405" />
        </radialGradient>

        {/* Glossy upper-left corneal reflection */}
        <linearGradient id={corneaId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.46" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>

        {/* Crimson orbital vein ring gradient */}
        <linearGradient id={veinGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c53d4c" />
          <stop offset="45%" stopColor="#942333" />
          <stop offset="100%" stopColor="#5e1320" />
        </linearGradient>

        {/* Upper & lower eyelid gradients */}
        <linearGradient id={lidTopId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#541a2a" />
          <stop offset="65%" stopColor="#8f3649" />
          <stop offset="100%" stopColor="#b04a5d" />
        </linearGradient>
        <linearGradient id={lidBotId} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#441322" />
          <stop offset="100%" stopColor="#7a2c3e" />
        </linearGradient>

        <clipPath id={mainClipId}>
          <circle cx="0" cy="0" r="29.8" />
        </clipPath>
        <clipPath id={satBackClipId}>
          <circle cx="0" cy="0" r="9.45" />
        </clipPath>
        <clipPath id={satFrontClipId}>
          <circle cx="0" cy="0" r="9.45" />
        </clipPath>
      </defs>

      {/* Subtle tiny cosmic sparkles (matching reference bottom-right mood) */}
      <path
        className="orb-eye-star"
        d="M 103 77 L 104.5 81.5 L 109 83 L 104.5 84.5 L 103 89 L 101.5 84.5 L 97 83 L 101.5 81.5 Z"
        fill="#6ee7b7"
      />
      <path
        className="orb-eye-star is-alt"
        d="M 96 94 L 97.1 97.1 L 100.2 98.2 L 97.1 99.3 L 96 102.4 L 94.9 99.3 L 91.8 98.2 L 94.9 97.1 Z"
        fill="#c084fc"
      />

      {/* Whole eyeball + tilted orbital system floats gently together */}
      <g className="orb-eye-float">
        <g transform="translate(60 60)">
          {/* ── 1. BACK HALF OF CRIMSON VEIN ORBITAL RINGS (behind main eyeball) ── */}
          <g transform="rotate(-34)" className="orb-vein-rings">
            {/* Primary back vein arc */}
            <path
              d="M -48 0 C -48 -11.5 -24 -17.5 0 -16.8 C 25 -16 48 -10.5 48 0"
              stroke={`url(#${veinGradId})`}
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.88"
            />
            {/* Secondary intertwined organic strand */}
            <path
              d="M -46.5 1.8 C -42 -9 -19 -20 4 -15.2 C 24 -11 43 -13 47.5 -1.4"
              stroke="#b63747"
              strokeWidth="1.35"
              strokeLinecap="round"
              fill="none"
              opacity="0.78"
            />
            {/* Delicate third tendril */}
            <path
              d="M -45 -2.2 C -32 -15 -8 -14 14 -18.2 C 32 -21.2 46 -9 48.2 1.2"
              stroke="#6e1625"
              strokeWidth="1.05"
              strokeLinecap="round"
              fill="none"
              opacity="0.82"
            />
          </g>

          {/* ── 2. BACK SATELLITE EYEBALL (visible only when passing behind main eye) ── */}
          <g transform="rotate(-34)">
            <g className="orb-sat-back-layer">
              <g className="orb-sat-mover">
                <SatelliteEyeball
                  clipId={satBackClipId}
                  scleraId={satScleraId}
                  irisId={irisId}
                  lidTopId={lidTopId}
                  lidBotId={lidBotId}
                  isBack
                />
              </g>
            </g>
          </g>

          {/* ── 3. MAIN EYEBALL PLANET ── */}
          <g>
            {/* Subtle outer depth shadow */}
            <circle cx="1.2" cy="2.2" r="30.2" fill="rgba(7, 3, 12, 0.44)" />

            <g clipPath={`url(#${mainClipId})`}>
              {/* Sclera sphere */}
              <circle cx="0" cy="0" r="30" fill={`url(#${scleraId})`} />

              {/* Organic branching sclera blood veins (inspired directly by reference art) */}
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {/* Top & upper-right veins */}
                <path
                  d="M -4 -30.5 C -3 -26 -6 -25 -5 -22 M -4 -26.8 C -1 -25.5 0.5 -24.5 1.8 -22.5"
                  stroke="#9c2535"
                  strokeWidth="1.5"
                />
                <path
                  d="M 10 -29.5 C 8.5 -24.5 12 -22 10.5 -17.5 M 10 -24 C 13 -22.5 15 -21 16.5 -18.5 M 9.5 -20.5 C 7 -19.2 5.8 -18 4.8 -16"
                  stroke="#9a2333"
                  strokeWidth="1.65"
                />
                <path
                  d="M 22 -22.5 C 18 -19.5 19.5 -16 15.5 -13.5 M 19 -17.5 C 22 -16 24 -14.5 26 -12.5"
                  stroke="#a92d3d"
                  strokeWidth="1.4"
                />
                {/* Right & lower-right veins */}
                <path
                  d="M 30.5 -5 C 25.5 -3.5 23.5 -6.2 19.5 -3.8 M 25 -4.2 C 23 -1.5 21.5 0.2 19 1.6"
                  stroke="#9a2434"
                  strokeWidth="1.45"
                />
                <path
                  d="M 29.5 10 C 24.5 9.2 22.8 12.2 18.2 11.2 M 23.5 10.8 C 21.8 13.8 20.5 15.8 18 17.5 M 25 9.5 C 23.2 7.2 21.5 6.4 19.4 5.8"
                  stroke="#922131"
                  strokeWidth="1.6"
                />
                {/* Bottom & lower-left veins */}
                <path
                  d="M 12 29 C 11 24.2 13.5 21.8 11.5 18.2 M 12.2 24 C 9.4 22.8 7.5 21.8 6 20"
                  stroke="#9a2535"
                  strokeWidth="1.4"
                />
                <path
                  d="M -6 30 C -5 25 -8 23.2 -6.5 19.8 M -6.2 25.4 C -3.5 24 -2 22.5 -0.8 20.6"
                  stroke="#a32b3b"
                  strokeWidth="1.3"
                />
                <path
                  d="M -21 22 C -17.5 19.2 -18.5 16.5 -15 14.8"
                  stroke="#ab3242"
                  strokeWidth="1.15"
                  opacity="0.82"
                />
              </g>

              {/* ── MOVING IRIS + PUPIL GROUP (expressive saccadic gaze) ── */}
              <g className="orb-eye-gaze">
                {/* Dark green outer limbal ring */}
                <circle cx="0" cy="0" r="17.2" fill="#2a5614" />
                {/* Main emerald-lime iris */}
                <circle cx="0" cy="0" r="15.8" fill={`url(#${irisId})`} />

                {/* Sunburst / zig-zag radial iris texture (just like uploaded illustration) */}
                <polygon
                  points="0,-14.6 2.2,-11.4 5.6,-13.5 6.3,-9.8 10.3,-10.3 9.8,-6.3 13.5,-5.6 11.4,-2.2 14.6,0 11.4,2.2 13.5,5.6 9.8,6.3 10.3,10.3 6.3,9.8 5.6,13.5 2.2,11.4 0,14.6 -2.2,11.4 -5.6,13.5 -6.3,9.8 -10.3,10.3 -9.8,6.3 -13.5,5.6 -11.4,2.2 -14.6,0 -11.4,-2.2 -13.5,-5.6 -9.8,-6.3 -10.3,-10.3 -6.3,-9.8 -5.6,-13.5 -2.2,-11.4"
                  fill="#b8f566"
                  opacity="0.46"
                />
                <circle cx="0" cy="0" r="11.4" fill="#63b128" opacity="0.55" />

                {/* Alive breathing pupil */}
                <g className="orb-eye-pupil">
                  <circle cx="0" cy="0" r="9.6" fill={`url(#${pupilId})`} />
                  <circle
                    cx="0"
                    cy="0"
                    r="9.3"
                    stroke="#591c15"
                    strokeWidth="0.9"
                    fill="none"
                    opacity="0.7"
                  />
                </g>

                {/* Subtle lower-right emerald internal sheen inside iris */}
                <path
                  d="M 4.5 12.6 A 13.4 13.4 0 0 0 13 3.8 A 10.8 10.8 0 0 1 4.5 12.6 Z"
                  fill="#d4ff85"
                  opacity="0.48"
                />
              </g>

              {/* ── CORNEA GLOSS & SPECULAR HIGHLIGHTS (anchored to light source for 3D glass realism) ── */}
              <ellipse
                cx="-8.5"
                cy="-8.5"
                rx="13.5"
                ry="10.2"
                transform="rotate(-32 -8.5 -8.5)"
                fill={`url(#${corneaId})`}
              />
              <circle cx="-11.5" cy="-12.2" r="4.1" fill="#ffffff" opacity="0.94" />
              <circle cx="-16.2" cy="-6.8" r="2.0" fill="#ffffff" opacity="0.88" />

              {/* Lower-right crescent 3D sphere shading */}
              <path
                d="M -18 24.5 A 30 30 0 0 0 25 -17.5 A 27.5 27.5 0 0 1 -18 24.5 Z"
                fill="rgba(52, 26, 40, 0.28)"
              />
            </g>

            {/* Clean organic contour rim */}
            <circle
              cx="0"
              cy="0"
              r="29.8"
              stroke="rgba(122, 34, 52, 0.52)"
              strokeWidth="0.9"
              fill="none"
            />
          </g>

          {/* ── 4. FRONT HALF OF CRIMSON VEIN ORBITAL RINGS (crossing in front of main eyeball) ── */}
          <g transform="rotate(-34)" className="orb-vein-rings">
            {/* Primary thick organic crimson vein ring */}
            <path
              d="M 48 0 C 48 11.5 24 17.8 0 16.6 C -25 15.5 -48 10.5 -48 0"
              stroke={`url(#${veinGradId})`}
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />
            {/* Intertwined bright crimson vein filament */}
            <path
              d="M 47.2 -1.2 C 41 12 18 19.6 -5 15 C -26 10.8 -42 14.5 -47.6 1.5"
              stroke="#cf4454"
              strokeWidth="1.4"
              strokeLinecap="round"
              fill="none"
              opacity="0.88"
            />
            {/* Third fine dark maroon vein loop */}
            <path
              d="M 45.5 2.4 C 33 15.5 9 13.8 -14 18.4 C -33 21.6 -46 9.5 -48 -1"
              stroke="#6c1625"
              strokeWidth="1.15"
              strokeLinecap="round"
              fill="none"
              opacity="0.86"
            />
            {/* Subtle highlight thread along the frontmost bulge */}
            <path
              d="M 22 14.8 C 7 17.8 -10 17.5 -24 14.4"
              stroke="#f27d87"
              strokeWidth="0.7"
              strokeLinecap="round"
              fill="none"
              opacity="0.55"
            />
          </g>

          {/* ── 5. FRONT SATELLITE EYEBALL (visible only when passing in front of main eye) ── */}
          <g transform="rotate(-34)">
            <g className="orb-sat-front-layer">
              <g className="orb-sat-mover">
                <SatelliteEyeball
                  clipId={satFrontClipId}
                  scleraId={satScleraId}
                  irisId={irisId}
                  lidTopId={lidTopId}
                  lidBotId={lidBotId}
                />
              </g>
            </g>
          </g>
        </g>
      </g>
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
        <OrbitPlanetMark size={variant === 'hero' ? 38 : 28} />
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
