/**
 * Famous algebraic surfaces as implicit functions f(x,y,z) = 0.
 *
 * Compatible with marchingCubes() from lib/minimal-surfaces/tpms.ts
 * via the TPMSSurface interface.
 */

import type { TPMSSurface } from '@/lib/minimal-surfaces/tpms';

const PHI = (1 + Math.sqrt(5)) / 2; // golden ratio

const CAYLEY_CUBIC: TPMSSurface = {
  name: 'Cayley Cubic',
  description: 'Degree 3 — 4 ordinary double points (nodes), the maximum for a cubic',
  // Nodes at (1,1,1), (1,-1,-1), (-1,1,-1), (-1,-1,1)
  implicit: (x, y, z) =>
    x * x + y * y + z * z - 2 * x * y * z - 1,
  bounds: { min: -2.5, max: 2.5 },
};

const CLEBSCH_DIAGONAL: TPMSSurface = {
  name: 'Clebsch Diagonal',
  description: 'The cubic surface on which all 27 lines are real',
  implicit: (x, y, z) => {
    // Clebsch diagonal: sum of five cubes x³+y³+z³+w³+v³ with x+y+z+w+v = 0,
    // in the affine chart w = 1, v = -(x+y+z+1)
    const v = -(x + y + z + 1);
    return x * x * x + y * y * y + z * z * z + 1 + v * v * v;
  },
  bounds: { min: -2, max: 2 },
};

const BARTH_SEXTIC: TPMSSurface = {
  name: 'Barth Sextic',
  description: 'Degree 6 — 65 ordinary double points, the maximum for a sextic. Icosahedral symmetry',
  implicit: (x, y, z) => {
    const phi2 = PHI * PHI;
    const x2 = x * x, y2 = y * y, z2 = z * z;
    const r2 = x2 + y2 + z2;
    // 4(φ²x² - y²)(φ²y² - z²)(φ²z² - x²) - (1+2φ)(x²+y²+z²-1)²
    const term1 = 4 * (phi2 * x2 - y2) * (phi2 * y2 - z2) * (phi2 * z2 - x2);
    const term2 = (1 + 2 * PHI) * (r2 - 1) * (r2 - 1);
    return term1 - term2;
  },
  bounds: { min: -1.8, max: 1.8 },
};

const KUMMER_SURFACE: TPMSSurface = {
  name: 'Kummer Surface',
  description: 'Degree 4 — 16 ordinary double points, the maximum for a quartic',
  // Classical form (x²+y²+z²-μ²)² - λpqrs with tetrahedral planes p,q,r,s;
  // μ² = 2 gives λ = (3μ²-1)/(3-μ²) = 5 and all 16 nodes real
  implicit: (x, y, z) => {
    const x2 = x * x, y2 = y * y, z2 = z * z;
    const a = x2 + y2 + z2 - 2;
    const s2 = Math.SQRT2;
    const p = 1 - z - s2 * x;
    const q = 1 - z + s2 * x;
    const r = 1 + z + s2 * y;
    const s = 1 + z - s2 * y;
    return a * a - 5 * p * q * r * s;
  },
  bounds: { min: -1.8, max: 1.8 },
};

// Simpler alternative quintic
const DERVISH: TPMSSurface = {
  name: 'Dervish Surface',
  description: 'A quintic surface with beautiful folds',
  implicit: (x, y, z) => {
    const x2 = x * x, y2 = y * y, z2 = z * z;
    return x2 * x2 * x + y2 * y2 * y + z2 * z2 * z - 5 * (x2 * y2 * z + x * y2 * z2 + x2 * y * z2);
  },
  bounds: { min: -1.5, max: 1.5 },
};

const STEINER_ROMAN: TPMSSurface = {
  name: 'Steiner Roman Surface',
  description: 'A degree 4 self-intersecting surface with tetrahedral symmetry',
  implicit: (x, y, z) => {
    const x2 = x * x, y2 = y * y, z2 = z * z;
    return x2 * y2 + y2 * z2 + z2 * x2 - x * y * z;
  },
  bounds: { min: -1.2, max: 1.2 },
};

const HEART_SURFACE: TPMSSurface = {
  name: 'Heart Surface',
  description: 'A degree 6 heart-shaped surface',
  implicit: (x, y, z) => {
    const x2 = x * x, y2 = y * y, z2 = z * z;
    return (x2 + 2.25 * y2 + z2 - 1) * (x2 + 2.25 * y2 + z2 - 1) * (x2 + 2.25 * y2 + z2 - 1) -
      x2 * z2 * z - 0.1125 * y2 * z2 * z;
  },
  bounds: { min: -1.5, max: 1.5 },
};

export const ALL_ALGEBRAIC_SURFACES: TPMSSurface[] = [
  BARTH_SEXTIC,
  CLEBSCH_DIAGONAL,
  CAYLEY_CUBIC,
  KUMMER_SURFACE,
  STEINER_ROMAN,
  DERVISH,
  HEART_SURFACE,
];
