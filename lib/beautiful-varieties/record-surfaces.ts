/**
 * The World-Record Surfaces
 *
 * Implicit equations (affine chart w = 1) of the surfaces holding the
 * records for the number of ordinary double points (nodes) on a degree-d
 * surface in P^3, plus the record table for the chart demo and the
 * one-parameter Kummer family for the node-formation demo.
 *
 * All equations are the published ones:
 * - Cayley cubic: the 4-nodal cubic in the symmetric form
 *   x^2 + y^2 + z^2 + 2xyz = 1 (nodes at the four points (±1,±1,±1)
 *   with an odd number of minus signs).
 * - Kummer quartic family: (x^2+y^2+z^2 - mu^2)^2 - lambda*pqrs with
 *   lambda = (3mu^2 - 1)/(3 - mu^2) and p,q,r,s the classical tetrahedral
 *   planes.
 * - Togliatti quintic: the standard equation (Togliatti 1940 / van Straten,
 *   as on MathWorld) with the nested radical sqrt(5 - sqrt(5)).
 * - Barth sextic and decic: Barth 1996, golden-ratio equations.
 * - Labs septic: Labs 2004 (math.AG/0409348), with the algebraic number
 *   alpha, the real root of 7a^3 + 7a + 1 = 0.
 * - Endrass octic: Endrass 1997, the X8^- variant.
 * - Sarti dodecic: Sarti 1999, invariant of the bipolyhedral group.
 *
 * Compatible with marchingCubes() from lib/minimal-surfaces/tpms.ts.
 */

import type { TPMSSurface } from '@/lib/minimal-surfaces/tpms';

const PHI = (1 + Math.sqrt(5)) / 2;
const SQRT2 = Math.SQRT2;
const SQRT5 = Math.sqrt(5);

export interface RecordSurface extends TPMSSurface {
  /** Degree of the defining polynomial */
  degree: number;
  /** Total number of ordinary double points (over C) */
  nodes: number;
  /** Who found it and when */
  discoverer: string;
  year: number;
  /** Is this count proven maximal for its degree? */
  provenMaximal: boolean;
  /** Short record-status line for the caption */
  recordNote: string;
  /** Triangles with a vertex beyond this radius are discarded (ball clip) */
  clipRadius: number;
}

// ─── Degree 3: Cayley cubic — 4 nodes ─────────────────────────────────────────

const CAYLEY_CUBIC_4: RecordSurface = {
  name: 'Cayley cubic',
  description:
    'Four nodes at alternating vertices of a cube — every 4-nodal cubic is projectively equivalent to this one.',
  degree: 3,
  nodes: 4,
  discoverer: 'Arthur Cayley',
  year: 1869,
  provenMaximal: true,
  recordNote: 'mu(3) = 4, proven maximal (classification of cubic surfaces)',
  implicit: (x, y, z) => x * x + y * y + z * z + 2 * x * y * z - 1,
  bounds: { min: -3, max: 3 },
  clipRadius: 3,
};

// ─── Degree 4: Kummer quartic — 16 nodes ──────────────────────────────────────

const KUMMER_MU2_DEFAULT = 1.5;

/** Classical tetrahedral planes of the Kummer family, as n.X = d (w = 1). */
const KUMMER_PLANES: { n: [number, number, number]; d: number }[] = [
  { n: [SQRT2, 0, 1], d: 1 }, //  p = 1 - z - sqrt2 x
  { n: [-SQRT2, 0, 1], d: 1 }, // q = 1 - z + sqrt2 x
  { n: [0, SQRT2, 1], d: -1 }, // r = 1 + z + sqrt2 y
  { n: [0, -SQRT2, 1], d: -1 }, // s = 1 + z - sqrt2 y
];

/** The Kummer quartic family with parameter mu^2. */
export function kummerImplicit(mu2: number): (x: number, y: number, z: number) => number {
  const lambda = (3 * mu2 - 1) / (3 - mu2);
  return (x, y, z) => {
    const a = x * x + y * y + z * z - mu2;
    const p = 1 - z - SQRT2 * x;
    const q = 1 - z + SQRT2 * x;
    const r = 1 + z + SQRT2 * y;
    const s = 1 + z - SQRT2 * y;
    return a * a - lambda * p * q * r * s;
  };
}

