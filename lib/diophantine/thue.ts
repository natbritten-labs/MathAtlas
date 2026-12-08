/**
 * Thue equations F(x, y) = m, for a binary form F of degree d ≥ 3 with no repeated factors.
 *
 * Thue (1909) proved there are only finitely many solutions: a solution with large y makes x/y an
 * unusually good approximation to a root of F(t, 1), which his improvement of Liouville forbids. His
 * proof gives no bound on the solutions. Baker (1968) gave one; for x³ − 2y³ = m, the explicit
 * irrationality measures of ∛2 found later turn that into a complete, certified search.
 */
import { iroot } from './real';

export interface BinaryForm {
  id: string;
  label: string;
  /** F(x, y) = Σ cᵢ x^(d−i) yⁱ, so coeffs[0] is the coefficient of x^d. */
  coeffs: readonly number[];
  /** Every solution of F(x, y) = 1, from the literature, when it is known. */
  knownOne?: readonly [number, number][];
  source?: string;
}

export const FORMS: readonly BinaryForm[] = [
  {
    id: 'cbrt2',
    label: 'x³ − 2y³',
    coeffs: [1, 0, 0, -2],
    knownOne: [[1, 0], [-1, -1]],
    source: 'Delone and Nagell (1920s): x³ − dy³ = 1 has at most one solution besides (1, 0)',
  },
  {
    id: 'thomas0',
    label: 'x³ + x²y − 2xy² − y³',
    coeffs: [1, 1, -2, -1],
    knownOne: [[1, 0], [0, -1], [-1, 1], [-1, -1], [-9, 5], [-1, 2], [2, -1], [4, -9], [5, 4]],
    source: 'Thomas (1990) and Mignotte (1993), the simplest cubic with n = 0',
  },
  {
    id: 'thomas1',
    label: 'x³ − 3xy² − y³',
    coeffs: [1, 0, -3, -1],
    knownOne: [[1, 0], [0, -1], [-1, 1], [-3, 2], [1, -3], [2, 1]],
    source: 'Thomas (1990) and Mignotte (1993), the simplest cubic with n = 1',
  },
  {
    id: 'thomas3',
    label: 'x³ − 2x²y − 5xy² − y³',
    coeffs: [1, -2, -5, -1],
    knownOne: [[1, 0], [0, -1], [-1, 1], [-7, -2], [-2, 9], [9, -7]],
    source: 'Thomas (1990) and Mignotte (1993), the simplest cubic with n = 3',
  },
  {
    id: 'tdw',
    label: 'x⁴ − 12x²y² − 8xy³ + 4y⁴',
    coeffs: [1, 0, -12, -8, 4],
    knownOne: [[1, 0], [-1, 0], [-1, 1], [1, -1], [1, 3], [-1, -3], [3, -1], [-3, 1]],
    source: 'Tzanakis and de Weger (1989), Theorem B, by Baker’s method and lattice reduction',
  },
];

export function evalForm(coeffs: readonly number[], x: bigint, y: bigint): bigint {
  const d = coeffs.length - 1;
  let total = BigInt(0);
  for (let i = 0; i <= d; i++) total += BigInt(coeffs[i]) * x ** BigInt(d - i) * y ** BigInt(i);
  return total;
}

function evalPoly(asc: readonly number[], x: number): number {
  let v = 0;
  for (let i = asc.length - 1; i >= 0; i--) v = v * x + asc[i];
  return v;
}

/** Real roots of a polynomial (coefficients, constant first) in doubles, by isolating them between critical points. */
export function realRoots(asc: readonly number[]): number[] {
  let c = asc.slice();
  while (c.length > 1 && c[c.length - 1] === 0) c.pop();
  const d = c.length - 1;
  if (d < 1) return [];
  if (d === 1) return [-c[0] / c[1]];
  const lead = c[d];
  const bound = 1 + Math.max(...c.slice(0, d).map((v) => Math.abs(v / lead)));
  const crit = realRoots(c.slice(1).map((v, i) => v * (i + 1))).filter((r) => Math.abs(r) < bound).sort((a, b) => a - b);
  const pts = [-bound, ...crit, bound];
  const roots: number[] = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    let a = pts[i];
    let b = pts[i + 1];
    let fa = evalPoly(c, a);
    const fb = evalPoly(c, b);
    if (fa === 0) {
      if (!roots.length || Math.abs(roots[roots.length - 1] - a) > 1e-9 * (1 + Math.abs(a))) roots.push(a);
      continue;
    }
    if (fa * fb > 0) continue;
    for (let it = 0; it < 200 && b - a > 1e-12 * (1 + Math.abs(a)); it++) {
      const m = (a + b) / 2;
      const fm = evalPoly(c, m);
      if (fm === 0) {
        a = b = m;
        break;
      }
      if (fa * fm < 0) b = m;
      else {
        a = m;
        fa = fm;
      }
    }
    roots.push((a + b) / 2);
  }
  if (evalPoly(c, bound) === 0) roots.push(bound);
  return roots;
}

