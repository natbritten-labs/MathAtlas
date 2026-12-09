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
  const c = asc.slice();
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

const MAX_THUE_Y = 200_000;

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
  const neg = cbrt2SolutionsUpTo(-mm, 1, yBound).map(([x, y]) => [-x || 0, -y] as [number, number]);
  const all = [...pos, ...neg].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return { solutions: all, yBound };
}

/**
 * The solutions of x³ − 2y³ = m with yFrom ≤ y ≤ yTo (y ≥ 0), fast: x is the rounded double cube
 * root of m + 2y³, a double-precision residue rejects almost every y, and the survivors are
 * confirmed exactly in BigInt. Valid while |m + 2y³| < 2⁹⁰ or so (y up to about 10⁸).
 */
export function cbrt2SearchRange(m: number, yFrom: number, yTo: number): [number, number][] {
  const out: [number, number][] = [];
  const M = BigInt(m);
  const sieve = cubeSieve(m);
  for (let y = Math.max(0, yFrom); y <= yTo; y++) {
    // m + 2y³ must be a cube modulo 7, 9 and 13; that rules out about 17 of every 18 values of y.
    if (!sieve[y % SIEVE_MOD]) continue;
    const t = m + 2 * y * y * y;
    const x0 = Math.round(Math.cbrt(t));
    for (let x = x0 - 1; x <= x0 + 1; x++) {
      // The double residue is off by at most about 2⁻⁵²·|t|; real solutions have residue 0.
      if (Math.abs(x * x * x - t) > 1e-12 * Math.abs(t) + 2) continue;
      const X = BigInt(x);
      const Y = BigInt(y);
      if (X * X * X - BigInt(2) * Y * Y * Y === M) out.push([x, y]);
    }
  }
  return out;
}

/** 7·9·13: the cubes modulo each of these are a small fraction of the residues. */
const SIEVE_MOD = 819;
const sieveCache = new Map<number, Uint8Array>();

/** sieve[y mod 819] is 1 when m + 2y³ is a cube modulo 7, 9 and 13, so x³ − 2y³ = m might be solvable. */
function cubeSieve(m: number): Uint8Array {
  let sieve = sieveCache.get(m);
  if (sieve) return sieve;
  const isCube = [7, 9, 13].map((p) => {
    const cubes = new Set<number>();
    for (let x = 0; x < p; x++) cubes.add((x * x * x) % p);
    return { p, cubes };
  });
  sieve = new Uint8Array(SIEVE_MOD);
  for (let r = 0; r < SIEVE_MOD; r++) {
    sieve[r] = isCube.every(({ p, cubes }) => cubes.has((((m + 2 * r * r * r) % p) + p) % p)) ? 1 : 0;
  }
  if (sieveCache.size > 64) sieveCache.clear();
  sieveCache.set(m, sieve);
  return sieve;
}

export const MAX_CERTIFIED_M = 2000;
/** The largest y bound the certified search will run to (Bennett’s bound for |m| = 2000 is about 4.5·10⁷). */
export const MAX_CERTIFIED_Y = 50_000_000;

/** A complete search for x³ − 2y³ = m that can be advanced in chunks. */
export interface CertifiedSearch {
  m: number;
  /** The bound on |y| from the chosen measure, or Infinity when it gives none. */
  yBound: number;
  log10Bound: number;
  /** Whether the bound is small enough to search here. */
  searchable: boolean;
  /** Next y to try (positive y for m, then for −m). */
  next: number;
  phase: 'positive' | 'negative' | 'done';
  solutions: [number, number][];
}

export function startCertifiedSearch(m: number, measure: { c: number; kappa: number }): CertifiedSearch {
  const mm = Math.max(-MAX_CERTIFIED_M, Math.min(MAX_CERTIFIED_M, Math.trunc(Number.isFinite(m) ? m : 1))) || 1;
  const log10Bound = cbrt2YBoundLog10(mm, measure.c, measure.kappa);
  const yBound = Number.isFinite(log10Bound) ? Math.max(1, Math.ceil(10 ** log10Bound)) : Infinity;
  const searchable = yBound <= MAX_CERTIFIED_Y;
  return { m: mm, yBound, log10Bound, searchable, next: 0, phase: searchable ? 'positive' : 'done', solutions: [] };
}

/** Advance by up to `steps` values of y. Returns true while there is more to do. */
export function stepCertifiedSearch(s: CertifiedSearch, steps: number): boolean {
  if (s.phase === 'done') return false;
  const n = Math.max(1, Math.floor(steps));
  const to = Math.min(s.yBound, s.next + n - 1);
  if (s.phase === 'positive') {
    s.solutions.push(...cbrt2SearchRange(s.m, s.next, to));
  } else {
    s.solutions.push(...cbrt2SearchRange(-s.m, Math.max(1, s.next), to).map(([x, y]) => [-x || 0, -y] as [number, number]));
  }
  s.next = to + 1;
  if (s.next > s.yBound) {
    if (s.phase === 'positive') {
      s.phase = 'negative';
      s.next = 1;
    } else s.phase = 'done';
  }
  if (s.phase === 'done') s.solutions.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  return s.phase !== 'done';
}

