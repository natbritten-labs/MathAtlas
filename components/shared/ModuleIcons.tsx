import type { ModuleId } from '@/lib/modules';

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Group Theory - Cayley diagram icon
 */
export function GroupTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Cayley diagram of the symmetries of a triangle: two triangles of turns, joined by flips */}
      <g stroke="currentColor" strokeWidth="0.75">
        <line x1="16" y1="4" x2="16" y2="12" />
        <line x1="4.7" y1="24.5" x2="12" y2="20.6" />
        <line x1="27.3" y1="24.5" x2="20" y2="20.6" />
      </g>
      <polygon points="16,4 27.3,24.5 4.7,24.5" className="stroke-teal-500" strokeWidth="1.8" strokeLinejoin="round" />
      <polygon points="16,12 20,20.6 12,20.6" className="stroke-amber-500" strokeWidth="1.8" strokeLinejoin="round" />
      <g className="fill-teal-500" stroke="currentColor" strokeWidth="0.5">
        <circle cx="16" cy="4" r="2.6" />
        <circle cx="4.7" cy="24.5" r="2.6" />
        <circle cx="27.3" cy="24.5" r="2.6" />
      </g>
      <g className="fill-amber-500" stroke="currentColor" strokeWidth="0.5">
        <circle cx="16" cy="12" r="2" />
        <circle cx="12" cy="20.6" r="2" />
        <circle cx="20" cy="20.6" r="2" />
      </g>
    </svg>
  );
}

/**
 * Galois Theory - Polynomial roots on complex plane
 */
export function GaloisTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Axes */}
      <line x1="16" y1="4" x2="16" y2="28" stroke="currentColor" strokeWidth="1" opacity="0.3" />
      <line x1="4" y1="16" x2="28" y2="16" stroke="currentColor" strokeWidth="1" opacity="0.3" />

      {/* Unit circle */}
      <circle cx="16" cy="16" r="10" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.2" />

      {/* Roots of unity (5th roots) - representing Galois symmetry */}
      <circle cx="26" cy="16" r="2.5" className="fill-purple-500" />
      <circle cx="19.1" cy="6.9" r="2.5" className="fill-purple-400" />
      <circle cx="9.1" cy="9.1" r="2.5" className="fill-purple-500" />
      <circle cx="9.1" cy="22.9" r="2.5" className="fill-purple-400" />
      <circle cx="19.1" cy="25.1" r="2.5" className="fill-purple-500" />

      {/* Connecting lines showing symmetry */}
      <path
        d="M26,16 L19.1,6.9 L9.1,9.1 L9.1,22.9 L19.1,25.1 Z"
        stroke="currentColor"
        strokeWidth="1"
        fill="none"
        opacity="0.4"
      />
    </svg>
  );
}

/**
 * Complex Analysis - Spiral on complex plane
 */
export function ComplexAnalysisIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Axes */}
      <line x1="16" y1="4" x2="16" y2="28" stroke="currentColor" strokeWidth="1" opacity="0.3" />
      <line x1="4" y1="16" x2="28" y2="16" stroke="currentColor" strokeWidth="1" opacity="0.3" />

      {/* Logarithmic spiral - e^(a+bi) */}
      <path
        d="M16,16
           C18,14 20,13 21,14
           C23,15 23,18 21,20
           C18,23 13,22 12,18
           C11,13 15,9 20,10
           C26,11 28,18 25,24"
        className="stroke-orange-500"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />

      {/* Center point */}
      <circle cx="16" cy="16" r="2" className="fill-orange-600" />
    </svg>
  );
}

/**
 * Topology - Trefoil knot
 */
export function TopologyIcon({ className = '', size = 32 }: IconProps) {
  // A torus: the outline of a doughnut with its hole, and one meridian circle round the tube.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <ellipse cx="16" cy="16" rx="13" ry="8.5" className="stroke-purple-500 dark:stroke-purple-300" strokeWidth="2.4" />
      <path d="M 9.5 15 C 12.5 18.6 19.5 18.6 22.5 15" className="stroke-purple-500 dark:stroke-purple-300" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 11.5 16.8 C 13.5 14.6 18.5 14.6 20.5 16.8" className="stroke-purple-500 dark:stroke-purple-300" strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="16" cy="20.9" rx="1.9" ry="3.6" className="stroke-purple-300 dark:stroke-purple-600" strokeWidth="1.4" />
    </svg>
  );
}

/**
 * Graph Theory - Connected graph
 */
export function GraphTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Edges */}
      <line x1="8" y1="8" x2="24" y2="8" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
      <line x1="8" y1="8" x2="8" y2="24" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
      <line x1="8" y1="8" x2="16" y2="18" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
      <line x1="24" y1="8" x2="16" y2="18" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
      <line x1="24" y1="8" x2="24" y2="24" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
      <line x1="8" y1="24" x2="16" y2="18" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
      <line x1="8" y1="24" x2="24" y2="24" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
      <line x1="24" y1="24" x2="16" y2="18" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />

      {/* Vertices */}
      <circle cx="8" cy="8" r="3" className="fill-teal-500" />
      <circle cx="24" cy="8" r="3" className="fill-teal-400" />
      <circle cx="8" cy="24" r="3" className="fill-teal-500" />
      <circle cx="24" cy="24" r="3" className="fill-teal-400" />
      <circle cx="16" cy="18" r="3.5" className="fill-teal-600" />
    </svg>
  );
}

/**
 * Proof Techniques - QED / Tombstone with logical implication
 */
export function ProofTechniquesIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Implication arrow */}
      <path
        d="M6,12 L20,12"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.5"
      />
      <path
        d="M16,8 L20,12 L16,16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.5"
      />

      {/* Therefore dots (∴) */}
      <circle cx="8" cy="20" r="1.5" className="fill-rose-500" />
      <circle cx="14" cy="20" r="1.5" className="fill-rose-500" />
      <circle cx="11" cy="26" r="1.5" className="fill-rose-500" />

      {/* QED square (tombstone) */}
      <rect x="20" y="18" width="8" height="8" className="fill-rose-500" rx="1" />
    </svg>
  );
}

/**
 * Linear Algebra - Grid transformation with vectors
 */
export function LinearAlgebraIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Transformed grid lines */}
      <line x1="4" y1="24" x2="16" y2="8" stroke="currentColor" strokeWidth="1" opacity="0.2" />
      <line x1="10" y1="26" x2="22" y2="10" stroke="currentColor" strokeWidth="1" opacity="0.2" />
      <line x1="16" y1="28" x2="28" y2="12" stroke="currentColor" strokeWidth="1" opacity="0.2" />
      <line x1="4" y1="24" x2="28" y2="20" stroke="currentColor" strokeWidth="1" opacity="0.2" />
      <line x1="8" y1="18" x2="26" y2="14" stroke="currentColor" strokeWidth="1" opacity="0.2" />

      {/* Basis vector 1 (blue) */}
      <line x1="8" y1="22" x2="20" y2="18" className="stroke-indigo-500" strokeWidth="2.5" strokeLinecap="round" />
      <polygon points="20,18 16,17 17,20" className="fill-indigo-500" />

      {/* Basis vector 2 (purple) */}
      <line x1="8" y1="22" x2="14" y2="10" className="stroke-violet-500" strokeWidth="2.5" strokeLinecap="round" />
      <polygon points="14,10 12,14 15,13" className="fill-violet-500" />

      {/* Origin point */}
      <circle cx="8" cy="22" r="2" className="fill-indigo-600" />
    </svg>
  );
}

/**
 * Number Theory - Prime sieve grid pattern
 */
export function NumberTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Grid of dots representing integers */}
      {/* Non-primes (dimmed) */}
      <circle cx="6" cy="6" r="1.5" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <circle cx="14" cy="6" r="1.5" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <circle cx="22" cy="6" r="1.5" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <circle cx="6" cy="14" r="1.5" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <circle cx="22" cy="14" r="1.5" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <circle cx="14" cy="22" r="1.5" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <circle cx="22" cy="22" r="1.5" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />
      <circle cx="6" cy="22" r="1.5" stroke="currentColor" strokeWidth="0.5" opacity="0.2" />

      {/* Primes (highlighted in amber) */}
      <circle cx="10" cy="6" r="2.5" className="fill-amber-500" />
      <circle cx="18" cy="6" r="2.5" className="fill-amber-400" />
      <circle cx="26" cy="6" r="2.5" className="fill-amber-500" />
      <circle cx="10" cy="14" r="2.5" className="fill-amber-600" />
      <circle cx="18" cy="14" r="2.5" className="fill-amber-400" />
      <circle cx="26" cy="14" r="2.5" className="fill-amber-500" />
      <circle cx="10" cy="22" r="2.5" className="fill-amber-500" />
      <circle cx="26" cy="22" r="2.5" className="fill-amber-400" />

      {/* Diagonal pattern hint (connecting some primes) */}
      <line x1="10" y1="6" x2="18" y2="14" stroke="currentColor" strokeWidth="0.5" opacity="0.15" />
      <line x1="18" y1="6" x2="26" y2="14" stroke="currentColor" strokeWidth="0.5" opacity="0.15" />
      <line x1="10" y1="14" x2="18" y2="6" stroke="currentColor" strokeWidth="0.5" opacity="0.15" />
    </svg>
  );
}

/**
 * Real Analysis - Epsilon-delta limit on number line
 */
export function RealAnalysisIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* The band that ε allows around the value, and the stretch δ that answers it */}
      <rect x="4" y="11" width="25" height="7" className="fill-violet-400" opacity="0.28" />
      <rect x="12" y="4" width="8" height="23" className="fill-sky-400" opacity="0.24" />
      <path d="M4 11H29M4 18H29" className="stroke-violet-500 dark:stroke-violet-400" strokeWidth="1" strokeDasharray="2 1.6" />

      {/* Axes */}
      <path d="M4 4V27H29" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.45" />

      {/* The curve stays inside the band above the stretch */}
      <path d="M5 25C9 24 10 17.5 13 16C15.5 14.7 17 14.4 19 12.8C22 10.4 23 6 28 5" className="stroke-emerald-500" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="16" cy="14.6" r="2.3" className="fill-amber-400" />
      <path d="M12 27H20" className="stroke-sky-500" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/* Old AlgebraicGeometryIcon removed — replaced with violet version at end of file */

/**
 * Differential Geometry - Curved surface with curvature lines
 */
export function DifferentialGeometryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Surface (saddle-like shape) */}
      <path
        d="M4,20 Q10,8 16,16 Q22,24 28,12"
        className="stroke-teal-500"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M4,24 Q10,12 16,20 Q22,28 28,16"
        className="stroke-teal-400"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Curvature lines (u-direction) */}
      <path
        d="M8,14 Q12,10 16,14 Q20,18 24,14"
        stroke="currentColor"
        strokeWidth="1"
        fill="none"
        opacity="0.3"
      />
      <path
        d="M6,18 Q10,14 16,18 Q22,22 26,18"
        stroke="currentColor"
        strokeWidth="1"
        fill="none"
        opacity="0.3"
      />

      {/* Normal vector */}
      <line x1="16" y1="16" x2="16" y2="6" className="stroke-teal-600" strokeWidth="2" strokeLinecap="round" />
      <polygon points="16,4 14,8 18,8" className="fill-teal-600" />

      {/* Tangent vectors at point */}
      <line x1="16" y1="16" x2="22" y2="14" className="stroke-cyan-500" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="16" y1="16" x2="12" y2="12" className="stroke-cyan-500" strokeWidth="1.5" strokeLinecap="round" />

      {/* Point on surface */}
      <circle cx="16" cy="16" r="2.5" className="fill-teal-500" />
    </svg>
  );
}

/**
 * Fourier Analysis - Epicycles / rotating circles
 */
export function FourierIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Outer circle (main epicycle) */}
      <circle cx="16" cy="16" r="10" className="stroke-indigo-400" strokeWidth="1.5" fill="none" />

      {/* Second epicycle */}
      <circle cx="22" cy="12" r="5" className="stroke-violet-400" strokeWidth="1.5" fill="none" />

      {/* Third epicycle */}
      <circle cx="25" cy="9" r="2.5" className="stroke-purple-400" strokeWidth="1.5" fill="none" />

      {/* Rotating arms */}
      <line x1="16" y1="16" x2="22" y2="12" className="stroke-indigo-500" strokeWidth="1.5" />
      <line x1="22" y1="12" x2="25" y2="9" className="stroke-violet-500" strokeWidth="1.5" />
      <line x1="25" y1="9" x2="27" y2="8" className="stroke-purple-500" strokeWidth="1.5" />

      {/* Center points */}
      <circle cx="16" cy="16" r="1.5" className="fill-indigo-500" />
      <circle cx="22" cy="12" r="1" className="fill-violet-500" />
      <circle cx="25" cy="9" r="1" className="fill-purple-500" />

      {/* Drawing point */}
      <circle cx="27" cy="8" r="2" className="fill-pink-500" />

      {/* Traced path hint */}
      <path
        d="M27,8 Q28,12 26,18 Q22,26 14,26 Q6,26 6,16"
        className="stroke-pink-400"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
        opacity="0.6"
        strokeDasharray="2,2"
      />
    </svg>
  );
}

/**
 * Algorithms - Binary tree with monoid structure
 */
export function AlgorithmsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Bars being sorted: a rising staircase with the last two about to swap */}
      <rect x="4" y="19" width="4" height="9" rx="1" className="fill-indigo-300" />
      <rect x="10" y="15" width="4" height="13" rx="1" className="fill-indigo-400" />
      <rect x="16" y="11" width="4" height="17" rx="1" className="fill-indigo-400" />
      <rect x="22" y="17" width="4" height="11" rx="1" className="fill-indigo-500" />
      <path d="M18 8 C19 3, 25 3, 24 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      <path d="M22 11.5 L24 14 L26 11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
    </svg>
  );
}

/**
 * Data Structures - a small search tree above the array that stores it
 */
export function DataStructuresIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M16 7 L9 15 M16 7 L23 15" className="stroke-cyan-400" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16" cy="6.5" r="3.5" className="fill-cyan-400" />
      <circle cx="9" cy="15" r="3" className="fill-cyan-500" />
      <circle cx="23" cy="15" r="3" className="fill-cyan-500" />
      <rect x="3.5" y="22" width="25" height="6.5" rx="1.2" className="stroke-cyan-300" strokeWidth="1.4" />
      <path d="M9.75 22 V28.5 M16 22 V28.5 M22.25 22 V28.5" className="stroke-cyan-300" strokeWidth="1.4" />
      <rect x="11" y="23.5" width="3.75" height="3.5" rx="0.5" className="fill-cyan-400" />
    </svg>
  );
}

export function QuantumIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Central nucleus */}
      <circle cx="16" cy="16" r="3" className="fill-cyan-500" />

      {/* Orbital ring 1 - horizontal ellipse */}
      <ellipse cx="16" cy="16" rx="12" ry="5" className="stroke-cyan-400" strokeWidth="1.5" fill="none" />

      {/* Orbital ring 2 - tilted ellipse */}
      <ellipse cx="16" cy="16" rx="12" ry="5" className="stroke-blue-400" strokeWidth="1.5" fill="none" transform="rotate(60 16 16)" />

      {/* Orbital ring 3 - tilted ellipse */}
      <ellipse cx="16" cy="16" rx="12" ry="5" className="stroke-indigo-400" strokeWidth="1.5" fill="none" transform="rotate(-60 16 16)" />

      {/* Electron dots on orbits */}
      <circle cx="28" cy="16" r="1.5" className="fill-cyan-300" />
      <circle cx="10" cy="6.5" r="1.5" className="fill-blue-300" />
      <circle cx="10" cy="25.5" r="1.5" className="fill-indigo-300" />

      {/* Qubit state arrows hint */}
      <line x1="16" y1="14" x2="16" y2="11" className="stroke-white" strokeWidth="1" strokeLinecap="round" />
      <line x1="15" y1="12" x2="16" y2="11" className="stroke-white" strokeWidth="1" strokeLinecap="round" />
      <line x1="17" y1="12" x2="16" y2="11" className="stroke-white" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Fluid Dynamics - Flowing streamlines with water drop
 */