/**
 * The real nodes of the Kummer quartic at parameter mu^2. Four nodes sit off
 * the tetrahedral planes, at (±x0, 0, z0) and (0, ±x0, -z0) with
 * z0 = (1 - mu^2)/2 and x0^2 = mu^2 - z0^2 - lambda (1 + z0)^2 — real
 * throughout the demo's parameter range (they merge at the origin at
 * mu^2 = 1). The other twelve lie on pairwise intersections of the four
 * planes and are real exactly when mu^2 >= 1; each is a solution of
 * {plane_i = plane_j = 0, x^2+y^2+z^2 = mu^2}.
 */
export function kummerNodes(mu2: number): [number, number, number][] {
  const pts: [number, number, number][] = [];
  const lambda = (3 * mu2 - 1) / (3 - mu2);
  const z0 = (1 - mu2) / 2;
  const x02 = mu2 - z0 * z0 - lambda * (1 + z0) * (1 + z0);
  if (x02 > 0) {
    const x0 = Math.sqrt(x02);
    pts.push([x0, 0, z0], [-x0, 0, z0], [0, x0, -z0], [0, -x0, -z0]);
  }
  if (mu2 < 1) return pts;
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      const { n: n1, d: d1 } = KUMMER_PLANES[i];
      const { n: n2, d: d2 } = KUMMER_PLANES[j];
      // Line direction
      const dir: [number, number, number] = [
        n1[1] * n2[2] - n1[2] * n2[1],
        n1[2] * n2[0] - n1[0] * n2[2],
        n1[0] * n2[1] - n1[1] * n2[0],
      ];
      const len2 = dir[0] ** 2 + dir[1] ** 2 + dir[2] ** 2;
      if (len2 < 1e-12) continue; // parallel planes
      // Point on the line: p0 = (d1*(n2 x dir) + d2*(dir x n1)) / |dir|^2
      const n2xd: [number, number, number] = [
        n2[1] * dir[2] - n2[2] * dir[1],
        n2[2] * dir[0] - n2[0] * dir[2],
        n2[0] * dir[1] - n2[1] * dir[0],
      ];
      const dxn1: [number, number, number] = [
        dir[1] * n1[2] - dir[2] * n1[1],
        dir[2] * n1[0] - dir[0] * n1[2],
        dir[0] * n1[1] - dir[1] * n1[0],
      ];
      const p0: [number, number, number] = [
        (d1 * n2xd[0] + d2 * dxn1[0]) / len2,
        (d1 * n2xd[1] + d2 * dxn1[1]) / len2,
        (d1 * n2xd[2] + d2 * dxn1[2]) / len2,
      ];
      // Solve |p0 + t dir|^2 = mu^2
      const b = 2 * (p0[0] * dir[0] + p0[1] * dir[1] + p0[2] * dir[2]);
      const c = p0[0] ** 2 + p0[1] ** 2 + p0[2] ** 2 - mu2;
      const disc = b * b - 4 * len2 * c;
      if (disc < 0) continue;
      const sq = Math.sqrt(disc);
      for (const t of [(-b + sq) / (2 * len2), (-b - sq) / (2 * len2)]) {
        pts.push([p0[0] + t * dir[0], p0[1] + t * dir[1], p0[2] + t * dir[2]]);
      }
    }
  }
  return pts;
}

const KUMMER_QUARTIC_16: RecordSurface = {
  name: 'Kummer quartic',
  description:
    'Sixteen nodes in a (16, 6) configuration: each of 16 special planes touches the surface along a conic through 6 of the nodes.',
  degree: 4,
  nodes: 16,
  discoverer: 'Ernst Kummer',
  year: 1864,
  provenMaximal: true,
  recordNote: 'mu(4) = 16, proven maximal (Kummer 1864)',
  implicit: kummerImplicit(KUMMER_MU2_DEFAULT),
  bounds: { min: -3, max: 3 },
  clipRadius: 3,
};

// ─── Degree 5: Togliatti quintic — 31 nodes ───────────────────────────────────

const T_C = Math.sqrt(5 - SQRT5); // the nested radical in Togliatti's equation

const TOGLIATTI_QUINTIC_31: RecordSurface = {
  name: 'Togliatti quintic',
  description:
    'Five-fold symmetry and 31 nodes. Beauville proved in 1980 that no quintic can do better.',
  degree: 5,
  nodes: 31,
  discoverer: 'Eugenio Togliatti',
  year: 1940,
  provenMaximal: true,
  recordNote: 'mu(5) = 31, proven maximal (Beauville 1980)',
  implicit: (x, y, z) => {
    const x2 = x * x;
    const y2 = y * y;
    const quartic =
      x2 * x2 -
      4 * x2 * x -
      10 * x2 * y2 -
      4 * x2 +
      16 * x -
      20 * x * y2 +
      5 * y2 * y2 +
      16 -
      20 * y2;
    const quadric = 4 * (x2 + y2 + z * z) - (1 + 3 * SQRT5);
    return 64 * (x - 1) * quartic - 5 * T_C * (2 * z - T_C) * quadric * quadric;
  },
  bounds: { min: -3.4, max: 3.4 },
  clipRadius: 3.4,
};

