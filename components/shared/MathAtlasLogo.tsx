'use client';

interface MathAtlasLogoProps {
  /** Size of the logo in pixels */
  size?: number;
  /** Custom class name */
  className?: string;
}

/**
 * MathAtlas geometric globe logo
 * A minimalist sphere with latitude/longitude grid lines
 */
export function MathAtlasLogo({ size = 48, className = '' }: MathAtlasLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="MathAtlas logo"
    >
      {/* Main circle outline */}
      <circle
        cx="32"
        cy="32"
        r="28"
        className="stroke-indigo-600 dark:stroke-indigo-400"
        strokeWidth="2"
        fill="none"
      />

      {/* Vertical ellipse (prime meridian) */}
      <ellipse
        cx="32"
        cy="32"
        rx="12"
        ry="28"
        className="stroke-indigo-600 dark:stroke-indigo-400"
        strokeWidth="1.5"
        fill="none"
      />

      {/* Horizontal line (equator) */}
      <ellipse
        cx="32"
        cy="32"
        rx="28"
        ry="8"
        className="stroke-indigo-600 dark:stroke-indigo-400"
        strokeWidth="1.5"
        fill="none"
      />

      {/* Upper latitude line */}
      <ellipse
        cx="32"
        cy="20"
        rx="22"
        ry="5"
        className="stroke-indigo-500/60 dark:stroke-indigo-400/60"
        strokeWidth="1"
        fill="none"
      />

      {/* Lower latitude line */}
      <ellipse
        cx="32"
        cy="44"
        rx="22"
        ry="5"
        className="stroke-indigo-500/60 dark:stroke-indigo-400/60"
        strokeWidth="1"
        fill="none"
      />

      {/* Secondary vertical ellipse */}
      <ellipse
        cx="32"
        cy="32"
        rx="24"
        ry="28"
        className="stroke-indigo-500/40 dark:stroke-indigo-400/40"
        strokeWidth="1"
        fill="none"
        transform="rotate(30 32 32)"
      />

      {/* Tertiary vertical ellipse */}
      <ellipse
        cx="32"
        cy="32"
        rx="24"
        ry="28"
        className="stroke-indigo-500/40 dark:stroke-indigo-400/40"
        strokeWidth="1"
        fill="none"
        transform="rotate(-30 32 32)"
      />
    </svg>
  );
}