export function FluidDynamicsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Flowing streamlines */}
      <path
        d="M4,10 Q10,6 16,10 Q22,14 28,10"
        className="stroke-blue-400"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M4,16 Q10,12 16,16 Q22,20 28,16"
        className="stroke-blue-500"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M4,22 Q10,18 16,22 Q22,26 28,22"
        className="stroke-blue-400"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />

      {/* Vortex swirl */}
      <path
        d="M16,14 Q19,13 20,16 Q21,19 18,19 Q15,19 15,17"
        className="stroke-cyan-400"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />

      {/* Velocity arrow hints */}
      <polygon points="27,9 29,10 27,11" className="fill-blue-400" />
      <polygon points="27,15 29,16 27,17" className="fill-blue-500" />
      <polygon points="27,21 29,22 27,23" className="fill-blue-400" />
    </svg>
  );
}

/**
 * Relativity - A light cone, with one life curving up through the present moment
 */
export function RelativityIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M5,6 L27,26 A11,2.8 0 0 1 5,26 L27,6 A11,2.8 0 0 0 5,6 Z" className="fill-amber-500" opacity="0.22" />
      <path d="M5,6 L27,26 M27,6 L5,26" className="stroke-amber-500" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="16" cy="6" rx="11" ry="2.8" className="stroke-amber-500" strokeWidth="1.6" />
      <ellipse cx="16" cy="26" rx="11" ry="2.8" className="stroke-amber-500" strokeWidth="1.6" />
      <path d="M13,27 C13.5,22 16,19 16,16 S18.5,10 19,5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16" cy="16" r="2.4" fill="currentColor" />
    </svg>
  );
}

/**
 * Functional Analysis - A function standing over its shadow, at a right angle
 */
export function FunctionalAnalysisIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M3,27 L22,27 L29,20 L10,20 Z" className="fill-fuchsia-500" opacity="0.2" />
      <path d="M5,9 C8,2 11,2 14,8 S20,14 23,7 S27,4 28,4" className="stroke-fuchsia-500" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M7,24.5 C10,21.5 13,21.5 16,23.5 S22,25 25,22" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M15.5,12 V22" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2.2" />
    </svg>
  );
}

/**
 * Convexity and Polytopes - A solid with no dents and the shape it keeps inside
 */
export function ConvexityAndPolytopesIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M16,2.5 L27.7,9.2 V22.8 L16,29.5 L4.3,22.8 V9.2 Z" className="stroke-rose-500" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M16,10.5 L20.8,13.2 V18.8 L16,21.5 L11.2,18.8 V13.2 Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M16,2.5 V10.5 M27.7,9.2 L20.8,13.2 M27.7,22.8 L20.8,18.8 M16,29.5 V21.5 M4.3,22.8 L11.2,18.8 M4.3,9.2 L11.2,13.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Chaos - Two paths that start together and end apart
 */
export function ChaosIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M3,16 C7,6 10,6 13,16 S19,26 22,15 S27,6 29,5" className="stroke-fuchsia-500" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M3,16 C7,6.4 10,6.4 13,16 S18,24 21,19 S26,22 29,27" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="3 2.4" />
      <circle cx="3.4" cy="16" r="2.2" className="fill-fuchsia-500" />
    </svg>
  );
}

/**
 * Number Systems - Systems inside systems: a dot, a line, a plane and a ring round them all
 */
export function NumberSystemsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <circle cx="16" cy="16" r="13" className="stroke-cyan-500" strokeWidth="2" />
      <circle cx="16" cy="18.6" r="9.2" className="stroke-cyan-500" strokeWidth="1.8" opacity="0.75" />
      <circle cx="16" cy="21.2" r="5.4" className="fill-cyan-500" opacity="0.3" />
      <circle cx="16" cy="21.2" r="5.4" className="stroke-cyan-500" strokeWidth="1.6" />
      <circle cx="16" cy="23" r="1.9" fill="currentColor" />
      <circle cx="16" cy="12.5" r="1.4" fill="currentColor" />
      <circle cx="16" cy="6.2" r="1.4" fill="currentColor" />
    </svg>
  );
}

/**
 * Cosmology - The universe growing from a point, with galaxies drifting apart
 */
export function CosmologyIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M4,16 C6,9.5 11,9 16,8.5 C21,8 24,6.5 26,3.5 V28.5 C24,25.5 21,24 16,23.5 C11,23 6,22.5 4,16 Z" className="fill-cyan-500" opacity="0.2" />
      <path d="M26,3.5 C24,6.5 21,8 16,8.5 C11,9 6,9.5 4,16 C6,22.5 11,23 16,23.5 C21,24 24,25.5 26,28.5" className="stroke-cyan-500" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="26" cy="16" rx="3" ry="12.5" className="stroke-cyan-500" strokeWidth="1.6" />
      <g fill="currentColor">
        <circle cx="10.5" cy="14.5" r="1.1" />
        <circle cx="11" cy="18.5" r="1.1" />
        <circle cx="18" cy="12.5" r="1.6" />
        <circle cx="18.5" cy="19.5" r="1.6" />
      </g>
    </svg>
  );
}

/**
 * Hyperbolic Geometry - Poincare disk with geodesic arcs
 */
export function HyperbolicGeometryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Boundary circle (Poincare disk) */}
      <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.3" />

      {/* Geodesic arcs (circular arcs orthogonal to boundary) */}
      <path
        d="M4,16 Q10,10 16,4"
        className="stroke-indigo-400"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M4,16 Q10,22 16,28"
        className="stroke-indigo-400"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M16,4 Q22,10 28,16"
        className="stroke-violet-400"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M16,28 Q22,22 28,16"
        className="stroke-violet-400"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />

      {/* Inner geodesic (hyperbolic "triangle") */}
      <path
        d="M10,10 Q16,13 22,10"
        className="stroke-indigo-500"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M22,10 Q19,18 16,24"
        className="stroke-indigo-500"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M16,24 Q13,18 10,10"
        className="stroke-indigo-500"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />

      {/* Vertices */}
      <circle cx="10" cy="10" r="2" className="fill-indigo-500" />
      <circle cx="22" cy="10" r="2" className="fill-violet-500" />
      <circle cx="16" cy="24" r="2" className="fill-indigo-600" />
    </svg>
  );
}

/**
 * Lie Groups & Lie Algebras - Concentric rotation rings
 */
export function LieGroupsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Outer rotation ring */}
      <ellipse cx="16" cy="16" rx="12" ry="5" className="stroke-rose-400" strokeWidth="1.5" fill="none" />
      {/* Middle rotation ring (tilted) */}
      <ellipse cx="16" cy="16" rx="12" ry="5" className="stroke-rose-500" strokeWidth="1.5" fill="none" transform="rotate(60 16 16)" />
      {/* Inner rotation ring (tilted opposite) */}
      <ellipse cx="16" cy="16" rx="12" ry="5" className="stroke-rose-600" strokeWidth="1.5" fill="none" transform="rotate(-60 16 16)" />

      {/* Arrow hints on rings showing rotation direction */}
      <circle cx="28" cy="16" r="1.5" className="fill-rose-400" />
      <circle cx="10" cy="6.5" r="1.5" className="fill-rose-500" />
      <circle cx="10" cy="25.5" r="1.5" className="fill-rose-600" />

      {/* Center point (identity element) */}
      <circle cx="16" cy="16" r="2.5" className="fill-rose-500" />
    </svg>
  );
}

/**
 * Particle Physics - Collision event / atom with tracks
 */
export function ParticlePhysicsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Collision point burst */}
      <circle cx="16" cy="16" r="3" className="fill-rose-500" />

      {/* Particle tracks radiating outward */}
      <path
        d="M16,16 L6,6"
        className="stroke-rose-400"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M16,16 L26,7"
        className="stroke-blue-400"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M16,16 L28,18"
        className="stroke-rose-400"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M16,16 L24,26"
        className="stroke-amber-400"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M16,16 L8,26"
        className="stroke-blue-400"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M16,16 L4,18"
        className="stroke-emerald-400"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Curved tracks (in magnetic field) */}
      <path
        d="M16,16 Q20,10 26,12"
        className="stroke-rose-300"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M16,16 Q12,22 6,22"
        className="stroke-amber-300"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />

      {/* Track endpoints (detected particles) */}
      <circle cx="6" cy="6" r="1.5" className="fill-rose-400" />
      <circle cx="26" cy="7" r="1.5" className="fill-blue-400" />
      <circle cx="28" cy="18" r="1.5" className="fill-rose-400" />
      <circle cx="24" cy="26" r="1.5" className="fill-amber-400" />
      <circle cx="8" cy="26" r="1.5" className="fill-blue-400" />
      <circle cx="26" cy="12" r="1" className="fill-rose-300" />
    </svg>
  );
}

export function FractalsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Main Mandelbrot cardioid shape */}
      <path
        d="M12,16 Q8,10 12,6 Q18,4 22,8 Q26,14 22,20 Q18,26 12,24 Q6,22 6,16 Q6,10 12,8"
        className="stroke-emerald-500"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />

      {/* Smaller bulb */}
      <circle cx="6" cy="16" r="3" className="stroke-cyan-400" strokeWidth="1.5" fill="none" />

      {/* Spiral detail (self-similarity hint) */}
      <path
        d="M22,12 Q24,10 26,12 Q28,14 26,16 Q24,18 23,16"
        className="stroke-teal-400"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />

      {/* Smaller spiral */}
      <path
        d="M26,12 Q27,11 28,12"
        className="stroke-cyan-300"
        strokeWidth="1"
        fill="none"
        strokeLinecap="round"
      />

      {/* Dots suggesting infinite detail */}
      <circle cx="28" cy="10" r="0.8" className="fill-emerald-400" />
      <circle cx="29" cy="9" r="0.5" className="fill-cyan-400" />
      <circle cx="4" cy="14" r="1" className="fill-teal-400" />
      <circle cx="3" cy="16" r="0.6" className="fill-cyan-300" />

      {/* Chaos butterfly hint (Lorenz) */}
      <path
        d="M14,14 Q16,12 18,14"
        className="stroke-emerald-300"
        strokeWidth="1"
        fill="none"
        opacity="0.7"
      />
      <path
        d="M14,18 Q16,20 18,18"
        className="stroke-emerald-300"
        strokeWidth="1"
        fill="none"
        opacity="0.7"
      />
    </svg>
  );
}

/**
 * Category Theory - Commutative triangle with morphism arrows
 */
export function CategoryTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Triangle vertices: A (top), B (bottom-left), C (bottom-right) */}
      {/* Arrow A -> B */}
      <line x1="9" y1="8" x2="6" y2="22" className="stroke-indigo-400" strokeWidth="1.5" />
      <polygon points="6,22 7,18 9,19" className="fill-indigo-400" />

      {/* Arrow B -> C */}
      <line x1="8" y1="24" x2="22" y2="24" className="stroke-indigo-500" strokeWidth="1.5" />
      <polygon points="22,24 18,22 18,26" className="fill-indigo-500" />

      {/* Arrow A -> C (diagonal, the composite) */}
      <line x1="12" y1="7" x2="23" y2="21" className="stroke-violet-500" strokeWidth="2" strokeDasharray="3,2" />
      <polygon points="24,22 20,20 22,23" className="fill-violet-500" />

      {/* Vertices */}
      <circle cx="10" cy="6" r="3" className="fill-indigo-500" />
      <circle cx="6" cy="24" r="3" className="fill-indigo-400" />
      <circle cx="24" cy="24" r="3" className="fill-violet-500" />

      {/* Labels */}
      <text x="10" y="8" textAnchor="middle" fontSize="4" className="fill-white" fontWeight="bold">A</text>
      <text x="6" y="26" textAnchor="middle" fontSize="4" className="fill-white" fontWeight="bold">B</text>
      <text x="24" y="26" textAnchor="middle" fontSize="4" className="fill-white" fontWeight="bold">C</text>
    </svg>
  );
}

/**
 * Topological Data Analysis - Point cloud with simplicial complex
 */
export function TDAIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Triangular 2-simplex (filled) */}
      <path
        d="M8,24 L16,8 L24,24 Z"
        className="fill-cyan-200 dark:fill-cyan-800"
        opacity="0.4"
      />

      {/* Edges of outer triangle */}
      <line x1="8" y1="24" x2="16" y2="8" className="stroke-cyan-400" strokeWidth="1.5" />
      <line x1="16" y1="8" x2="24" y2="24" className="stroke-cyan-400" strokeWidth="1.5" />
      <line x1="24" y1="24" x2="8" y2="24" className="stroke-cyan-400" strokeWidth="1.5" />

      {/* Inner edges connecting to center point */}
      <line x1="8" y1="24" x2="16" y2="18" className="stroke-cyan-500" strokeWidth="1" opacity="0.6" />
      <line x1="24" y1="24" x2="16" y2="18" className="stroke-cyan-500" strokeWidth="1" opacity="0.6" />
      <line x1="16" y1="8" x2="16" y2="18" className="stroke-cyan-500" strokeWidth="1" opacity="0.6" />

      {/* Growing radius circles (filtration hint) */}
      <circle cx="8" cy="24" r="4" className="stroke-cyan-300" strokeWidth="0.5" fill="none" opacity="0.3" />
      <circle cx="16" cy="8" r="4" className="stroke-cyan-300" strokeWidth="0.5" fill="none" opacity="0.3" />
      <circle cx="24" cy="24" r="4" className="stroke-cyan-300" strokeWidth="0.5" fill="none" opacity="0.3" />

      {/* Vertices (points) */}
      <circle cx="8" cy="24" r="2.5" className="fill-cyan-500" />
      <circle cx="16" cy="8" r="2.5" className="fill-cyan-400" />
      <circle cx="24" cy="24" r="2.5" className="fill-cyan-500" />
      <circle cx="16" cy="18" r="2" className="fill-cyan-600" />

      {/* Extra scattered points suggesting point cloud */}
      <circle cx="6" cy="16" r="1.5" className="fill-cyan-300" opacity="0.7" />
      <circle cx="26" cy="16" r="1.5" className="fill-cyan-300" opacity="0.7" />
    </svg>
  );
}

/**
 * Partial Differential Equations - A bump sinking and spreading
 */
export function PartialDifferentialEquationsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M3,26 C11,26 12,5 16,5 S21,26 29,26" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="3 2.4" />
      <path d="M3,25 C9,24 11,12 16,12 S23,24 29,25" className="stroke-indigo-400" strokeWidth="2" strokeLinecap="round" />
      <path d="M3,22.5 C9,21 12,18 16,18 S23,21 29,22.5" className="stroke-indigo-500" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Differential Equations - Flow field / phase portrait icon
 */
export function DiffEquationsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Flow field arrows suggesting a spiral/sink */}
      <path d="M6 8 C8 10, 12 12, 16 16" className="stroke-sky-400" strokeWidth="1.5" fill="none" />
      <path d="M26 6 C24 10, 20 13, 16 16" className="stroke-sky-500" strokeWidth="1.5" fill="none" />
      <path d="M28 22 C25 20, 20 18, 16 16" className="stroke-sky-400" strokeWidth="1.5" fill="none" />
      <path d="M6 26 C9 23, 12 19, 16 16" className="stroke-sky-500" strokeWidth="1.5" fill="none" />

      {/* Spiral trajectory */}
      <path
        d="M22 10 C24 13, 22 18, 18 20 C14 22, 10 20, 10 16 C10 13, 13 11, 16 12 C18 13, 18 15, 16 16"
        className="stroke-sky-300"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />

      {/* Center equilibrium point */}
      <circle cx="16" cy="16" r="2" className="fill-sky-400" />

      {/* Arrow heads on flow lines */}
      <polygon points="14,14 16,16 14.5,16.5" className="fill-sky-400" />
      <polygon points="10,12 8,10 10.5,10.5" className="fill-sky-400" opacity="0.7" />
    </svg>
  );
}