// ─── Degree 6: Barth sextic — 65 nodes ────────────────────────────────────────

const BARTH_SEXTIC_65: RecordSurface = {
  name: 'Barth sextic',
  description:
    'Icosahedral symmetry and the golden ratio in every coefficient. 50 nodes are visible here; 15 more sit in the plane at infinity.',
  degree: 6,
  nodes: 65,
  discoverer: 'Wolf Barth',
  year: 1996,
  provenMaximal: true,
  recordNote: 'mu(6) = 65, proven maximal (Jaffe & Ruberman 1997)',
  implicit: (x, y, z) => {
    const phi2 = PHI * PHI;
    const x2 = x * x;
    const y2 = y * y;
    const z2 = z * z;
    const r2 = x2 + y2 + z2;
    return (
      4 * (phi2 * x2 - y2) * (phi2 * y2 - z2) * (phi2 * z2 - x2) -
      (1 + 2 * PHI) * (r2 - 1) * (r2 - 1)
    );
  },
  bounds: { min: -2.4, max: 2.4 },
  clipRadius: 2.4,
};

// ─── Degree 7: Labs septic — 99 nodes ─────────────────────────────────────────

/** The real root of 7a^3 + 7a + 1 = 0 (Labs 2004). */
const LABS_ALPHA = -0.14010685;

const LA = LABS_ALPHA;
const LABS_A1 = (-12 / 7) * LA * LA - (384 / 49) * LA - 8 / 7;
const LABS_A2 = (-32 / 7) * LA * LA + (24 / 49) * LA - 4;
const LABS_A3 = -4 * LA * LA + (24 / 49) * LA - 4;
const LABS_A4 = (-8 / 7) * LA * LA + (8 / 49) * LA - 8 / 7;
const LABS_A5 = 49 * LA * LA - 7 * LA + 50;

const LABS_SEPTIC_99: RecordSurface = {
  name: 'Labs septic',
  description:
    'Found in 2004 with computer algebra over finite fields. Its key coefficient is an algebraic number: the root of 7a³ + 7a + 1 = 0.',
  degree: 7,
  nodes: 99,
  discoverer: 'Oliver Labs',
  year: 2004,
  provenMaximal: false,
  recordNote: 'best known: 99 nodes; upper bound 104 — the gap is open',
  implicit: (x, y, z) => {
    const x2 = x * x;
    const y2 = y * y;
    const z2 = z * z;
    const rho2 = x2 + y2;
    // 7-fold symmetric part
    const p =
      x * (x2 * x2 * x2 - 21 * x2 * x2 * y2 + 35 * x2 * y2 * y2 - 7 * y2 * y2 * y2) +
      7 * z * (rho2 * rho2 * rho2 - 8 * z2 * rho2 * rho2 + 16 * z2 * z2 * rho2) -
      64 * z2 * z2 * z2 * z;
    // Deformation part (w = 1)
    const inner = (z + 1) * rho2 + LABS_A1 * z2 * z + LABS_A2 * z2 + LABS_A3 * z + LABS_A4;
    const u = (z + LABS_A5) * inner * inner;
    return p - u;
  },
  bounds: { min: -2.2, max: 2.2 },
  clipRadius: 2.2,
};

// ─── Degree 8: Endrass octic — 168 nodes ──────────────────────────────────────

const ENDRASS_OCTIC_168: RecordSurface = {
  name: 'Endraß octic',
  description:
    'Built from an 8-fold symmetric plane arrangement. Whether an octic can have more than 168 nodes is unknown.',
  degree: 8,
  nodes: 168,
  discoverer: 'Stephan Endraß',
  year: 1997,
  provenMaximal: false,
  recordNote: 'best known: 168 nodes; upper bound 174 — the gap is open',
  implicit: (x, y, z) => {
    const x2 = x * x;
    const y2 = y * y;
    const z2 = z * z;
    const rho2 = x2 + y2;
    const planes =
      64 *
      (x2 - 1) *
      (y2 - 1) *
      ((x + y) * (x + y) - 2) *
      ((x - y) * (x - y) - 2);
    // X8^- variant (lower signs)
    const g =
      -4 * (1 - SQRT2) * rho2 * rho2 +
      (8 * (2 - SQRT2) * z2 + 2 * (2 - 7 * SQRT2)) * rho2 -
      16 * z2 * z2 +
      8 * (1 + 2 * SQRT2) * z2 -
      (1 - 12 * SQRT2);
    return planes - g * g;
  },
  bounds: { min: -3, max: 3 },
  clipRadius: 3,
};