/** The x with F(x, y) = m for one y, found from the real roots and confirmed exactly in BigInt. */
export function solutionsForY(coeffs: readonly number[], m: number, y: number): number[] {
  const d = coeffs.length - 1;
  const asc: number[] = [];
  for (let j = 0; j <= d; j++) asc.push(coeffs[d - j] * y ** (d - j));
  asc[0] -= m;
  const xs = new Set<number>();
  const Y = BigInt(y);
  const M = BigInt(m);
  for (const r of realRoots(asc)) {
    const base = Math.round(r);
    for (let dx = -2; dx <= 2; dx++) {
      const x = base + dx;
      if (Number.isSafeInteger(x) && evalForm(coeffs, BigInt(x), Y) === M) xs.add(x);
    }
  }
  return [...xs].sort((a, b) => a - b);
}

export const MAX_THUE_Y = 200_000;

/** Every solution of F(x, y) = m with |y| ≤ Y (Y clamped to MAX_THUE_Y). */
export function searchThue(coeffs: readonly number[], m: number, Y: number): [number, number][] {
  const n = Math.max(0, Math.min(MAX_THUE_Y, Math.floor(Number.isFinite(Y) ? Y : 0)));
  const out: [number, number][] = [];
  for (let y = -n; y <= n; y++) for (const x of solutionsForY(coeffs, m, y)) out.push([x, y]);
  return out;
}

/** Points on the real curve F(x, y) = m for y in [−Y, Y], one polyline per branch of roots. */
export function curvePoints(coeffs: readonly number[], m: number, Y: number, steps = 400): [number, number][] {
  const pts: [number, number][] = [];
  const d = coeffs.length - 1;
  for (let i = 0; i <= steps; i++) {
    const y = -Y + (2 * Y * i) / steps;
    const asc: number[] = [];
    for (let j = 0; j <= d; j++) asc.push(coeffs[d - j] * y ** (d - j));
    asc[0] -= m;
    for (const x of realRoots(asc)) pts.push([x, y]);
  }
  return pts;
}

/**
 * Explicit irrationality measures of ∛2: |∛2 − p/q| > c·q^(−κ) for every p and every q ≥ 1.
 * Sources: Baker (1964); Easton (1986); Bennett, J. Austral. Math. Soc. 62 (1997); Voutier,
 * J. Théor. Nombres Bordeaux 19 (2007), the best known. Liouville’s (κ = 3, c = 1/(3·∛4 + small))
 * is listed for contrast: it is effective but too weak to bound the solutions of x³ − 2y³ = m.
 */
export const CBRT2_MEASURES: readonly { who: string; year: number; c: number; kappa: number }[] = [
  { who: 'Liouville', year: 1844, c: 0.2, kappa: 3 },
  { who: 'Baker', year: 1964, c: 1e-6, kappa: 2.955 },
  { who: 'Easton', year: 1986, c: 2.2e-8, kappa: 2.795 },
  { who: 'Bennett', year: 1997, c: 0.25, kappa: 2.5 },
  { who: 'Voutier', year: 2007, c: 0.25, kappa: 2.4325 },
];

/**
 * The bound on y that a measure |∛2 − x/y| > c·y^(−κ) gives for solutions of x³ − 2y³ = m with
 * y ≥ 1. Since x³ − 2y³ = (x − ∛2·y)(x² + ∛2·xy + ∛4·y²) and the quadratic factor is at least
 * (3/4)·∛4·y², |∛2 − x/y| ≤ 4|m|/(3·∛4·y³). Together: y^(3−κ) < 4|m|/(3·∛4·c).
 * Returns log₁₀ of the bound, or Infinity when κ ≥ 3 (no bound at all).
 */
export function cbrt2YBoundLog10(m: number, c: number, kappa: number): number {
  if (kappa >= 3) return Infinity;
  const am = Math.max(1, Math.abs(m));
  return Math.log10((4 * am) / (3 * Math.cbrt(4) * c)) / (3 - kappa);
}

/** Every solution of x³ − 2y³ = m with 0 ≤ y ≤ yMax, exactly: x = ⌊∛(m + 2y³)⌋ or one more. */
export function cbrt2SolutionsUpTo(m: number, yFrom: number, yTo: number): [number, number][] {
  const out: [number, number][] = [];
  const M = BigInt(m);
  for (let y = Math.max(0, yFrom); y <= yTo; y++) {
    const Y = BigInt(y);
    const t = M + BigInt(2) * Y * Y * Y;
    const neg = t < BigInt(0);
    const r = iroot(neg ? -t : t, 3);
    for (const cand of neg ? [-r, -r - BigInt(1)] : [r, r + BigInt(1)]) {
      if (cand * cand * cand === t) out.push([Number(cand), y]);
    }
  }
  return out;
}

/**
 * The complete solution set of x³ − 2y³ = m, certified by Voutier’s measure: solutions with y > 0
 * have y below the bound, those with y < 0 are negatives of solutions for −m, and y = 0 needs
 * x³ = m. Returns the solutions and the bound searched. |m| is capped at 2000 (bound ≈ 10^6.7).
 */
export function solveCbrt2Certified(m: number): { solutions: [number, number][]; yBound: number } {
  const mm = Math.max(-2000, Math.min(2000, Math.trunc(Number.isFinite(m) ? m : 1))) || 1;
  const { c, kappa } = CBRT2_MEASURES[CBRT2_MEASURES.length - 1];
  const yBound = Math.ceil(10 ** cbrt2YBoundLog10(mm, c, kappa));
  const pos = cbrt2SolutionsUpTo(mm, 0, yBound);
  const neg = cbrt2SolutionsUpTo(-mm, 1, yBound).map(([x, y]) => [-x, -y] as [number, number]);
  const all = [...pos, ...neg].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return { solutions: all, yBound };
}