/**
 * Symmetry & Tilings - Kaleidoscopic tiling pattern
 */
export function SymmetryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Central hexagonal tiling pattern */}
      {/* Hexagon outline */}
      <polygon
        points="16,4 26,10 26,22 16,28 6,22 6,10"
        stroke="currentColor"
        strokeWidth="1"
        fill="none"
        opacity="0.3"
      />
      {/* Inner triangles showing symmetry axes */}
      <line x1="16" y1="4" x2="16" y2="28" className="stroke-cyan-400" strokeWidth="1" opacity="0.5" />
      <line x1="6" y1="10" x2="26" y2="22" className="stroke-cyan-400" strokeWidth="1" opacity="0.5" />
      <line x1="26" y1="10" x2="6" y2="22" className="stroke-cyan-400" strokeWidth="1" opacity="0.5" />

      {/* Colored kite/dart tiles */}
      <polygon points="16,4 26,10 16,16" className="fill-cyan-400" opacity="0.7" />
      <polygon points="26,10 26,22 16,16" className="fill-teal-500" opacity="0.6" />
      <polygon points="26,22 16,28 16,16" className="fill-cyan-400" opacity="0.7" />
      <polygon points="16,28 6,22 16,16" className="fill-teal-500" opacity="0.6" />
      <polygon points="6,22 6,10 16,16" className="fill-cyan-400" opacity="0.7" />
      <polygon points="6,10 16,4 16,16" className="fill-teal-500" opacity="0.6" />

      {/* Center point */}
      <circle cx="16" cy="16" r="2" className="fill-cyan-500" />

      {/* Corner vertices */}
      <circle cx="16" cy="4" r="1.5" className="fill-cyan-300" />
      <circle cx="26" cy="10" r="1.5" className="fill-teal-400" />
      <circle cx="26" cy="22" r="1.5" className="fill-cyan-300" />
      <circle cx="16" cy="28" r="1.5" className="fill-teal-400" />
      <circle cx="6" cy="22" r="1.5" className="fill-cyan-300" />
      <circle cx="6" cy="10" r="1.5" className="fill-teal-400" />
    </svg>
  );
}

/**
 * Probability & Stochastic Processes - Bell curve with dice
 */
export function ProbabilityIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Bell curve / normal distribution */}
      <path
        d="M4 26 C4 26, 8 24, 10 20 C12 16, 13 8, 16 6 C19 8, 20 16, 22 20 C24 24, 28 26, 28 26"
        className="stroke-amber-400"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      {/* Filled area under curve */}
      <path
        d="M4 26 C4 26, 8 24, 10 20 C12 16, 13 8, 16 6 C19 8, 20 16, 22 20 C24 24, 28 26, 28 26 L28 26 L4 26 Z"
        className="fill-amber-400"
        opacity="0.15"
      />
      {/* Mean line */}
      <line x1="16" y1="5" x2="16" y2="26" className="stroke-amber-500" strokeWidth="1" strokeDasharray="2 2" />
      {/* Random dots suggesting samples */}
      <circle cx="10" cy="23" r="1.2" className="fill-amber-300" opacity="0.7" />
      <circle cx="14" cy="18" r="1.2" className="fill-amber-400" opacity="0.8" />
      <circle cx="18" cy="15" r="1.2" className="fill-amber-500" opacity="0.9" />
      <circle cx="22" cy="22" r="1.2" className="fill-amber-300" opacity="0.7" />
      <circle cx="16" cy="12" r="1.2" className="fill-amber-500" />
    </svg>
  );
}

/**
 * Representation Theory - Character table / matrix grid icon
 */
export function RepresentationTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Grid representing character table */}
      <rect x="4" y="4" width="10" height="10" rx="1" className="stroke-rose-400" strokeWidth="1.5" fill="none" />
      <rect x="18" y="4" width="10" height="10" rx="1" className="stroke-rose-500" strokeWidth="1.5" fill="none" />
      <rect x="4" y="18" width="10" height="10" rx="1" className="stroke-rose-500" strokeWidth="1.5" fill="none" />
      <rect x="18" y="18" width="10" height="10" rx="1" className="stroke-rose-400" strokeWidth="1.5" fill="none" />

      {/* Values inside cells */}
      <text x="9" y="11" textAnchor="middle" className="fill-rose-400" fontSize="7" fontWeight="bold" fontFamily="monospace">1</text>
      <text x="23" y="11" textAnchor="middle" className="fill-rose-300" fontSize="7" fontWeight="bold" fontFamily="monospace">1</text>
      <text x="9" y="25" textAnchor="middle" className="fill-rose-300" fontSize="7" fontWeight="bold" fontFamily="monospace">2</text>
      <text x="23" y="25" textAnchor="middle" className="fill-rose-500" fontSize="6" fontWeight="bold" fontFamily="monospace">-1</text>

      {/* Diagonal highlight suggesting trace */}
      <line x1="4" y1="4" x2="28" y2="28" className="stroke-rose-300" strokeWidth="0.8" strokeDasharray="3 2" opacity="0.5" />
    </svg>
  );
}

/**
 * p-adic Numbers - Branching tree with digit labels
 */
export function PAdicNumbersIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Root node at bottom */}
      <circle cx="16" cy="26" r="2.5" className="fill-amber-500" />

      {/* Level 1 branches */}
      <line x1="16" y1="24" x2="8" y2="18" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <line x1="16" y1="24" x2="16" y2="17" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <line x1="16" y1="24" x2="24" y2="18" stroke="currentColor" strokeWidth="1" opacity="0.4" />

      {/* Level 1 nodes */}
      <circle cx="8" cy="17" r="2" className="fill-amber-400" />
      <circle cx="16" cy="16" r="2" className="fill-amber-500" />
      <circle cx="24" cy="17" r="2" className="fill-amber-400" />

      {/* Level 2 branches from left node */}
      <line x1="8" y1="15" x2="5" y2="10" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />
      <line x1="8" y1="15" x2="8" y2="9" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />
      <line x1="8" y1="15" x2="11" y2="10" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />

      {/* Level 2 branches from middle node */}
      <line x1="16" y1="14" x2="13" y2="9" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />
      <line x1="16" y1="14" x2="16" y2="8" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />
      <line x1="16" y1="14" x2="19" y2="9" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />

      {/* Level 2 branches from right node */}
      <line x1="24" y1="15" x2="21" y2="10" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />
      <line x1="24" y1="15" x2="24" y2="9" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />
      <line x1="24" y1="15" x2="27" y2="10" stroke="currentColor" strokeWidth="0.8" opacity="0.3" />

      {/* Level 2 nodes */}
      <circle cx="5" cy="9" r="1.5" className="fill-amber-300" />
      <circle cx="8" cy="8" r="1.5" className="fill-amber-400" />
      <circle cx="11" cy="9" r="1.5" className="fill-amber-300" />
      <circle cx="13" cy="8" r="1.5" className="fill-amber-300" />
      <circle cx="16" cy="7" r="1.5" className="fill-amber-500" />
      <circle cx="19" cy="8" r="1.5" className="fill-amber-300" />
      <circle cx="21" cy="9" r="1.5" className="fill-amber-300" />
      <circle cx="24" cy="8" r="1.5" className="fill-amber-400" />
      <circle cx="27" cy="9" r="1.5" className="fill-amber-300" />

      {/* Tiny dots at top suggesting infinite branching */}
      <circle cx="4" cy="5" r="0.8" className="fill-amber-200" />
      <circle cx="7" cy="4" r="0.8" className="fill-amber-200" />
      <circle cx="10" cy="5" r="0.8" className="fill-amber-200" />
      <circle cx="16" cy="4" r="0.8" className="fill-amber-300" />
      <circle cx="22" cy="5" r="0.8" className="fill-amber-200" />
      <circle cx="25" cy="4" r="0.8" className="fill-amber-200" />
      <circle cx="28" cy="5" r="0.8" className="fill-amber-200" />
    </svg>
  );
}

/**
 * Set Theory - Venn diagram icon
 */
export function SetTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Left circle (Set A) */}
      <circle cx="12" cy="16" r="9" className="stroke-blue-500" strokeWidth="1.5" fill="none" />
      {/* Right circle (Set B) */}
      <circle cx="20" cy="16" r="9" className="stroke-blue-400" strokeWidth="1.5" fill="none" />
      {/* Intersection fill */}
      <clipPath id="setA">
        <circle cx="12" cy="16" r="9" />
      </clipPath>
      <circle cx="20" cy="16" r="9" className="fill-blue-200 dark:fill-blue-800" opacity="0.5" clipPath="url(#setA)" />
      {/* Labels */}
      <text x="9" y="14" textAnchor="middle" className="fill-blue-500" fontSize="6" fontWeight="bold">A</text>
      <text x="23" y="14" textAnchor="middle" className="fill-blue-400" fontSize="6" fontWeight="bold">B</text>
      {/* Element dots */}
      <circle cx="9" cy="18" r="1" className="fill-blue-500" />
      <circle cx="16" cy="16" r="1" className="fill-blue-600" />
      <circle cx="23" cy="18" r="1" className="fill-blue-400" />
    </svg>
  );
}

/**
 * Model Theory - Structure diagram with domain elements and relations
 */
/**
 * Algebraic Topology - Simplicial complex / triangle with boundary arrows
 */
export function AlgebraicTopologyIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Filled triangle (2-simplex) */}
      <polygon points="16,6 6,26 26,26" className="fill-rose-200 dark:fill-rose-800" opacity="0.6" />

      {/* Edges (1-simplices) */}
      <line x1="16" y1="6" x2="6" y2="26" className="stroke-rose-500" strokeWidth="1.5" />
      <line x1="6" y1="26" x2="26" y2="26" className="stroke-rose-500" strokeWidth="1.5" />
      <line x1="26" y1="26" x2="16" y2="6" className="stroke-rose-500" strokeWidth="1.5" />

      {/* Vertices (0-simplices) */}
      <circle cx="16" cy="6" r="2.5" className="fill-rose-600" />
      <circle cx="6" cy="26" r="2.5" className="fill-rose-500" />
      <circle cx="26" cy="26" r="2.5" className="fill-rose-400" />

      {/* Boundary arrow (∂) hint */}
      <path d="M12 15 L9 19" className="stroke-rose-400" strokeWidth="1" markerEnd="url(#arrowRose)" />
      <defs>
        <marker id="arrowRose" markerWidth="4" markerHeight="4" refX="2" refY="2" orient="auto">
          <path d="M0,0 L4,2 L0,4 Z" className="fill-rose-400" />
        </marker>
      </defs>
    </svg>
  );
}

/**
 * Model Theory - Structure diagram with domain elements and relations
 */
export function ModelTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Relation edges */}
      <line x1="10" y1="10" x2="22" y2="10" stroke="currentColor" strokeWidth="1" opacity="0.3" />
      <line x1="10" y1="10" x2="16" y2="22" stroke="currentColor" strokeWidth="1" opacity="0.3" />
      <line x1="22" y1="10" x2="16" y2="22" stroke="currentColor" strokeWidth="1" opacity="0.3" />
      <line x1="10" y1="10" x2="6" y2="18" stroke="currentColor" strokeWidth="1" opacity="0.3" />
      <line x1="22" y1="10" x2="26" y2="18" stroke="currentColor" strokeWidth="1" opacity="0.3" />

      {/* Domain elements */}
      <circle cx="10" cy="10" r="3" className="fill-emerald-500" />
      <circle cx="22" cy="10" r="3" className="fill-emerald-400" />
      <circle cx="16" cy="22" r="3" className="fill-emerald-600" />
      <circle cx="6" cy="18" r="2.5" className="fill-emerald-300" />
      <circle cx="26" cy="18" r="2.5" className="fill-emerald-300" />

      {/* Satisfaction symbol (|=) */}
      <line x1="14" y1="4" x2="14" y2="8" className="stroke-emerald-500" strokeWidth="1.5" />
      <line x1="16" y1="4" x2="19" y2="6" className="stroke-emerald-500" strokeWidth="1.5" />
      <line x1="16" y1="8" x2="19" y2="6" className="stroke-emerald-500" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Geometric Flows - Flowing surface with arrows
 */
export function GeometricFlowsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Flowing surface lines */}
      <path
        d="M4,20 Q8,12 16,16 Q24,20 28,12"
        className="stroke-orange-500"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M4,24 Q8,16 16,20 Q24,24 28,16"
        className="stroke-orange-400"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M4,16 Q8,8 16,12 Q24,16 28,8"
        className="stroke-amber-500"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
        opacity="0.7"
      />
      {/* Flow direction arrows */}
      <path
        d="M22,10 L24,8 L22,9"
        className="stroke-amber-500"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M24,14 L28,12 L26,14"
        className="stroke-orange-500"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Four Color Theorem - Four colored map regions
 */
export function FourColorTheoremIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Four colored regions meeting at center */}
      <path d="M4,4 L16,4 L16,16 L4,16 Z" className="fill-blue-500" opacity="0.85" />
      <path d="M16,4 L28,4 L28,16 L16,16 Z" className="fill-red-500" opacity="0.85" />
      <path d="M4,16 L16,16 L16,28 L4,28 Z" className="fill-green-500" opacity="0.85" />
      <path d="M16,16 L28,16 L28,28 L16,28 Z" className="fill-yellow-500" opacity="0.85" />
      {/* Border lines */}
      <line x1="16" y1="4" x2="16" y2="28" stroke="currentColor" strokeWidth="1" />
      <line x1="4" y1="16" x2="28" y2="16" stroke="currentColor" strokeWidth="1" />
      <rect x="4" y="4" width="24" height="24" rx="2" stroke="currentColor" strokeWidth="1" fill="none" />
      {/* Diagonal region boundary for visual interest */}
      <path d="M4,4 Q10,10 16,16" stroke="currentColor" strokeWidth="0.75" fill="none" opacity="0.5" />
      <path d="M28,4 Q22,10 16,16" stroke="currentColor" strokeWidth="0.75" fill="none" opacity="0.5" />
    </svg>
  );
}

/**
 * Hopf Fibration - Linked circles through a sphere
 */
export function HopfFibrationIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Base sphere S² */}
      <circle cx="16" cy="16" r="10" stroke="currentColor" strokeWidth="0.75" opacity="0.2" />
      {/* Linked fiber circles */}
      <ellipse cx="12" cy="14" rx="7" ry="4" transform="rotate(-30 12 14)" className="stroke-violet-500" strokeWidth="1.5" fill="none" />
      <ellipse cx="20" cy="18" rx="7" ry="4" transform="rotate(30 20 18)" className="stroke-fuchsia-500" strokeWidth="1.5" fill="none" />
      <ellipse cx="16" cy="12" rx="6" ry="3.5" transform="rotate(60 16 12)" className="stroke-purple-400" strokeWidth="1.5" fill="none" />
      {/* Base point dots on S² */}
      <circle cx="10" cy="18" r="1.5" className="fill-violet-500" />
      <circle cx="22" cy="14" r="1.5" className="fill-fuchsia-500" />
      <circle cx="16" cy="8" r="1.5" className="fill-purple-400" />
    </svg>
  );
}

/**
 * Game Theory - Payoff matrix / strategy grid
 */
export function GameTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* 2x2 payoff matrix */}
      <rect x="5" y="5" width="10" height="10" rx="1" className="fill-emerald-500" opacity="0.8" />
      <rect x="17" y="5" width="10" height="10" rx="1" className="fill-red-400" opacity="0.8" />
      <rect x="5" y="17" width="10" height="10" rx="1" className="fill-red-400" opacity="0.8" />
      <rect x="17" y="17" width="10" height="10" rx="1" className="fill-emerald-500" opacity="0.8" />
      {/* Grid lines */}
      <line x1="16" y1="5" x2="16" y2="27" stroke="currentColor" strokeWidth="0.75" />
      <line x1="5" y1="16" x2="27" y2="16" stroke="currentColor" strokeWidth="0.75" />
      <rect x="5" y="5" width="22" height="22" rx="2" stroke="currentColor" strokeWidth="1" fill="none" />
      {/* Strategy arrows */}
      <path d="M10,10 L10,8" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M22,22 L22,20" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Measure Theory - Lebesgue integration / sigma-algebra (set with measure bars)
 */