// ─── Degree 10: Barth decic — 345 nodes ───────────────────────────────────────

const BARTH_DECIC_345: RecordSurface = {
  name: 'Barth decic',
  description:
    'Barth’s second icosahedral record-holder: 345 nodes on a degree-10 surface, still the best known.',
  degree: 10,
  nodes: 345,
  discoverer: 'Wolf Barth',
  year: 1996,
  provenMaximal: false,
  recordNote: 'best known: 345 nodes; upper bound 360 — the gap is open',
  implicit: (x, y, z) => {
    const phi4 = PHI * PHI * PHI * PHI;
    const x2 = x * x;
    const y2 = y * y;
    const z2 = z * z;
    const r2 = x2 + y2 + z2;
    const a = (x2 - phi4 * y2) * (y2 - phi4 * z2) * (z2 - phi4 * x2);
    const b = x2 * x2 + y2 * y2 + z2 * z2 - 2 * x2 * y2 - 2 * x2 * z2 - 2 * y2 * z2;
    const c = r2 - 1;
    const d = r2 - (2 - PHI);
    return 8 * a * b + (3 + 5 * PHI) * c * c * d * d;
  },
  bounds: { min: -2.2, max: 2.2 },
  clipRadius: 2.2,
};

// ─── Degree 12: Sarti dodecic — 600 nodes ─────────────────────────────────────

const SARTI_DODECIC_600: RecordSurface = {
  name: 'Sarti dodecic',
  description:
    'An invariant of the bipolyhedral group of order 7200. Degree 12, 600 nodes — the best known, with 645 the proven ceiling.',
  degree: 12,
  nodes: 600,
  discoverer: 'Alessandra Sarti',
  year: 1999,
  provenMaximal: false,
  recordNote: 'best known: 600 nodes; upper bound 645 — the gap is open',
  implicit: (x, y, z) => {
    // w = 1
    const x2 = x * x;
    const y2 = y * y;
    const z2 = z * z;
    const l1 = x2 * x2 + y2 * y2 + z2 * z2 + 1;
    const l2 = x2 * y2 + z2;
    const l3 = x2 * z2 + y2;
    const l4 = x2 + y2 * z2;
    const l5 = x * y * z;
    const s10 = l1 * (l2 * l3 + l2 * l4 + l3 * l4);
    const s11 = l1 * l1 * (l2 + l3 + l4);
    const s12 = l1 * (l2 * l2 + l3 * l3 + l4 * l4);
    const s51 = l5 * l5 * (l2 + l3 + l4);
    const s234 = l2 * l2 * l2 + l3 * l3 * l3 + l4 * l4 * l4;
    const s23m = l2 * l2 * l3 - l2 * l3 * l3;
    const s23p = l2 * l2 * l3 + l2 * l3 * l3;
    const s34m = l3 * l3 * l4 - l3 * l4 * l4;
    const s34p = l3 * l3 * l4 + l3 * l4 * l4;
    const s42m = l4 * l4 * l2 - l4 * l2 * l2;
    const s42p = l4 * l4 * l2 + l4 * l2 * l2;
    const S12 =
      33 * SQRT5 * (s23m + s34m + s42m) +
      19 * (s23p + s34p + s42p) +
      10 * s234 -
      14 * s10 +
      2 * s11 -
      6 * s12 -
      352 * s51 +
      336 * l5 * l5 * l1 +
      48 * l2 * l3 * l4;
    const r2p1 = x2 + y2 + z2 + 1;
    const Q12 = r2p1 * r2p1 * r2p1 * r2p1 * r2p1 * r2p1;
    return 243 * S12 - 22 * Q12;
  },
  bounds: { min: -2.5, max: 2.5 },
  clipRadius: 2.5,
};

// ─── The ladder ────────────────────────────────────────────────────────────────

export const RECORD_SURFACES: RecordSurface[] = [
  CAYLEY_CUBIC_4,
  KUMMER_QUARTIC_16,
  TOGLIATTI_QUINTIC_31,
  BARTH_SEXTIC_65,
  LABS_SEPTIC_99,
  ENDRASS_OCTIC_168,
  BARTH_DECIC_345,
  SARTI_DODECIC_600,
];