/** The fraction of the certified search done, from 0 to 1. */
export function certifiedProgress(s: CertifiedSearch): number {
  if (!s.searchable) return 0;
  if (s.phase === 'done') return 1;
  const half = s.yBound + 1;
  return s.phase === 'positive' ? s.next / (2 * half) : 0.5 + s.next / (2 * half);
}

/** The real roots θ of F(t, 1), the slopes of the asymptotes x = θy of the curve F(x, y) = m. */
export function formRoots(coeffs: readonly number[]): number[] {
  return realRoots([...coeffs].reverse());
}

export interface SmallValue {
  x: number;
  y: number;
  /** F(x, y). */
  value: number;
  /** log₁₀ |θ − x/y| for the nearest real root θ of F(t, 1). */
  log10Dist: number;
  log10y: number;
}

export const MAX_SMALL_RANGE = 400;

/**
 * Every (x, y) with 1 ≤ y ≤ N, gcd(x, y) = 1 and 0 < |F(x, y)| ≤ M: the small values of the form,
 * which are the primitive solutions of F(x, y) = m for 0 < |m| ≤ M with y > 0. For each, how close
 * x/y comes to a real root of F(t, 1). x runs from (smallest root)·y − M − 2 to (largest root)·y +
 * M + 2, which contains every small value when F has a real root. N is clamped to
 * [2, MAX_SMALL_RANGE] and M to [1, 1000]; values are exact in doubles at these sizes.
 */
export function smallValues(coeffs: readonly number[], N: number, M: number): SmallValue[] {
  const n = Math.max(2, Math.min(MAX_SMALL_RANGE, Math.floor(Number.isFinite(N) ? N : 2)));
  const mMax = Math.max(1, Math.min(1000, Math.floor(Number.isFinite(M) ? M : 1)));
  const roots = formRoots(coeffs);
  if (!roots.length) return [];
  const d = coeffs.length - 1;
  const lo = Math.min(...roots);
  const hi = Math.max(...roots);
  const out: SmallValue[] = [];
  for (let y = 1; y <= n; y++) {
    const yp = Array.from({ length: d + 1 }, (_, i) => y ** i);
    for (let x = Math.floor(lo * y) - mMax - 2; x <= Math.ceil(hi * y) + mMax + 2; x++) {
      let v = 0;
      let xp = 1;
      for (let i = d; i >= 0; i--) {
        v += coeffs[i] * xp * yp[i];
        xp *= x;
      }
      if (v === 0 || Math.abs(v) > mMax || gcdNum(Math.abs(x), y) !== 1) continue;
      let best = Infinity;
      for (const r of roots) best = Math.min(best, Math.abs(r - x / y));
      out.push({ x, y, value: v, log10Dist: Math.log10(Math.max(best, 1e-300)), log10y: Math.log10(y) });
    }
  }
  return out;
}

function gcdNum(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * The constant C in |θ − x/y| ≤ C·|F(x, y)| / y^d near a root θ: 1 / (|a₀|·∏_{other roots} |θ − θ'|),
 * from F(x, y) = a₀·∏(x − θᵢy). Uses all complex roots, found by Durand–Kerner in doubles.
 */
export function thueConstant(coeffs: readonly number[], theta: number): number {
  const roots = complexRoots(coeffs);
  let prod = Math.abs(coeffs[0]);
  let skipped = false;
  for (const [re, im] of roots) {
    if (!skipped && Math.abs(re - theta) < 1e-6 && Math.abs(im) < 1e-6) {
      skipped = true;
      continue;
    }
    prod *= Math.hypot(theta - re, im);
  }
  return prod > 0 ? 1 / prod : Infinity;
}

/** All complex roots of F(t, 1) = Σ cᵢ t^(d−i), by the Durand–Kerner iteration. */
export function complexRoots(coeffs: readonly number[]): [number, number][] {
  const d = coeffs.length - 1;
  const a = coeffs.map((c) => c / coeffs[0]);
  let z: [number, number][] = Array.from({ length: d }, (_, k) => {
    const r = 0.4 + 0.9 * k;
    return [r * Math.cos(0.7 + k), r * Math.sin(0.7 + k)];
  });
  const evalAt = ([x, y]: [number, number]): [number, number] => {
    let re = 1;
    let im = 0;
    for (let i = 1; i <= d; i++) [re, im] = [re * x - im * y + a[i], re * y + im * x];
    return [re, im];
  };
  for (let it = 0; it < 500; it++) {
    let moved = 0;
    z = z.map((zi, i) => {
      const [nr, ni] = evalAt(zi);
      let dr = 1;
      let di = 0;
      z.forEach((zj, j) => {
        if (j === i) return;
        const ur = zi[0] - zj[0];
        const ui = zi[1] - zj[1];
        [dr, di] = [dr * ur - di * ui, dr * ui + di * ur];
      });
      const den = dr * dr + di * di || 1e-300;
      const qr = (nr * dr + ni * di) / den;
      const qi = (ni * dr - nr * di) / den;
      moved = Math.max(moved, Math.hypot(qr, qi));
      return [zi[0] - qr, zi[1] - qi];
    });
    if (moved < 1e-15) break;
  }
  return z;
}