export function MeasureTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* The Devil's Staircase, flat over every gap of the Cantor set drawn below it */}
      <path d="M2.5 21 L5.5 17 H8.5 L11.5 13 H20.5 L23.5 9 H26.5 L29.5 5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" fill="none" />
      <g className="fill-rose-500">
        <rect x="2.5" y="24" width="9" height="1.8" />
        <rect x="20.5" y="24" width="9" height="1.8" />
        <rect x="2.5" y="27.5" width="3" height="1.8" />
        <rect x="8.5" y="27.5" width="3" height="1.8" />
        <rect x="20.5" y="27.5" width="3" height="1.8" />
        <rect x="26.5" y="27.5" width="3" height="1.8" />
      </g>
    </svg>
  );
}

/**
 * Simple Groups Classification - Periodic table / atom structure
 */
export function SimpleGroupsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Central "atom" — the Monster */}
      <circle cx="16" cy="16" r="6" className="fill-amber-500" opacity="0.3" />
      <circle cx="16" cy="16" r="6" stroke="currentColor" strokeWidth="1" opacity="0.5" />
      <text x="16" y="18.5" fontSize="7" fill="currentColor" textAnchor="middle" fontWeight="bold" opacity="0.7">M</text>
      {/* Orbital sporadic groups */}
      <circle cx="8" cy="8" r="2.5" className="fill-amber-400" opacity="0.7" />
      <circle cx="24" cy="8" r="2.5" className="fill-blue-400" opacity="0.7" />
      <circle cx="8" cy="24" r="2.5" className="fill-emerald-400" opacity="0.7" />
      <circle cx="24" cy="24" r="2.5" className="fill-violet-400" opacity="0.7" />
      {/* Connection lines */}
      <line x1="10" y1="10" x2="14" y2="14" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
      <line x1="22" y1="10" x2="18" y2="14" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
      <line x1="10" y1="22" x2="14" y2="18" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
      <line x1="22" y1="22" x2="18" y2="18" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
      {/* Small satellite dots */}
      <circle cx="16" cy="5" r="1.5" className="fill-red-400" opacity="0.6" />
      <circle cx="5" cy="16" r="1.5" className="fill-orange-400" opacity="0.6" />
      <circle cx="27" cy="16" r="1.5" className="fill-rose-400" opacity="0.6" />
      <circle cx="16" cy="27" r="1.5" className="fill-purple-400" opacity="0.6" />
    </svg>
  );
}

/**
 * Combinatorics & Counting - Pascal's triangle and counting grids
 */
export function CombinatoricsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Pascal's triangle rows */}
      <circle cx="16" cy="5" r="2" className="fill-orange-400" />
      <circle cx="12" cy="11" r="2" className="fill-orange-500" />
      <circle cx="20" cy="11" r="2" className="fill-orange-500" />
      <circle cx="8" cy="17" r="2" className="fill-orange-400" />
      <circle cx="16" cy="17" r="2" className="fill-orange-600" />
      <circle cx="24" cy="17" r="2" className="fill-orange-400" />
      <circle cx="4" cy="23" r="2" className="fill-orange-300" />
      <circle cx="12" cy="23" r="2" className="fill-orange-500" />
      <circle cx="20" cy="23" r="2" className="fill-orange-500" />
      <circle cx="28" cy="23" r="2" className="fill-orange-300" />
      {/* Connecting lines */}
      <line x1="16" y1="7" x2="12" y2="9" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
      <line x1="16" y1="7" x2="20" y2="9" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
      <line x1="12" y1="13" x2="8" y2="15" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
      <line x1="12" y1="13" x2="16" y2="15" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
      <line x1="20" y1="13" x2="16" y2="15" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
      <line x1="20" y1="13" x2="24" y2="15" stroke="currentColor" strokeWidth="0.5" opacity="0.3" />
      {/* Bottom text hints */}
      <text x="16" y="30" textAnchor="middle" className="fill-orange-400" fontSize="5" fontWeight="bold" opacity="0.7">1 3 3 1</text>
    </svg>
  );
}

/**
 * Rings & Fields - Ring with multiplication and addition
 */
export function RingsAndFieldsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Outer ring */}
      <circle cx="16" cy="16" r="12" className="stroke-emerald-400" strokeWidth="2" fill="none" />
      {/* Inner ring */}
      <circle cx="16" cy="16" r="7" className="stroke-emerald-500" strokeWidth="1.5" fill="none" />
      {/* Plus sign (addition) */}
      <line x1="16" y1="12" x2="16" y2="20" className="stroke-emerald-300" strokeWidth="2" strokeLinecap="round" />
      <line x1="12" y1="16" x2="20" y2="16" className="stroke-emerald-300" strokeWidth="2" strokeLinecap="round" />
      {/* Dot decorations (field elements) */}
      <circle cx="16" cy="5" r="1.5" className="fill-emerald-400" />
      <circle cx="27" cy="16" r="1.5" className="fill-emerald-400" />
      <circle cx="16" cy="27" r="1.5" className="fill-emerald-400" />
      <circle cx="5" cy="16" r="1.5" className="fill-emerald-400" />
      {/* Multiplication dots at diagonals */}
      <circle cx="8" cy="8" r="1" className="fill-emerald-600" opacity="0.6" />
      <circle cx="24" cy="8" r="1" className="fill-emerald-600" opacity="0.6" />
      <circle cx="8" cy="24" r="1" className="fill-emerald-600" opacity="0.6" />
      <circle cx="24" cy="24" r="1" className="fill-emerald-600" opacity="0.6" />
    </svg>
  );
}

/**
 * Mathematical Logic - Turnstile and logical connectives
 */
export function LogicIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Turnstile symbol ⊢ */}
      <line x1="8" y1="6" x2="8" y2="26" className="stroke-blue-400" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="8" y1="16" x2="22" y2="16" className="stroke-blue-400" strokeWidth="2.5" strokeLinecap="round" />
      {/* Logical connective dots */}
      <circle cx="26" cy="9" r="2" className="fill-blue-500" />
      <circle cx="26" cy="16" r="2" className="fill-blue-300" />
      <circle cx="26" cy="23" r="2" className="fill-blue-500" />
      {/* Small implication arrow */}
      <line x1="14" y1="8" x2="20" y2="8" className="stroke-blue-300" strokeWidth="1.5" strokeLinecap="round" />
      <polyline points="18,6 20,8 18,10" className="stroke-blue-300" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* Negation symbol */}
      <line x1="14" y1="24" x2="20" y2="24" className="stroke-blue-300" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="20" y1="24" x2="20" y2="27" className="stroke-blue-300" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Optimization & Convexity - Gradient descent on a surface
 */
export function OptimizationIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Contour lines (ellipses) */}
      <ellipse cx="16" cy="18" rx="12" ry="8" className="stroke-indigo-300" strokeWidth="1" fill="none" opacity="0.3" />
      <ellipse cx="16" cy="18" rx="8" ry="5" className="stroke-indigo-400" strokeWidth="1" fill="none" opacity="0.5" />
      <ellipse cx="16" cy="18" rx="4" ry="2.5" className="stroke-indigo-500" strokeWidth="1.5" fill="none" opacity="0.7" />
      {/* Optimal point */}
      <circle cx="16" cy="18" r="2" className="fill-indigo-500" />
      {/* Descent trajectory */}
      <polyline points="6,8 10,12 13,15 15,17" className="stroke-indigo-400" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* Arrow at end of trajectory */}
      <circle cx="6" cy="8" r="2" className="fill-indigo-300" />
      <polyline points="13,15.5 15,17 13.5,16.5" className="stroke-indigo-400" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

/**
 * Electromagnetism - Electric and magnetic field lines
 */
export function ElectromagnetismIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Electric field lines (vertical, purple) */}
      <path d="M16 4 C16 4, 16 28, 16 28" className="stroke-purple-400" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M10 6 C12 10, 12 22, 10 26" className="stroke-purple-300" strokeWidth="1" strokeLinecap="round" fill="none" />
      <path d="M22 6 C20 10, 20 22, 22 26" className="stroke-purple-300" strokeWidth="1" strokeLinecap="round" fill="none" />
      {/* Magnetic field circles (horizontal, lighter) */}
      <ellipse cx="16" cy="12" rx="8" ry="3" className="stroke-purple-500" strokeWidth="1.5" fill="none" />
      <ellipse cx="16" cy="20" rx="8" ry="3" className="stroke-purple-500" strokeWidth="1.5" fill="none" />
      {/* Charge symbols */}
      <circle cx="16" cy="4" r="2.5" className="fill-purple-500" />
      <line x1="14.5" y1="4" x2="17.5" y2="4" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="16" y1="2.5" x2="16" y2="5.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="16" cy="28" r="2.5" className="fill-purple-400" />
      <line x1="14.5" y1="28" x2="17.5" y2="28" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Minimal Surfaces & Soap Films - Stylized catenoid / soap film
 */
export function MinimalSurfacesIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Top ring */}
      <ellipse cx="16" cy="7" rx="9" ry="3" className="stroke-cyan-400" strokeWidth="1.5" fill="none" />
      {/* Bottom ring */}
      <ellipse cx="16" cy="25" rx="9" ry="3" className="stroke-cyan-400" strokeWidth="1.5" fill="none" />
      {/* Catenoid surface - left curve */}
      <path d="M7,7 C7,7 11,14 11,16 C11,18 7,25 7,25" className="stroke-cyan-500" strokeWidth="1.5" fill="none" />
      {/* Catenoid surface - right curve */}
      <path d="M25,7 C25,7 21,14 21,16 C21,18 25,25 25,25" className="stroke-cyan-500" strokeWidth="1.5" fill="none" />
      {/* Waist circle */}
      <ellipse cx="16" cy="16" rx="5" ry="2" className="stroke-cyan-300" strokeWidth="1" fill="none" opacity="0.6" />
      {/* Iridescent shimmer lines */}
      <path d="M9,10 C12,13 20,13 23,10" className="stroke-cyan-200" strokeWidth="0.7" fill="none" opacity="0.5" />
      <path d="M9,22 C12,19 20,19 23,22" className="stroke-cyan-200" strokeWidth="0.7" fill="none" opacity="0.5" />
    </svg>
  );
}

/**
 * Algebraic Geometry - A nodal cubic and a line that meets it three times
 */
export function AlgebraicGeometryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A cubic curve that crosses itself */}
      <path d="M27,3.5 C21,12 17,18 11,21 C5,23.5 3.5,20 3.5,16 C3.5,12 5,8.5 11,11 C17,14 21,20 27,28.5" className="stroke-violet-500" strokeWidth="2.25" fill="none" strokeLinecap="round" />
      {/* A line, and its three meetings with the curve */}
      <line x1="1.5" y1="17" x2="30" y2="6" className="stroke-violet-400" strokeWidth="1.25" strokeLinecap="round" opacity="0.8" />
      <circle cx="3.5" cy="16.2" r="1.9" className="fill-violet-400" />
      <circle cx="13.4" cy="12.4" r="1.9" className="fill-violet-400" />
      <circle cx="23.4" cy="8.5" r="1.9" className="fill-violet-400" />
    </svg>
  );
}

/**
 * Schemes & Modern Algebraic Geometry - Spec diagram with generic point
 */
export function SchemesIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Prime ideal points on a line */}
      <circle cx="8" cy="20" r="2.5" className="fill-rose-500" />
      <circle cx="14" cy="20" r="2.5" className="fill-rose-500" />
      <circle cx="20" cy="20" r="2.5" className="fill-rose-400" />
      <circle cx="26" cy="20" r="2" className="fill-rose-400" />
      {/* Generic point (hovering above, connected to all) */}
      <circle cx="16" cy="9" r="3" className="fill-rose-300" opacity="0.7" />
      <circle cx="16" cy="9" r="5" className="stroke-rose-300" strokeWidth="1" fill="none" opacity="0.3" />
      {/* Connection lines from generic to closed points */}
      <line x1="16" y1="12" x2="8" y2="18" className="stroke-rose-300" strokeWidth="0.8" opacity="0.4" />
      <line x1="16" y1="12" x2="14" y2="18" className="stroke-rose-300" strokeWidth="0.8" opacity="0.4" />
      <line x1="16" y1="12" x2="20" y2="18" className="stroke-rose-300" strokeWidth="0.8" opacity="0.4" />
      <line x1="16" y1="12" x2="26" y2="18" className="stroke-rose-300" strokeWidth="0.8" opacity="0.4" />
      {/* Base line */}
      <line x1="5" y1="20" x2="29" y2="20" className="stroke-rose-500" strokeWidth="1" opacity="0.3" />
    </svg>
  );
}

export function MachineLearningIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A small feed-forward neural network: 3 input, 4 hidden, 2 output */}
      {/* Connection lines (drawn first so nodes overlay them) */}
      <g className="stroke-emerald-400" strokeWidth="0.6" opacity="0.5">
        {/* input -> hidden */}
        <line x1="6" y1="8" x2="16" y2="6" />
        <line x1="6" y1="8" x2="16" y2="13" />
        <line x1="6" y1="8" x2="16" y2="19" />
        <line x1="6" y1="8" x2="16" y2="26" />
        <line x1="6" y1="16" x2="16" y2="6" />
        <line x1="6" y1="16" x2="16" y2="13" />
        <line x1="6" y1="16" x2="16" y2="19" />
        <line x1="6" y1="16" x2="16" y2="26" />
        <line x1="6" y1="24" x2="16" y2="6" />
        <line x1="6" y1="24" x2="16" y2="13" />
        <line x1="6" y1="24" x2="16" y2="19" />
        <line x1="6" y1="24" x2="16" y2="26" />
        {/* hidden -> output */}
        <line x1="16" y1="6" x2="26" y2="11" />
        <line x1="16" y1="6" x2="26" y2="21" />
        <line x1="16" y1="13" x2="26" y2="11" />
        <line x1="16" y1="13" x2="26" y2="21" />
        <line x1="16" y1="19" x2="26" y2="11" />
        <line x1="16" y1="19" x2="26" y2="21" />
        <line x1="16" y1="26" x2="26" y2="11" />
        <line x1="16" y1="26" x2="26" y2="21" />
      </g>
      {/* Input layer */}
      <circle cx="6" cy="8" r="2" className="fill-emerald-500" />
      <circle cx="6" cy="16" r="2" className="fill-emerald-500" />
      <circle cx="6" cy="24" r="2" className="fill-emerald-500" />
      {/* Hidden layer */}
      <circle cx="16" cy="6" r="2" className="fill-emerald-400" />
      <circle cx="16" cy="13" r="2" className="fill-emerald-400" />
      <circle cx="16" cy="19" r="2" className="fill-emerald-400" />
      <circle cx="16" cy="26" r="2" className="fill-emerald-400" />
      {/* Output layer */}
      <circle cx="26" cy="11" r="2" className="fill-emerald-300" />
      <circle cx="26" cy="21" r="2" className="fill-emerald-300" />
    </svg>
  );
}