// ─── Record table for the chart ───────────────────────────────────────────────

interface NodeRecord {
  degree: number;
  /** Best known construction (lower bound) */
  best: number;
  /** Best known upper bound (equals `best` when the record is proven maximal) */
  upperBound: number;
  exact: boolean;
  surface: string;
  discoverer: string;
  year: number | null;
  story: string;
}

export const NODE_RECORDS: NodeRecord[] = [
  {
    degree: 1,
    best: 0,
    upperBound: 0,
    exact: true,
    surface: 'Plane',
    discoverer: '—',
    year: null,
    story: 'A plane is smooth everywhere: zero singular points.',
  },
  {
    degree: 2,
    best: 1,
    upperBound: 1,
    exact: true,
    surface: 'Quadric cone',
    discoverer: '—',
    year: null,
    story: 'A quadric can pinch at exactly one point — the apex of a cone.',
  },
  {
    degree: 3,
    best: 4,
    upperBound: 4,
    exact: true,
    surface: 'Cayley cubic',
    discoverer: 'Cayley',
    year: 1869,
    story:
      'Cayley found the 4-nodal cubic; the classification of cubic surfaces shows 4 is the maximum.',
  },
  {
    degree: 4,
    best: 16,
    upperBound: 16,
    exact: true,
    surface: 'Kummer quartic',
    discoverer: 'Kummer',
    year: 1864,
    story:
      'Kummer found the 16-nodal quartic and proved 16 is the maximum — the oldest entry on the ladder.',
  },
  {
    degree: 5,
    best: 31,
    upperBound: 31,
    exact: true,
    surface: 'Togliatti quintic',
    discoverer: 'Togliatti',
    year: 1940,
    story:
      'Togliatti built a quintic with 31 nodes in 1940; Beauville proved maximality forty years later using coding theory.',
  },
  {
    degree: 6,
    best: 65,
    upperBound: 65,
    exact: true,
    surface: 'Barth sextic',
    discoverer: 'Barth',
    year: 1996,
    story:
      'Barth’s icosahedral sextic beat the old record of 64; Jaffe and Ruberman proved 65 is the ceiling in 1997.',
  },
  {
    degree: 7,
    best: 99,
    upperBound: 104,
    exact: false,
    surface: 'Labs septic',
    discoverer: 'Labs',
    year: 2004,
    story:
      'Labs found 99 nodes by searching over finite fields. The upper bound is 104 — nobody knows which side gives ground.',
  },
  {
    degree: 8,
    best: 168,
    upperBound: 174,
    exact: false,
    surface: 'Endraß octic',
    discoverer: 'Endraß',
    year: 1997,
    story:
      'Endraß reached 168 nodes with an 8-fold symmetric construction. The bound says at most 174. Open since 1997.',
  },
  {
    degree: 9,
    best: 226,
    upperBound: 246,
    exact: false,
    surface: 'Labs nonic',
    discoverer: 'Labs',
    year: 2006,
    story: 'Labs again, with 226 nodes on a degree-9 surface. The bound allows up to 246.',
  },
  {
    degree: 10,
    best: 345,
    upperBound: 360,
    exact: false,
    surface: 'Barth decic',
    discoverer: 'Barth',
    year: 1996,
    story: 'Barth’s second icosahedral surface: 345 nodes against an upper bound of 360.',
  },
  {
    degree: 11,
    best: 425,
    upperBound: 480,
    exact: false,
    surface: 'Chmutov surface',
    discoverer: 'Chmutov',
    year: null,
    story:
      'For degree 11 the best construction is generic: Chmutov’s Chebyshev-polynomial surfaces give 425 nodes.',
  },
  {
    degree: 12,
    best: 600,
    upperBound: 645,
    exact: false,
    surface: 'Sarti dodecic',
    discoverer: 'Sarti',
    year: 1999,
    story:
      'Sarti’s dodecic, an invariant of the bipolyhedral group, holds the degree-12 record: 600 nodes against a ceiling of 645.',
  },
  {
    degree: 13,
    best: 732,
    upperBound: 829,
    exact: false,
    surface: 'Chmutov surface',
    discoverer: 'Chmutov',
    year: null,
    story: 'Degree 13 is Chmutov territory again: 732 nodes, with 829 the proven ceiling.',
  },
];

/** Miyaoka's upper bound (1984): mu(d) <= (4/9) d (d-1)^2. */
export function miyaokaBound(d: number): number {
  return (4 / 9) * d * (d - 1) * (d - 1);
}