export function InformationTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Binary entropy curve H(p) — a smooth bell from (4, 24) peaking at (16, 8) and back to (28, 24). The iconic shape of Shannon entropy. */}
      <path
        d="M 4 24 Q 10 24 12 14 Q 14 8 16 8 Q 18 8 20 14 Q 22 24 28 24"
        className="stroke-amber-400"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Axis baseline */}
      <line x1="4" y1="24" x2="28" y2="24" className="stroke-amber-600" strokeWidth="0.8" opacity="0.4" />
      {/* Bit-stream dots underneath — the "information" being measured */}
      <circle cx="7"  cy="28" r="1.1" className="fill-amber-500" opacity="0.7" />
      <circle cx="11" cy="28" r="1.1" className="fill-amber-300" opacity="0.7" />
      <circle cx="15" cy="28" r="1.1" className="fill-amber-500" opacity="0.7" />
      <circle cx="19" cy="28" r="1.1" className="fill-amber-300" opacity="0.7" />
      <circle cx="23" cy="28" r="1.1" className="fill-amber-500" opacity="0.7" />
      {/* Peak marker — the maximum-entropy point at p = 1/2 */}
      <circle cx="16" cy="8" r="1.4" className="fill-amber-300" />
    </svg>
  );
}

export function StringTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Closed string — fundamental loop */}
      <ellipse
        cx="16"
        cy="10"
        rx="7"
        ry="4"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="none"
      />
      {/* Vibration wiggle on the loop */}
      <path
        d="M9,10 Q10.5,7.5 12,10 Q13.5,12.5 15,10 Q16.5,7.5 18,10 Q19.5,12.5 21,10 Q22,8.5 23,10"
        stroke="currentColor"
        strokeWidth="1"
        fill="none"
        opacity="0.6"
      />
      {/* Worldsheet sweeping downward */}
      <path
        d="M9,10 Q7,18 10,26"
        stroke="currentColor"
        strokeWidth="0.8"
        fill="none"
        opacity="0.35"
      />
      <path
        d="M23,10 Q25,18 22,26"
        stroke="currentColor"
        strokeWidth="0.8"
        fill="none"
        opacity="0.35"
      />
      {/* Compactified dimension — small circle at every point */}
      <circle cx="10" cy="26" r="2.2" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.7" />
      <circle cx="16" cy="27" r="2.2" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.5" />
      <circle cx="22" cy="26" r="2.2" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.7" />
      {/* Mode markers */}
      <circle cx="12" cy="10" r="1" className="fill-indigo-400" opacity="0.9" />
      <circle cx="20" cy="10" r="1" className="fill-indigo-400" opacity="0.9" />
    </svg>
  );
}

export function SpherePackingIcon({ className = '', size = 32 }: IconProps) {
  // Hexagonal kissing configuration: one sphere touched by six neighbours.
  // r = 4.6 with centres 9.2 apart keeps every pair exactly tangent.
  const r = 4.6;
  const cx = 16;
  const cy = 16;
  const d = 2 * r;
  const neighbours = [0, 60, 120, 180, 240, 300].map((deg) => {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + d * Math.cos(rad), y: cy + d * Math.sin(rad) };
  });

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Six tangent neighbours — the kissing number in two dimensions */}
      {neighbours.map((n, i) => (
        <circle
          key={i}
          cx={n.x}
          cy={n.y}
          r={r}
          stroke="currentColor"
          strokeWidth="1.3"
          fill="none"
          opacity="0.55"
        />
      ))}
      {/* Central sphere */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        stroke="currentColor"
        strokeWidth="1.7"
        fill="none"
      />
      {/* Contact points where the central sphere kisses its neighbours */}
      {neighbours.map((n, i) => (
        <circle
          key={`t-${i}`}
          cx={(cx + n.x) / 2}
          cy={(cy + n.y) / 2}
          r="0.9"
          className="fill-violet-400"
        />
      ))}
    </svg>
  );
}

export function RamseyTheoryIcon({ className = '', size = 32 }: IconProps) {
  // K6 with a two-coloured edge set and one monochromatic triangle picked out —
  // the party problem, which no colouring of six vertices can escape.
  const r = 11;
  const cx = 16;
  const cy = 16;
  const pts = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
  // The triangle on vertices 0, 2, 4 is the one drawn as monochromatic.
  const mono = new Set(['0-2', '2-4', '0-4']);

  const edges: Array<{ a: number; b: number; key: string }> = [];
  for (let a = 0; a < 6; a++) {
    for (let b = a + 1; b < 6; b++) edges.push({ a, b, key: `${a}-${b}` });
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {edges.map(({ a, b, key }) => (
        <line
          key={key}
          x1={pts[a].x}
          y1={pts[a].y}
          x2={pts[b].x}
          y2={pts[b].y}
          className={mono.has(key) ? 'stroke-rose-500' : 'stroke-current'}
          strokeWidth={mono.has(key) ? 1.6 : 0.7}
          opacity={mono.has(key) ? 1 : 0.35}
        />
      ))}
      {pts.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="2" className="fill-current" />
      ))}
    </svg>
  );
}

export function RandomMatrixIcon({ className = '', size = 32 }: IconProps) {
  // A spectrum under a semicircle: eigenvalues on a line, spaced with the
  // repulsion that is the subject of the module, beneath the density they
  // converge to.
  const levels = [5.5, 9.5, 13, 16, 19.5, 23, 26.5];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Semicircle density */}
      <path
        d="M4,22 A12,12 0 0 1 28,22"
        stroke="currentColor"
        strokeWidth="1.4"
        fill="none"
        opacity="0.55"
      />
      {/* Spectrum axis */}
      <line x1="4" y1="24" x2="28" y2="24" stroke="currentColor" strokeWidth="0.8" opacity="0.4" />
      {/* Eigenvalues, evenly spread rather than clumped */}
      {levels.map((x, i) => (
        <line
          key={i}
          x1={x}
          y1="21"
          x2={x}
          y2="27"
          className="stroke-cyan-500"
          strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

export function AperiodicIcon({ className = '', size = 32 }: IconProps) {
  // The hat, drawn from the same outline the library uses, scaled to the box.
  // Thirteen sides, and the one long edge where two kite edges merge.
  const s = Math.sqrt(3);
  const pts = [
    [0, 0], [0, -s], [-1, -s], [-1.5, -1.5 * s], [-3, -s], [-3, 0],
    [-4, 0], [-4.5, s / 2], [-3, s], [-1.5, s / 2], [-1, s], [1, s], [1.5, s / 2],
  ];
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const scale = 26 / Math.max(maxX - minX, maxY - minY);
  const path = pts
    .map(([x, y], i) => {
      const px = 16 + (x - (minX + maxX) / 2) * scale;
      const py = 16 + (y - (minY + maxY) / 2) * scale;
      return `${i === 0 ? 'M' : 'L'} ${px.toFixed(2)} ${py.toFixed(2)}`;
    })
    .join(' ');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path d={`${path} Z`} className="fill-amber-500/25 stroke-current" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Beautiful Varieties - Star-shaped record surface with node points
 */
export function BeautifulVarietiesIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Star-shaped surface silhouette (Barth-sextic style spikes) */}
      <path
        d="M16,3 C17.5,9 19,11 24,10 C20.5,13.5 20.5,15.5 27,17 C21,18 19.5,19.5 21,26 C17.5,21.5 15.5,21.5 13,27 C12.5,21 11,19.5 5,20 C10,17 10.5,15 4,12 C10,12 12,10.5 11,4.5 C13.5,9 14.5,9.5 16,3 Z"
        className="stroke-fuchsia-500"
        strokeWidth="1.8"
        fill="none"
        strokeLinejoin="round"
      />
      {/* Node points (singular points) */}
      <circle cx="16" cy="12" r="1.5" className="fill-fuchsia-500" />
      <circle cx="12.5" cy="16.5" r="1.5" className="fill-fuchsia-400" />
      <circle cx="19.5" cy="16.5" r="1.5" className="fill-fuchsia-400" />
      <circle cx="16" cy="20" r="1.5" className="fill-fuchsia-300" />
    </svg>
  );
}

/**
 * Homotopy Type Theory - two points joined by two paths with a homotopy between them
 */
export function HomotopyTypeTheoryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Two paths between the same endpoints (two proofs of one equality) */}
      <path
        d="M6,16 C10,6 22,6 26,16"
        className="stroke-violet-500"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M6,16 C10,26 22,26 26,16"
        className="stroke-violet-500"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
      {/* The homotopy: intermediate paths sweeping one into the other */}
      <path
        d="M6,16 C10,11 22,11 26,16"
        className="stroke-violet-400"
        strokeWidth="1"
        fill="none"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path
        d="M6,16 C10,21 22,21 26,16"
        className="stroke-violet-400"
        strokeWidth="1"
        fill="none"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path
        d="M6,16 L26,16"
        className="stroke-violet-300"
        strokeWidth="1"
        fill="none"
        strokeLinecap="round"
        opacity="0.5"
      />
      {/* Endpoints */}
      <circle cx="6" cy="16" r="2" className="fill-violet-500" />
      <circle cx="26" cy="16" r="2" className="fill-violet-500" />
    </svg>
  );
}

export function LoopQuantumGravityIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A spin network: a closed loop of links, four intertwiner nodes, and free legs
          running off to the rest of space. Link thickness stands in for the spin label. */}
      <path
        d="M 16 8 L 24 16 L 16 24 L 8 16 Z"
        className="stroke-emerald-400"
        strokeWidth="1.8"
        fill="none"
        strokeLinejoin="round"
      />
      {/* The internal chord — a heavier link, a higher spin */}
      <line x1="8" y1="16" x2="24" y2="16" className="stroke-emerald-500" strokeWidth="2.6" />
      {/* Free legs leaving the patch */}
      <line x1="16" y1="8" x2="16" y2="3" className="stroke-emerald-600" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
      <line x1="24" y1="16" x2="29" y2="16" className="stroke-emerald-600" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
      <line x1="16" y1="24" x2="16" y2="29" className="stroke-emerald-600" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
      <line x1="8" y1="16" x2="3" y2="16" className="stroke-emerald-600" strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
      {/* Nodes — each one a quantum of volume */}
      <circle cx="16" cy="8" r="2.1" className="fill-emerald-300" />
      <circle cx="24" cy="16" r="2.1" className="fill-emerald-300" />
      <circle cx="16" cy="24" r="2.1" className="fill-emerald-300" />
      <circle cx="8" cy="16" r="2.1" className="fill-emerald-300" />
    </svg>
  );
}

export function FrontierGeometryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Gerver's sofa rounding a corner: the hallway walls, and the sofa's
          curved back with the semicircular bite underneath */}
      <path d="M 3 6 L 26 6 L 26 29" className="stroke-orange-600" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 3 13 L 19 13 L 19 29" className="stroke-orange-600" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path
        d="M 5 12.4 Q 5 7 10 7 L 17 7 Q 24.5 7 25 14 L 25 22 Q 22 22 20 18.5 Q 17 14.5 13 14.5 Q 9 14.5 7.5 12.4 Z"
        className="fill-orange-400 stroke-orange-500"
        strokeWidth="0.8"
        strokeLinejoin="round"
        opacity="0.9"
      />
      {/* A pair of points exactly one unit apart */}
      <line x1="6" y1="22" x2="12" y2="26" className="stroke-orange-300" strokeWidth="1.2" />
      <circle cx="6" cy="22" r="1.6" className="fill-orange-300" />
      <circle cx="12" cy="26" r="1.6" className="fill-orange-300" />
    </svg>
  );
}

export function BilliardsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Bunimovich's stadium with a ball's path bouncing inside it */}
      <path
        d="M 10 7 L 22 7 A 9 9 0 0 1 22 25 L 10 25 A 9 9 0 0 1 10 7 Z"
        className="fill-emerald-500/10 stroke-emerald-600"
        strokeWidth="1.6"
      />
      <path
        d="M 2.2 11.5 L 14 25 L 26 7 L 29.8 20.5 L 18 7 L 8 25"
        className="stroke-emerald-400"
        strokeWidth="1"
        strokeLinejoin="round"
        opacity="0.85"
      />
      <circle cx="8" cy="25" r="2.2" className="fill-emerald-300" />
    </svg>
  );
}

export function ComputationalComplexityIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A binary search tree of true/false choices, one branch lit, under an exponential curve */}
      <path d="M 3 28 C 14 28, 22 24, 29 3" className="stroke-fuchsia-300" strokeWidth="1.2" strokeDasharray="2 2" opacity="0.7" />
      <path
        d="M 16 5 L 9 13 M 16 5 L 23 13 M 9 13 L 5 21 M 9 13 L 13 21 M 23 13 L 19 21 M 23 13 L 27 21"
        className="stroke-fuchsia-600/50"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path d="M 16 5 L 23 13 L 19 21" className="stroke-fuchsia-400" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="5" r="2.2" className="fill-fuchsia-500" />
      <circle cx="9" cy="13" r="1.8" className="fill-fuchsia-600/60" />
      <circle cx="23" cy="13" r="2" className="fill-fuchsia-400" />
      {[5, 13, 27].map((x) => (
        <circle key={x} cx={x} cy="21" r="1.6" className="fill-fuchsia-600/50" />
      ))}
      <circle cx="19" cy="21" r="2.4" className="fill-fuchsia-300" />
      <path d="M 17.4 26.5 L 18.8 28 L 21.4 25" className="stroke-fuchsia-300" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function DifferentialCalculusIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A curve, a secant closing in, and the tangent it becomes */}
      <path d="M 3 26 C 10 26, 13 8, 29 5" className="stroke-blue-500" strokeWidth="2" strokeLinecap="round" />
      <line x1="5" y1="25.5" x2="27" y2="10" className="stroke-blue-300" strokeWidth="1" strokeDasharray="2 2" opacity="0.8" />
      <line x1="4" y1="28" x2="26" y2="4" className="stroke-pink-400" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="13.5" cy="17.6" r="2.2" className="fill-pink-400" />
    </svg>
  );
}

export function IntegralCalculusIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Riemann rectangles filling the area under a curve */}
      <path d="M 4 27 L 4 20 C 10 6, 18 6, 28 14 L 28 27 Z" className="fill-indigo-500/20" />
      {[4, 8, 12, 16, 20, 24].map((x, i) => {
        const h = [18, 11, 8.5, 8, 9.5, 12][i];
        return <rect key={x} x={x} y={27 - h} width="4" height={h} className="fill-indigo-400/40 stroke-indigo-500" strokeWidth="0.6" />;
      })}
      <path d="M 4 20 C 10 6, 18 6, 28 14" className="stroke-indigo-600 dark:stroke-indigo-300" strokeWidth="2" strokeLinecap="round" />
      <line x1="3" y1="27" x2="29" y2="27" className="stroke-current" strokeWidth="1" opacity="0.6" />
    </svg>
  );
}

export function VectorCalculusIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A saddle surface in wireframe with its gradient arrow */}
      <path d="M 3 14 Q 16 22 29 14" className="stroke-purple-500" strokeWidth="1.4" />
      <path d="M 6 19 Q 16 25 26 19" className="stroke-purple-400" strokeWidth="1" opacity="0.8" />
      <path d="M 6 9 Q 16 17 26 9" className="stroke-purple-400" strokeWidth="1" opacity="0.8" />
      <path d="M 16 6 Q 15 18 16 27" className="stroke-purple-300" strokeWidth="1" opacity="0.8" />
      <path d="M 9 7 Q 8 16 10 26" className="stroke-purple-300" strokeWidth="0.8" opacity="0.6" />
      <path d="M 23 7 Q 24 16 22 26" className="stroke-purple-300" strokeWidth="0.8" opacity="0.6" />
      <line x1="16" y1="18" x2="24" y2="12" className="stroke-amber-400" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M 24.8 11.4 L 20.6 11.6 L 23 15 Z" className="fill-amber-400" />
    </svg>
  );
}

export function ReinforcementLearningIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A 4×4 gridworld: an agent's path of policy steps winding to a lit goal, around a pit */}
      {[0, 1, 2, 3].flatMap((i) =>
        [0, 1, 2, 3].map((j) => (
          <rect
            key={`${i}-${j}`}
            x={3 + j * 6.7}
            y={3 + i * 6.7}
            width="5.6"
            height="5.6"
            rx="1"
            className="fill-orange-500/10 stroke-orange-500/30"
            strokeWidth="0.6"
          />
        ))
      )}
      <rect x="9.7" y="16.4" width="5.6" height="5.6" rx="1" className="fill-rose-500/40" />
      <rect x="23.1" y="3" width="5.6" height="5.6" rx="1" className="fill-emerald-400/70" />
      <path
        d="M 5.8 26.6 L 5.8 12.5 L 19.2 12.5 L 19.2 5.8 L 23.5 5.8"
        className="stroke-orange-400"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M 22.3 3.9 L 24.6 5.8 L 22.3 7.7" className="stroke-orange-400" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="5.8" cy="26.6" r="2.3" className="fill-orange-500" />
    </svg>
  );
}

export function LanglandsProgramIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Two worlds joined by a bridge: a column of primes on the left, a wave on the right */}
      <path
        d="M 6 21 C 6 5, 26 5, 26 21"
        className="stroke-violet-500"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M 10.5 21 C 10.5 11.5, 21.5 11.5, 21.5 21"
        className="stroke-violet-400/50"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx="6" cy={21 + i * 3.4} r="1.5" className="fill-amber-400" />
      ))}
      <path
        d="M 21 26 q 1.25 -4 2.5 0 t 2.5 0 t 2.5 0"
        className="stroke-sky-400"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="9" r="1.7" className="fill-violet-300" />
    </svg>
  );
}

export function StatisticsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A histogram under its bell curve, with an interval that catches the mean */}
      {[5, 8, 14, 19, 15, 9, 4].map((h, i) => (
        <rect
          key={i}
          x={3.5 + i * 3.6}
          y={25 - h}
          width="3"
          height={h}
          rx="0.6"
          className="fill-teal-500/40"
        />
      ))}
      <path
        d="M 2 24.5 C 9 24.5, 11 5, 16 5 C 21 5, 23 24.5, 30 24.5"
        className="stroke-teal-400"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path d="M 11 28.5 L 21 28.5 M 11 27 L 11 30 M 21 27 L 21 30" className="stroke-amber-400" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="16" cy="28.5" r="1.4" className="fill-amber-300" />
    </svg>
  );
}

export function PvsNPIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A small region P inside a larger region NP, with a question mark on the boundary between them */}
      <ellipse cx="16" cy="16" rx="13" ry="11" className="stroke-indigo-500 fill-indigo-500/10" strokeWidth="1.5" />
      <ellipse cx="11.5" cy="17" rx="6" ry="5.5" className="stroke-sky-400 fill-sky-400/20" strokeWidth="1.5" strokeDasharray="2.4 1.8" />
      <circle cx="11.5" cy="17" r="1.3" className="fill-sky-300" />
      <path
        d="M 20.2 12.6 c 0 -2.6 4.4 -2.6 4.4 0 c 0 1.8 -2.2 1.9 -2.2 4"
        className="stroke-amber-400"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="22.4" cy="19.4" r="0.95" className="fill-amber-400" />
    </svg>
  );
}

export function QFTIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Two particles exchange a wavy quantum, with a loop on the exchanged line */}
      <path d="M 4 5 L 10 16 L 4 27" className="stroke-amber-400" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 28 5 L 22 16 L 28 27" className="stroke-sky-400" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M 10 16 q 0.75 -2.4 1.5 0 t 1.5 0"
        className="stroke-violet-400"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M 19 16 q 0.75 -2.4 1.5 0 t 1.5 0"
        className="stroke-violet-400"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="3" className="stroke-violet-400 fill-violet-400/15" strokeWidth="1.5" />
      <circle cx="10" cy="16" r="1.4" className="fill-rose-400" />
      <circle cx="22" cy="16" r="1.4" className="fill-rose-400" />
    </svg>
  );
}

export function RiemannIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* The critical strip with its line of symmetry, and zeros on the line */}
      <rect x="10" y="3" width="12" height="26" rx="1" className="fill-emerald-400/10 stroke-emerald-400/40" strokeWidth="1" />
      <path d="M 16 2 L 16 30" className="stroke-emerald-400" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2 2.5" />
      <path d="M 3 22 L 29 22" className="stroke-slate-400/60" strokeWidth="1" strokeLinecap="round" />
      <circle cx="16" cy="17" r="1.9" className="fill-fuchsia-400" />
      <circle cx="16" cy="11.5" r="1.9" className="fill-fuchsia-400" />
      <circle cx="16" cy="8" r="1.9" className="fill-fuchsia-400" />
      <circle cx="16" cy="4.8" r="1.5" className="fill-fuchsia-400/70" />
      <circle cx="24" cy="22" r="1.7" className="stroke-amber-400" strokeWidth="1.3" />
    </svg>
  );
}

export function MechanicsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A pendulum swinging from a support, with the arc it sweeps and its velocity arrow */}
      <path d="M 7 5 L 25 5" className="stroke-slate-400" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M 16 5 L 16 24" className="stroke-slate-400/40" strokeWidth="1" strokeLinecap="round" strokeDasharray="2 2.5" />
      <path d="M 7.5 21.5 Q 16 28.5 24.5 21.5" className="stroke-orange-400/50" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="1.5 2.5" />
      <path d="M 16 5 L 23.5 21" className="stroke-orange-400" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="23.5" cy="21" r="3.2" className="fill-orange-400" />
      <path d="M 21 24.6 L 16.6 26.6 M 16.6 26.6 L 18.6 24.3 M 16.6 26.6 L 19.6 27" className="stroke-sky-400" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ThermoIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A cylinder of gas under a piston, fast (hot) particles below and slow (cold) ones above */}
      <path d="M 7 6 L 7 28 L 25 28 L 25 6" className="stroke-slate-400" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 7.8 11 L 24.2 11" className="stroke-rose-400" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M 16 11 L 16 4" className="stroke-rose-400" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="15.4" r="1.7" className="fill-sky-400" />
      <circle cx="20.5" cy="16.8" r="1.7" className="fill-sky-400" />
      <circle cx="15.6" cy="20" r="1.7" className="fill-amber-400" />
      <circle cx="11" cy="23.8" r="1.7" className="fill-rose-400" />
      <circle cx="20.8" cy="23.4" r="1.7" className="fill-rose-400" />
      <path d="M 13.2 22.4 L 15.4 24.2 M 19.4 21.8 L 18 20.4 M 12.8 16.8 L 13.6 17.8" className="stroke-slate-400/70" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

export function GeometryIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* A right triangle inscribed in a circle (Thales), with its right angle marked and the compass arc that drew it */}
      <circle cx="16" cy="17" r="10" className="stroke-slate-400" strokeWidth="1.4" />
      <path d="M 6 17 L 26 17 L 21.5 8.6 Z" className="stroke-blue-400" strokeWidth="2" strokeLinejoin="round" />
      <path d="M 20.6 10.5 L 22.4 9.6 L 23.3 11.3" className="stroke-blue-300" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M 10 17 A 4 4 0 0 0 9.6 15.2" className="stroke-violet-400" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="16" cy="17" r="1.6" className="fill-amber-400" />
      <circle cx="6" cy="17" r="1.6" className="fill-blue-400" />
      <circle cx="26" cy="17" r="1.6" className="fill-blue-400" />
      <circle cx="21.5" cy="8.6" r="1.6" className="fill-emerald-400" />
    </svg>
  );
}

/**
 * Hodge Conjecture - the Hodge diamond of a K3 surface, with its middle column of Hodge classes lit
 */
export function HodgeIcon({ className = '', size = 32 }: IconProps) {
  const dots: [number, number, string][] = [
    [16, 5, 'fill-cyan-300'],
    [10, 11, 'fill-slate-500'],
    [22, 11, 'fill-slate-500'],
    [4, 17, 'fill-teal-400'],
    [16, 17, 'fill-yellow-400'],
    [28, 17, 'fill-orange-400'],
    [10, 23, 'fill-slate-500'],
    [22, 23, 'fill-slate-500'],
    [16, 29, 'fill-cyan-300'],
  ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path d="M 16 5 L 28 17 L 16 29 L 4 17 Z" className="stroke-cyan-500" strokeWidth="1.2" strokeLinejoin="round" opacity="0.6" />
      <path d="M 16 5 L 16 29" className="stroke-yellow-400" strokeWidth="1.4" strokeDasharray="2 2" opacity="0.8" />
      {dots.map(([x, y, fill], i) => (
        <circle key={i} cx={x} cy={y} r={i === 4 ? 3 : 2.2} className={fill} />
      ))}
    </svg>
  );
}

/**
 * Birch and Swinnerton-Dyer - an elliptic curve, egg and branch, with a chord through three rational points
 */
export function BsdIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <ellipse cx="9" cy="16" rx="4" ry="5.2" className="stroke-amber-500" strokeWidth="1.6" />
      <path d="M 29 3 C 22 7 17.5 11 17.5 16 C 17.5 21 22 25 29 29" className="stroke-amber-500" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M 3 24.5 L 30 6.5" className="stroke-sky-400" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
      <circle cx="7.4" cy="21.6" r="1.9" className="fill-sky-300" />
      <circle cx="12.2" cy="18.4" r="1.9" className="fill-sky-300" />
      <circle cx="24.6" cy="10.1" r="2.3" className="fill-amber-300" />
    </svg>
  );
}

/**
 * Cryptography - a padlock whose body is a grid of bits, with a key-coloured shackle
 */
export function CryptographyIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path d="M 10 14 V 10 A 6 6 0 0 1 22 10 V 14" className="stroke-emerald-500" strokeWidth="2" strokeLinecap="round" />
      <rect x="6" y="14" width="20" height="15" rx="2.5" className="stroke-emerald-500" strokeWidth="1.8" />
      <rect x="9.5" y="17.5" width="3" height="3" rx="0.6" className="fill-emerald-300" />
      <rect x="14.5" y="17.5" width="3" height="3" rx="0.6" className="fill-emerald-500" opacity="0.45" />
      <rect x="19.5" y="17.5" width="3" height="3" rx="0.6" className="fill-emerald-300" />
      <rect x="9.5" y="22.5" width="3" height="3" rx="0.6" className="fill-emerald-500" opacity="0.45" />
      <rect x="14.5" y="22.5" width="3" height="3" rx="0.6" className="fill-amber-300" />
      <rect x="19.5" y="22.5" width="3" height="3" rx="0.6" className="fill-emerald-500" opacity="0.45" />
    </svg>
  );
}

/**
 * Poincaré Conjecture - a sphere with a loop of string sliding off it, beside a held loop
 */
export function PoincareIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <circle cx="16" cy="17" r="11" className="stroke-rose-500" strokeWidth="1.8" />
      <ellipse cx="16" cy="17" rx="11" ry="3.6" className="stroke-rose-500" strokeWidth="1" opacity="0.4" />
      <path d="M 8.5 9.5 C 12 6.4 20 6.4 23.5 9.5" className="stroke-amber-300" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="16" cy="6.4" rx="4.2" ry="1.4" className="stroke-amber-300" strokeWidth="1.6" />
      <circle cx="12.5" cy="20" r="1.4" className="fill-rose-300" />
    </svg>
  );
}

/**
 * abc Conjecture - a short bar and a long bar laid end to end make c, with a few prime dots on each
 */
export function AbcIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <rect x="3" y="7" width="7" height="5" rx="1.5" className="fill-sky-400" opacity="0.9" />
      <rect x="11" y="7" width="18" height="5" rx="1.5" className="fill-amber-400" opacity="0.9" />
      <rect x="3" y="18" width="26" height="5" rx="1.5" className="fill-violet-500" />
      <path d="M 3 15 L 29 15" className="stroke-violet-300" strokeWidth="1" strokeDasharray="1.5 1.5" opacity="0.7" />
      <circle cx="6.5" cy="27.5" r="1.4" className="fill-pink-400" />
      <circle cx="11" cy="27.5" r="1.4" className="fill-amber-300" />
      <circle cx="15.5" cy="27.5" r="1.4" className="fill-emerald-400" />
    </svg>
  );
}

/** A page with a margin too small for the proof. */
export function FermatIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="4" y="3" width="24" height="26" rx="2" className="stroke-slate-400" strokeWidth="1.5" />
      <path d="M 19 3 L 19 29" className="stroke-emerald-500" strokeWidth="1.2" opacity="0.7" />
      <path d="M 7.5 8 L 15.5 8 M 7.5 12 L 15.5 12 M 7.5 16 L 15.5 16 M 7.5 20 L 15.5 20 M 7.5 24 L 13 24" className="stroke-slate-400" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
      <path d="M 21.5 9 L 25.5 14 M 25.5 9 L 21.5 14" className="stroke-emerald-400" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M 24.5 7 L 24.5 5.6 Q 25.7 4.8 26.4 5.8 L 26.4 7" className="stroke-emerald-300" strokeWidth="1" strokeLinecap="round" />
      <path d="M 21.5 18.5 Q 23.5 17 25.5 18.5 M 21.5 21.5 Q 23.5 20 25.5 21.5 M 21.5 24.5 L 23.5 24" className="stroke-emerald-500" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

/** Error-Correcting Codes: a grid of modules with one hit, inside the circle that repairs it. */
export function ErrorCorrectingCodesIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M4 4h7v7H4z M4 21h7v7H4z M21 4h7v7h-7z" className="stroke-blue-500" strokeWidth="2" strokeLinejoin="round" />
      <path d="M6.7 6.7h1.6v1.6H6.7z M6.7 23.7h1.6v1.6H6.7z M23.7 6.7h1.6v1.6h-1.6z M14 4h3v3h-3z M14 10h3v3h-3z M4 14h3v3H4z M10 14h3v3h-3z M14 25h3v3h-3z" className="fill-blue-400" />
      <circle cx="22" cy="22" r="7" className="stroke-emerald-500" strokeWidth="2" />
      <path d="M18.8 22.2l2.3 2.3 4.2-4.7" className="stroke-emerald-400" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Fast Multiplication: a 2 × 2 grid of blocks beside the seven products that replace eight. */
export function FastMultiplicationIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M3 6h6v6H3z M11 6h6v6h-6z M3 14h6v6H3z M11 14h6v6h-6z" className="stroke-rose-500" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M20 8h8l-5 18" className="stroke-rose-400" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 25h13" className="stroke-rose-300" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="2 2.5" />
    </svg>
  );
}

/** How Language Models Work: a row of word blocks with a bar chart of guesses rising from the last. */
export function HowLanguageModelsWorkIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M3 22h7v5H3z M12 22h7v5h-7z" className="stroke-blue-400" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M21 22h8v5h-8z" className="stroke-blue-300" strokeWidth="1.8" strokeDasharray="2 1.6" strokeLinejoin="round" />
      <path d="M22 18v-4 M25 18V6 M28 18v-7" className="stroke-blue-500" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6.5 20c2-6 10-9 15-4" className="stroke-blue-300" strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

/** Twin Primes: two purple dots side by side on a number line of grey ticks */
export function TwinPrimesIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path d="M 3 20 L 29 20" className="stroke-slate-400" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
      {[5, 9, 13, 19, 23, 27].map((x) => (
        <path key={x} d={`M ${x} 18 L ${x} 22`} className="stroke-slate-400" strokeWidth="1" opacity="0.5" />
      ))}
      <circle cx="13" cy="20" r="2" className="fill-sky-400" opacity="0.8" />
      <circle cx="13.5" cy="11" r="4" className="fill-purple-500" />
      <circle cx="18.5" cy="11" r="4" className="fill-purple-300" opacity="0.9" />
      <path d="M 13.5 15.5 L 13.5 18 M 18.5 15.5 L 18.5 18" className="stroke-purple-400" strokeWidth="1.2" />
      <circle cx="27" cy="20" r="1.6" className="fill-sky-400" opacity="0.7" />
    </svg>
  );
}

/** Coloring the Plane: the Moser spindle, seven points that need a fourth color */
export function ColoringPlaneIcon({ className = '', size = 32 }: IconProps) {
  const points = [[16, 4.5], [7.6, 13.4], [14.6, 14.3], [6.2, 23.2], [24.4, 13.4], [17.4, 14.3], [25.8, 23.2]];
  const edges = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [0, 4], [0, 5], [4, 5], [4, 6], [5, 6], [3, 6]];
  const fills = ['fill-emerald-500', 'fill-amber-400', 'fill-sky-400', 'fill-emerald-500', 'fill-amber-400', 'fill-sky-400', 'fill-rose-500'];
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {edges.map(([a, b]) => <path key={`${a}-${b}`} d={`M ${points[a][0]} ${points[a][1]} L ${points[b][0]} ${points[b][1]}`} className="stroke-slate-400" strokeWidth="1.2" opacity="0.8" />)}
      {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.7" className={fills[i]} />)}
    </svg>
  );
}

/** Proof assistants: a proof tree, checked down to its root */
export function ProofAssistantsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M 7 6 L 11.5 13 L 16 6 M 11.5 13 L 16 20.5 L 24.5 13 L 24.5 6" className="stroke-slate-400" strokeWidth="1.5" strokeLinejoin="round" opacity="0.8" />
      <circle cx="7" cy="6" r="2.6" className="fill-sky-400" />
      <circle cx="16" cy="6" r="2.6" className="fill-sky-400" />
      <circle cx="24.5" cy="6" r="2.6" className="fill-sky-400" />
      <circle cx="11.5" cy="13" r="2.6" className="fill-violet-400" />
      <circle cx="24.5" cy="13" r="2.6" className="fill-violet-400" />
      <circle cx="16" cy="22.5" r="6.5" className="fill-violet-500" />
      <path d="M 12.9 22.6 L 15.2 25 L 19.3 20.2" className="stroke-white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Cellular automata: a glider on its grid, with the two cells it is about to switch on */
export function CellularAutomataIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="9.5" y="2.5" width="6" height="6" rx="1.2" className="fill-amber-400" />
      <rect x="16.5" y="9.5" width="6" height="6" rx="1.2" className="fill-amber-400" />
      <rect x="2.5" y="16.5" width="6" height="6" rx="1.2" className="fill-amber-400" />
      <rect x="9.5" y="16.5" width="6" height="6" rx="1.2" className="fill-amber-400" />
      <rect x="16.5" y="16.5" width="6" height="6" rx="1.2" className="fill-amber-400" />
      <rect x="2.5" y="9.5" width="6" height="6" rx="1.2" className="fill-amber-500" opacity="0.28" />
      <rect x="9.5" y="9.5" width="6" height="6" rx="1.2" className="fill-amber-500" opacity="0.28" />
      <rect x="23.5" y="9.5" width="6" height="6" rx="1.2" className="fill-sky-400" opacity="0.75" />
      <rect x="9.5" y="23.5" width="6" height="6" rx="1.2" className="fill-sky-400" opacity="0.75" />
      <rect x="23.5" y="23.5" width="6" height="6" rx="1.2" className="fill-slate-500" opacity="0.45" />
      <rect x="23.5" y="16.5" width="6" height="6" rx="1.2" className="fill-slate-500" opacity="0.45" />
      <rect x="16.5" y="23.5" width="6" height="6" rx="1.2" className="fill-slate-500" opacity="0.45" />
      <rect x="2.5" y="2.5" width="6" height="6" rx="1.2" className="fill-slate-500" opacity="0.45" />
      <rect x="16.5" y="2.5" width="6" height="6" rx="1.2" className="fill-slate-500" opacity="0.45" />
      <rect x="23.5" y="2.5" width="6" height="6" rx="1.2" className="fill-slate-500" opacity="0.45" />
      <rect x="2.5" y="23.5" width="6" height="6" rx="1.2" className="fill-slate-500" opacity="0.45" />
    </svg>
  );
}

/** Goldbach's conjecture: two primes on a balance, adding up to one even number */
export function GoldbachIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M 7 19 A 9 9 0 0 1 25 19" className="stroke-orange-400" strokeWidth="2" strokeLinecap="round" />
      <path d="M 12 19 A 4 4 0 0 1 20 19" className="stroke-orange-300" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
      <path d="M 3 21 L 29 21" className="stroke-slate-400" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
      <circle cx="7" cy="21" r="3.2" className="fill-sky-400" />
      <circle cx="25" cy="21" r="3.2" className="fill-sky-400" />
      <circle cx="16" cy="8" r="3.4" className="fill-orange-500" />
    </svg>
  );
}

/** Schanuel's conjecture: the curve of the exponential function threading between the stars of the algebraic points, meeting one */
export function SchanuelIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M 3 24 H 29 M 10 29 V 3" className="stroke-slate-400" strokeWidth="1.1" strokeLinecap="round" opacity="0.6" />
      {[[5, 8], [15, 11], [21, 19], [26, 25.5], [15, 27.5], [5, 15], [27, 12]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" className="fill-sky-400" opacity="0.85" />
      ))}
      <path d="M 3 21.6 C 12 19.5 18 14.5 22.5 3.5" className="stroke-violet-500" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="10" cy="18.9" r="2.9" className="fill-amber-400" />
    </svg>
  );
}

/** Diophantine approximation: Ford circles on the number line, with an irrational point between them */
export function DiophantineIcon({ className = '', size = 32 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path d="M 2 27 L 30 27" className="stroke-slate-400" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
      <circle cx="4" cy="15" r="12" className="stroke-teal-600 dark:stroke-teal-300" strokeWidth="1.2" opacity="0.55" />
      <circle cx="28" cy="15" r="12" className="stroke-teal-600 dark:stroke-teal-300" strokeWidth="1.2" opacity="0.55" />
      <circle cx="16" cy="24" r="3" className="stroke-teal-500" strokeWidth="1.3" />
      <circle cx="12" cy="25.67" r="1.33" className="stroke-teal-500" strokeWidth="1" />
      <circle cx="20" cy="25.67" r="1.33" className="stroke-teal-500" strokeWidth="1" />
      <path d="M 18.8 6 L 18.8 27" className="stroke-amber-400" strokeWidth="1.2" strokeDasharray="1.6 1.4" />
      <circle cx="18.8" cy="27" r="1.6" className="fill-amber-400" />
    </svg>
  );
}

/** The Skolem problem: the terms of a recurrence as stems around an axis, one of them landing exactly on zero */
export function SkolemIcon({ className = '', size = 32 }: IconProps) {
  const stems: [number, number][] = [
    [4, -5],
    [8, 7],
    [12, -9],
    [20, 11],
    [24, -12],
    [28, 13],
  ];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path d="M 2 16 L 30 16" className="stroke-slate-400" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
      {stems.map(([x, h]) => (
        <g key={x}>
          <path d={`M ${x} 16 L ${x} ${16 - h}`} className="stroke-amber-500 dark:stroke-amber-300" strokeWidth="1.3" opacity="0.8" />
          <circle cx={x} cy={16 - h} r="1.5" className="fill-amber-500 dark:fill-amber-300" />
        </g>
      ))}
      <circle cx="16" cy="16" r="2.4" className="fill-rose-500" />
    </svg>
  );
}

export function KnotTheoryIcon({ className = '', size = 32 }: IconProps) {
  // A trefoil drawn as three lobes, with gaps at the under-crossings.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <g className="stroke-cyan-500 dark:stroke-cyan-300" strokeWidth="2.4" strokeLinecap="round" fill="none">
        <path d="M 13.2 20.6 C 6 25 2.5 17 7 12.5 C 10 9.5 14.5 10.5 17.5 14" />
        <path d="M 19.4 17.2 C 22.5 21 21 27.5 16 27.5 C 11.5 27.5 10.2 23 11.5 19" />
        <path d="M 13.5 11 C 13 5.5 19.5 3 23 6.5 C 27 10.5 25 18 19 18.5 C 16.5 18.7 15 18.3 13.8 17.6" />
      </g>
    </svg>
  );
}

export function KakeyaIcon({ className = '', size = 32 }: IconProps) {
  // A fan of unit segments, one per direction, slid together so they overlap: a Perron tree.
  const tips = [5, 9.5, 14, 18.5, 23, 27.5];
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <g className="stroke-fuchsia-500 dark:stroke-fuchsia-300" strokeWidth="1.8" strokeLinecap="round">
        {tips.map((x, i) => (
          <line key={x} x1={x} y1="5" x2={11 + i * 2} y2="27" />
        ))}
      </g>
      <line x1="4" y1="27" x2="28" y2="27" className="stroke-fuchsia-600/50 dark:stroke-fuchsia-400/50" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function YangMillsIcon({ className = '', size = 32 }: IconProps) {
  // A plaquette: four links walked round a square, with the flux through it.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <rect x="6" y="6" width="20" height="20" className="stroke-orange-500 dark:stroke-orange-300" strokeWidth="2" />
      <g className="fill-orange-500 dark:fill-orange-300">
        <path d="M19 26 L14 22.8 L14 29.2 Z" />
        <path d="M26 13 L22.8 18 L29.2 18 Z" />
        <path d="M13 6 L18 2.8 L18 9.2 Z" />
        <path d="M6 19 L2.8 14 L9.2 14 Z" />
      </g>
      <circle cx="16" cy="16" r="4.2" className="stroke-sky-500 dark:stroke-sky-300" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="1.5" className="fill-sky-500 dark:fill-sky-300" />
    </svg>
  );
}

export function CollatzConjectureIcon({ className = '', size = 32 }: IconProps) {
  // The hailstone flight of 7: up to 52 and back down to 1, on a square-root scale.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <line x1="3" y1="28.5" x2="29" y2="28.5" className="stroke-blue-600/40 dark:stroke-blue-400/40" strokeWidth="1.2" strokeLinecap="round" />
      <polyline
        points="4,19.5 5.5,12.9 7,17.3 8.5,9.3 10,14.7 11.5,5 13,11.6 14.5,16.3 16,7.8 17.5,13.6 19,17.8 20.5,20.8 22,15.1 23.5,18.8 25,21.7 26.5,23.9 28,27"
        className="stroke-blue-500 dark:stroke-blue-300"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="11.5" cy="5" r="1.8" className="fill-orange-400" />
      <circle cx="28" cy="27" r="1.8" className="fill-emerald-400" />
    </svg>
  );
}

export function NavierStokesIcon({ className = '', size = 32 }: IconProps) {
  // A vortex: a spiral wound by the flow, fed by streamlines, with its core (where a singularity would sit) lit.
  const spiral =
    '17.4,16.0 17.5,15.6 17.6,15.2 17.5,14.8 17.3,14.4 16.9,14.0 16.5,13.6 15.9,13.4 15.3,13.3 14.7,13.4 14.0,13.6 13.4,14.0 12.9,14.6 12.5,15.3 12.2,16.2 12.2,17.0 12.4,18.0 12.8,18.8 13.4,19.6 14.2,20.3 15.2,20.7 16.3,21.0 17.5,20.9 18.6,20.6 19.7,20.0 20.7,19.2 21.4,18.1 21.9,16.9 22.1,15.5 22.0,14.1 21.6,12.7 20.8,11.4 19.8,10.3 18.4,9.4 16.9,8.9 15.3,8.7 13.6,8.9 11.9,9.5 10.5,10.4 9.2,11.7 8.3,13.3 7.7,15.1 7.5,17.0 7.8,19.0 8.5,20.8 9.7,22.5 11.2,23.9 13.1,24.9';
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M 2 5.5 C 9 5.5, 12 3.5, 18 4.5 C 24 5.5, 26 8, 29 9" className="stroke-violet-600/50 dark:stroke-violet-400/50" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M 3 26.5 C 8 28, 14 29, 20 27.5" className="stroke-violet-600/50 dark:stroke-violet-400/50" strokeWidth="1.3" strokeLinecap="round" />
      <polyline points={spiral} className="stroke-violet-500 dark:stroke-violet-300" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="16" r="1.8" className="fill-amber-400" />
    </svg>
  );
}

export function HowComputersWorkIcon({ className = '', size = 32 }: IconProps) {
  // A chip: a package with three pins on each side and a logic gate (an AND) on its die.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {[10, 16, 22].map((p) => (
        <g key={p} className="stroke-purple-600/70 dark:stroke-purple-400/70" strokeWidth="1.8" strokeLinecap="round">
          <line x1={p} y1="2.5" x2={p} y2="6.5" />
          <line x1={p} y1="25.5" x2={p} y2="29.5" />
          <line x1="2.5" y1={p} x2="6.5" y2={p} />
          <line x1="25.5" y1={p} x2="29.5" y2={p} />
        </g>
      ))}
      <rect x="6.5" y="6.5" width="19" height="19" rx="2.5" className="stroke-purple-500 dark:stroke-purple-300" strokeWidth="1.8" />
      <path d="M 11.5 11.5 H 16 A 4.5 4.5 0 0 1 16 20.5 H 11.5 Z" className="fill-purple-500/25 stroke-purple-500 dark:stroke-purple-300" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M 20.5 16 H 23" className="stroke-amber-400" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function TheoryOfComputationIcon({ className = '', size = 32 }: IconProps) {
  // A Turing machine: a strip of tape with some cells written, and the head over one cell.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M 1.5 17.5 H 30.5 M 1.5 25.5 H 30.5" className="stroke-teal-600/60 dark:stroke-teal-400/60" strokeWidth="1.3" strokeLinecap="round" />
      {[7.5, 13.5, 19.5, 25.5].map((x) => (
        <line key={x} x1={x} y1="17.5" x2={x} y2="25.5" className="stroke-teal-600/60 dark:stroke-teal-400/60" strokeWidth="1.3" />
      ))}
      {[3, 9, 21].map((x) => (
        <rect key={x} x={x} y="19.5" width="3" height="4" rx="0.6" className="fill-teal-500 dark:fill-teal-300" />
      ))}
      <rect x="12.6" y="16.6" width="7.8" height="9.8" rx="1" className="stroke-amber-400" strokeWidth="1.8" />
      <circle cx="16.5" cy="7" r="4.2" className="stroke-teal-500 dark:stroke-teal-300" strokeWidth="1.8" />
      <path d="M 16.5 11.2 V 15" className="stroke-amber-400" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M 14.4 13.2 L 16.5 15.4 L 18.6 13.2" className="stroke-amber-400" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function FunctionsIcon({ className = '', size = 32 }: IconProps) {
  // A graph on its axes, with one input read off as one output.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M5 3v24h24" className="stroke-orange-700/50 dark:stroke-orange-300/50" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 27V12.5H5" className="stroke-emerald-500 dark:stroke-emerald-400" strokeWidth="1.5" strokeDasharray="2.5 2.2" />
      <path d="M6.5 24C13 24 17.5 20 20 12.5S25 5 28 4.5" className="stroke-orange-500 dark:stroke-orange-400" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="20" cy="12.5" r="2.6" className="fill-orange-600 dark:fill-orange-300" />
    </svg>
  );
}

/** Each math module's icon, keyed by registry id (see lib/modules.ts). */
/** A 32 × 32 frame for the economics module icons */
function Frame({ size, className, children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {children}
    </svg>
  );
}

/** Supply and demand: a falling and a rising curve meeting at equilibrium */
export function SupplyAndDemandIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 5 4 L 5 27 L 28 27" className="stroke-amber-700 dark:stroke-amber-200" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 8 7 Q 14 17 26 23" className="stroke-sky-500" strokeWidth="2" strokeLinecap="round" />
      <path d="M 8 24 Q 18 17 26 6" className="stroke-orange-500" strokeWidth="2" strokeLinecap="round" />
      <path d="M 5 17 L 16.5 17 L 16.5 27" className="stroke-amber-500" strokeWidth="1" strokeDasharray="1.6 1.4" />
      <circle cx="16.5" cy="17" r="2.2" className="fill-amber-400" />
    </Frame>
  );
}

/** Finance: a coin, and the compounding curve it grows along */
export function FinanceIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 4 4 L 4 28 L 28 28" className="stroke-purple-700 dark:stroke-purple-200" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 6.5 25.5 Q 21 24 27 5" className="stroke-purple-500 dark:stroke-purple-400" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="12.5" cy="11.5" r="6" className="fill-amber-400/25 stroke-amber-400" strokeWidth="1.8" />
      <path d="M 14.7 9.4 Q 12.5 7.9 10.9 9.2 Q 9.6 10.8 12.5 11.5 Q 15.4 12.2 14.1 13.9 Q 12.5 15.1 10.3 13.6 M 12.5 7.4 V 15.6" className="stroke-amber-400" strokeWidth="1.2" strokeLinecap="round" />
    </Frame>
  );
}

/** Consumer choice: a budget line touching the highest indifference curve */
export function ConsumerChoiceIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 5 4 L 5 27 L 28 27" className="stroke-violet-700 dark:stroke-violet-200" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 6 6 L 27 26" className="stroke-violet-500" strokeWidth="2" strokeLinecap="round" />
      <path d="M 9 5 Q 11 20 28 21" className="stroke-violet-300/60" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M 11 4 Q 14 16.5 28 17" className="stroke-fuchsia-400" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16.4" cy="15.9" r="2.2" className="fill-fuchsia-300" />
    </Frame>
  );
}

/** Firms and markets: marginal cost rising through the bottom of average cost */
export function FirmsAndMarketsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 5 4 L 5 27 L 28 27" className="stroke-emerald-700 dark:stroke-emerald-200" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 7 8 Q 16 26 27 10" className="stroke-emerald-500" strokeWidth="2" strokeLinecap="round" />
      <path d="M 7 20 Q 12 24 16 18 T 24 5" className="stroke-teal-300" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16.6" cy="17.3" r="2.2" className="fill-emerald-300" />
    </Frame>
  );
}

/** Auctions and market design: a gavel striking its block, with a rising price line */
export function AuctionsAndMarketDesignIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <rect x="9" y="5" width="11" height="6" rx="1.5" transform="rotate(-35 14.5 8)" className="fill-amber-500/20 stroke-amber-500" strokeWidth="1.4" />
      <path d="M 17 12 L 26 22" className="stroke-amber-400" strokeWidth="2" strokeLinecap="round" />
      <rect x="4" y="23" width="13" height="4" rx="1" className="fill-amber-300/30 stroke-amber-300" strokeWidth="1.2" />
      <path d="M 19 28 L 22 25 L 25 26.5 L 29 21" className="stroke-sky-400" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </Frame>
  );
}

/** Emergent economies: a grid of agents sorting themselves into clusters */
export function EmergentEconomiesIcon({ className = '', size = 32 }: IconProps) {
  const cells = ['aabbb', 'aabbb', 'aaabb', 'ab.bb', 'aaa.b'];
  return (
    <Frame size={size} className={className}>
      {cells.flatMap((row, j) =>
        [...row].map((c, i) =>
          c === '.' ? null : (
            <rect
              key={`${i}-${j}`}
              x={4 + i * 5}
              y={4 + j * 5}
              width="4"
              height="4"
              rx="1"
              className={c === 'a' ? 'fill-cyan-400' : 'fill-amber-400'}
            />
          )
        )
      )}
    </Frame>
  );
}

/** Social choice: three candidates chasing each other round a cycle */
export function SocialChoiceIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 16 7 A 10 10 0 0 1 25 21" className="stroke-indigo-400" strokeWidth="1.6" />
      <path d="M 23 24 A 10 10 0 0 1 9 24" className="stroke-indigo-400" strokeWidth="1.6" />
      <path d="M 7 21 A 10 10 0 0 1 14 7" className="stroke-indigo-400" strokeWidth="1.6" />
      <circle cx="16" cy="6" r="3.2" className="fill-rose-400" />
      <circle cx="26" cy="23" r="3.2" className="fill-sky-400" />
      <circle cx="6" cy="23" r="3.2" className="fill-amber-300" />
    </Frame>
  );
}

/** Economic geography: Christaller's hexagons around a central town */
export function EconomicGeographyIcon({ className = '', size = 32 }: IconProps) {
  const hex = (cx: number, cy: number, r: number) =>
    Array.from({ length: 6 }, (_, k) => {
      const a = (Math.PI / 3) * k;
      return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
    }).join(' ');
  return (
    <Frame size={size} className={className}>
      <polygon points={hex(16, 16, 12)} className="fill-teal-500/10 stroke-teal-500" strokeWidth="1.4" />
      <polygon points={hex(16, 16, 6.5)} className="stroke-teal-300" strokeWidth="1.2" />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <circle key={k} cx={16 + 12 * Math.cos((Math.PI / 3) * k)} cy={16 + 12 * Math.sin((Math.PI / 3) * k)} r="1.5" className="fill-teal-200" />
      ))}
      <circle cx="16" cy="16" r="2.6" className="fill-amber-300" />
    </Frame>
  );
}

/** Economic growth: income per person, flat for centuries, then a hockey stick */
export function EconomicGrowthIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 4 27 L 28 27" className="stroke-emerald-700 dark:stroke-emerald-200" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 4 24 L 9 23.6 L 14 24 L 18 23.2 L 21 21.5 L 23.5 17.5 L 25.5 11.5 L 27 5" className="stroke-emerald-400" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="27" cy="5" r="2.2" className="fill-emerald-300" />
    </Frame>
  );
}

/** Bubbles and panics: a price that soars and crashes */
export function BubblesAndPanicsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 4 27 L 28 27" className="stroke-rose-700 dark:stroke-rose-200" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 4 23 L 8 22 L 11 20 L 14 17 L 17 12 L 19 7 L 21 5 L 22 14 L 24 21 L 28 22" className="stroke-rose-400" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx="21" cy="5" r="2.2" className="fill-rose-300" />
    </Frame>
  );
}

/** Lemons and signals: a car with a hidden lemon */
export function LemonsAndSignalsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <path d="M 4 20 L 6 14 Q 7 12 9 12 L 20 12 Q 22 12 24 15 L 28 17 L 28 21 L 4 21 Z" className="fill-orange-500/15 stroke-orange-500" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="9.5" cy="22" r="2.4" className="fill-orange-300" />
      <circle cx="22.5" cy="22" r="2.4" className="fill-orange-300" />
      <ellipse cx="16" cy="7" rx="4.5" ry="3.2" className="fill-yellow-300" />
      <path d="M 20 5 L 22.5 3.5" className="stroke-lime-400" strokeWidth="1.4" strokeLinecap="round" />
    </Frame>
  );
}

/** Cycles and chaos: an orbit spiralling around a cycle */
export function CyclesAndChaosIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <ellipse cx="16" cy="16" rx="11" ry="7" transform="rotate(-25 16 16)" className="stroke-fuchsia-500" strokeWidth="1.6" />
      <ellipse cx="16" cy="16" rx="6.5" ry="3.8" transform="rotate(-25 16 16)" className="stroke-fuchsia-300" strokeWidth="1.2" opacity="0.8" />
      <circle cx="25.5" cy="11" r="2.2" className="fill-fuchsia-200" />
    </Frame>
  );
}

/** Macroeconomics: a growth path through shaded recessions */
export function MacroeconomicsIcon({ className = '', size = 32 }: IconProps) {
  return (
    <Frame size={size} className={className}>
      <rect x="11" y="5" width="4" height="22" className="fill-slate-400/25" />
      <rect x="21" y="5" width="3" height="22" className="fill-slate-400/25" />
      <path d="M 5 4 L 5 27 L 28 27" className="stroke-blue-700 dark:stroke-blue-200" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
      <path d="M 6 22 L 10 18.5 L 13 20.5 L 16 16 L 20 12.5 L 22.5 14.5 L 27 7" className="stroke-blue-500" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="27" cy="7" r="2" className="fill-blue-300" />
    </Frame>
  );
}

export function WavesAndOpticsIcon({ className = '', size = 32 }: IconProps) {
  // A wave arriving at a convex lens, which bends it into rays that meet at a focus.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path
        d="M 2 16 Q 3.75 9 5.5 16 T 9 16 T 12.5 16"
        className="stroke-fuchsia-500 dark:stroke-fuchsia-300"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <ellipse cx="16" cy="16" rx="2.6" ry="11" className="fill-fuchsia-500/20 stroke-fuchsia-600/80 dark:stroke-fuchsia-400/80" strokeWidth="1.5" />
      <path d="M 18.5 9 L 29 16 M 18.5 23 L 29 16 M 18.6 16 H 29" className="stroke-amber-400" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="29" cy="16" r="1.4" className="fill-amber-300" />
    </svg>
  );
}

export function BlackHolesIcon({ className = '', size = 32 }: IconProps) {
  // A black hole's shadow ringed by light, with a tilted accretion disk passing in front of it.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <circle cx="16" cy="15" r="9" className="fill-teal-500/15 stroke-teal-500 dark:stroke-teal-300" strokeWidth="1.6" />
      <circle cx="16" cy="15" r="6.2" className="fill-slate-950 dark:fill-black" />
      <ellipse cx="16" cy="16.5" rx="14" ry="3.6" className="stroke-amber-400" strokeWidth="1.8" />
      <path d="M 9.8 18.2 Q 16 20.6 22.2 18.2" className="stroke-orange-500 dark:stroke-orange-300" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function QuantumMechanicsIcon({ className = '', size = 32 }: IconProps) {
  // A wave held in a well: the second level, with its cloud of probability.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path d="M 5 17 C 8 5 13 5 16 17 C 19 29 24 29 27 17 Z" className="fill-emerald-500/25" />
      <path d="M 2.5 5 H 5 V 28 H 27 V 5 H 29.5" className="stroke-amber-500 dark:stroke-amber-300" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M 5 17 C 8 5 13 5 16 17 C 19 29 24 29 27 17" className="stroke-emerald-600 dark:stroke-emerald-300" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="7" y1="17" x2="25" y2="17" className="stroke-emerald-500/50" strokeWidth="1" strokeDasharray="1.5 2" />
    </svg>
  );
}

export const MODULE_ICONS: Record<ModuleId, (props: IconProps) => React.JSX.Element> = {
  'group-theory': GroupTheoryIcon,
  'galois-theory': GaloisTheoryIcon,
  'complex-analysis': ComplexAnalysisIcon,
  'topology': TopologyIcon,
  'graph-theory': GraphTheoryIcon,
  'proof-techniques': ProofTechniquesIcon,
  'linear-algebra': LinearAlgebraIcon,
  'real-analysis': RealAnalysisIcon,
  'number-theory': NumberTheoryIcon,
  'algorithms': AlgorithmsIcon,
  'data-structures': DataStructuresIcon,
  'differential-geometry': DifferentialGeometryIcon,
  'fourier': FourierIcon,
  'fractals': FractalsIcon,
  'quantum': QuantumIcon,
  'fluids': FluidDynamicsIcon,
  'relativity': RelativityIcon,
  'string-theory': StringTheoryIcon,
  'aperiodic': AperiodicIcon,
  'random-matrix': RandomMatrixIcon,
  'ramsey-theory': RamseyTheoryIcon,
  'sphere-packing': SpherePackingIcon,
  'hyperbolic-geometry': HyperbolicGeometryIcon,
  'lie-groups': LieGroupsIcon,
  'particle-physics': ParticlePhysicsIcon,
  'category-theory': CategoryTheoryIcon,
  'tda': TDAIcon,
  'diff-equations': DiffEquationsIcon,
  'partial-differential-equations': PartialDifferentialEquationsIcon,
  'probability': ProbabilityIcon,
  'representation-theory': RepresentationTheoryIcon,
  'symmetry': SymmetryIcon,
  'set-theory': SetTheoryIcon,
  'p-adic-numbers': PAdicNumbersIcon,
  'model-theory': ModelTheoryIcon,
  'geometric-flows': GeometricFlowsIcon,
  'algebraic-topology': AlgebraicTopologyIcon,
  'four-color-theorem': FourColorTheoremIcon,
  'hopf-fibration': HopfFibrationIcon,
  'game-theory': GameTheoryIcon,
  'measure-theory': MeasureTheoryIcon,
  'functional-analysis': FunctionalAnalysisIcon,
  'simple-groups': SimpleGroupsIcon,
  'combinatorics': CombinatoricsIcon,
  'rings-and-fields': RingsAndFieldsIcon,
  'logic': LogicIcon,
  'optimization': OptimizationIcon,
  'electromagnetism': ElectromagnetismIcon,
  'minimal-surfaces': MinimalSurfacesIcon,
  'algebraic-geometry': AlgebraicGeometryIcon,
  'schemes': SchemesIcon,
  'machine-learning': MachineLearningIcon,
  'information-theory': InformationTheoryIcon,
  'beautiful-varieties': BeautifulVarietiesIcon,
  'homotopy-type-theory': HomotopyTypeTheoryIcon,
  'loop-quantum-gravity': LoopQuantumGravityIcon,
  'frontier-geometry': FrontierGeometryIcon,
  'billiards': BilliardsIcon,
  'differential-calculus': DifferentialCalculusIcon,
  'integral-calculus': IntegralCalculusIcon,
  'vector-calculus': VectorCalculusIcon,
  'computational-complexity': ComputationalComplexityIcon,
  'reinforcement-learning': ReinforcementLearningIcon,
  'langlands-program': LanglandsProgramIcon,
  'statistics': StatisticsIcon,
  'p-versus-np': PvsNPIcon,
  'quantum-field-theory': QFTIcon,
  'riemann-hypothesis': RiemannIcon,
  'classical-mechanics': MechanicsIcon,
  'thermodynamics': ThermoIcon,
  'waves-and-optics': WavesAndOpticsIcon,
  'black-holes': BlackHolesIcon,
  chaos: ChaosIcon,
  'number-systems': NumberSystemsIcon,
  'convexity-and-polytopes': ConvexityAndPolytopesIcon,
  cosmology: CosmologyIcon,
  'quantum-mechanics': QuantumMechanicsIcon,
  'geometry': GeometryIcon,
  'yang-mills': YangMillsIcon,
  'hodge-conjecture': HodgeIcon,
  'birch-swinnerton-dyer': BsdIcon,
  'navier-stokes': NavierStokesIcon,
  'cryptography': CryptographyIcon,
  'poincare-conjecture': PoincareIcon,
  'abc-conjecture': AbcIcon,
  'fermats-last-theorem': FermatIcon,
  'twin-primes': TwinPrimesIcon,
  'goldbach-conjecture': GoldbachIcon,
  'coloring-the-plane': ColoringPlaneIcon,
  'proof-assistants': ProofAssistantsIcon,
  'cellular-automata': CellularAutomataIcon,
  'diophantine-approximation': DiophantineIcon,
  'skolem-problem': SkolemIcon,
  'schanuels-conjecture': SchanuelIcon,
  'knot-theory': KnotTheoryIcon,
  'kakeya-conjecture': KakeyaIcon,
  'collatz-conjecture': CollatzConjectureIcon,
  functions: FunctionsIcon,
  'error-correcting-codes': ErrorCorrectingCodesIcon,
  'fast-multiplication': FastMultiplicationIcon,
  'how-computers-work': HowComputersWorkIcon,
  'how-language-models-work': HowLanguageModelsWorkIcon,
  'theory-of-computation': TheoryOfComputationIcon,
  'supply-and-demand': SupplyAndDemandIcon,
  'consumer-choice': ConsumerChoiceIcon,
  finance: FinanceIcon,
  'firms-and-markets': FirmsAndMarketsIcon,
  'emergent-economies': EmergentEconomiesIcon,
  'social-choice': SocialChoiceIcon,
  'auctions-and-market-design': AuctionsAndMarketDesignIcon,
  'economic-geography': EconomicGeographyIcon,
  'economic-growth': EconomicGrowthIcon,
  'bubbles-and-panics': BubblesAndPanicsIcon,
  'lemons-and-signals': LemonsAndSignalsIcon,
  'cycles-and-chaos': CyclesAndChaosIcon,
  'macroeconomics': MacroeconomicsIcon,
};
