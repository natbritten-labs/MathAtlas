/**
 * Galois representations attached to elliptic curves and to Ramanujan's Δ,
 * as far as they can be computed directly.
 *
 *  - Division polynomials ψ₂² and ψ₃, whose roots are the x-coordinates of
 *    the points of order 2 and 3, and their complex roots.
 *  - The period lattice of a curve (by the arithmetic–geometric mean) and
 *    the Weierstrass ℘-function, which together turn the n × n grid of
 *    n-torsion points on the torus C/Λ into actual x-coordinates.
 *  - The matrix of Frobenius modulo ℓ, known through its trace a_p and
 *    determinant p; how many matrices of GL₂(F_ℓ) share a given trace and
 *    determinant; and tallies of (trace, determinant) over primes.
 *  - Independent checks through the division polynomials for ℓ = 2 and 3.
 *  - The classical congruences for τ(n), and τ(n) modulo m for large n.
 */

import { mod, powmod } from './arith';
import { CUBIC, cubicFormSeries } from './cubic-law';
import { type Curve, discriminant, invariants, traceOfFrobenius } from './elliptic';
import { countRootsMod, factorPattern } from './polymod';

// ---------------------------------------------------------------------------
// Complex numbers
// ---------------------------------------------------------------------------

export interface Complex {
  re: number;
  im: number;
}

const c = (re: number, im = 0): Complex => ({ re, im });
const cadd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
const csub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
const cmul = (a: Complex, b: Complex): Complex => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
const cscale = (a: Complex, k: number): Complex => ({ re: a.re * k, im: a.im * k });
const cabs = (a: Complex): number => Math.hypot(a.re, a.im);
function cdiv(a: Complex, b: Complex): Complex {
  const den = b.re * b.re + b.im * b.im;
  return { re: (a.re * b.re + a.im * b.im) / den, im: (a.im * b.re - a.re * b.im) / den };
}
function csqrt(a: Complex): Complex {
  const r = cabs(a);
  if (r === 0) return c(0);
  const re = Math.sqrt((r + Math.abs(a.re)) / 2);
  const im = a.im / (2 * re);
  return a.re >= 0 ? { re, im } : { re: Math.abs(im), im: a.im >= 0 ? re : -re };
}
function cexp(a: Complex): Complex {
  const m = Math.exp(a.re);
  return { re: m * Math.cos(a.im), im: m * Math.sin(a.im) };
}

// ---------------------------------------------------------------------------
// Division polynomials
// ---------------------------------------------------------------------------

/**
 * ψ₂² = 4x³ + b₂x² + 2b₄x + b₆, constant term first. Its three roots are the
 * x-coordinates of the three points of order 2.
 */
export function twoDivisionPolynomial(E: Curve): number[] {
  const { b2, b4, b6 } = invariants(E);
  return [b6, 2 * b4, b2, 4];
}

/**
 * ψ₃ = 3x⁴ + b₂x³ + 3b₄x² + 3b₆x + b₈, constant term first. Its four roots
 * are the x-coordinates of the eight points of order 3, which come in ± pairs.
 */
export function threeDivisionPolynomial(E: Curve): number[] {
  const { b2, b4, b6, b8 } = invariants(E);
  return [b8, 3 * b6, 3 * b4, b2, 3];
}

/** Value of a real polynomial (constant term first) at a complex point. */
export function evalPolyComplex(coeffs: readonly number[], z: Complex): Complex {
  let acc = c(0);
  for (let i = coeffs.length - 1; i >= 0; i--) acc = cadd(cmul(acc, z), c(coeffs[i]));
  return acc;
}

/**
 * All complex roots of a real polynomial with distinct roots, by the
 * Durand–Kerner iteration. Sorted by real part, then imaginary part; a root
 * within rounding of the real axis is returned exactly real.
 */
export function complexRoots(coeffs: readonly number[]): Complex[] {
  const n = coeffs.length - 1;
  if (n < 1) return [];
  const lead = coeffs[n];
  const monic = coeffs.map((a) => a / lead);
  const bound = 1 + Math.max(...monic.slice(0, n).map(Math.abs));
  let roots: Complex[] = [];
  let seed = c(1);
  for (let i = 0; i < n; i++) {
    roots.push(cscale(seed, bound / 2));
    seed = cmul(seed, c(0.4, 0.9));
  }
  for (let iter = 0; iter < 500; iter++) {
    let moved = 0;
    const next = roots.map((r, i) => {
      let den = c(1);
      for (let j = 0; j < n; j++) if (j !== i) den = cmul(den, csub(r, roots[j]));
      const step = cdiv(evalPolyComplex(monic, r), den);
      moved = Math.max(moved, cabs(step));
      return csub(r, step);
    });
    roots = next;
    if (moved < 1e-15 * bound) break;
  }
  return roots
    .map((r) => (Math.abs(r.im) < 1e-9 * bound ? c(r.re, 0) : r))
    .sort((a, b) => a.re - b.re || a.im - b.im);
}

// ---------------------------------------------------------------------------
// The period lattice and the Weierstrass ℘-function
// ---------------------------------------------------------------------------

/** The arithmetic–geometric mean of two complex numbers, taking the nearer square root each time. */
function agm(a: Complex, b: Complex): Complex {
  for (let i = 0; i < 60; i++) {
    const mean = cscale(cadd(a, b), 0.5);
    let root = csqrt(cmul(a, b));
    if (cabs(csub(mean, root)) > cabs(cadd(mean, root))) root = cscale(root, -1);
    if (cabs(csub(mean, root)) < 1e-16 * cabs(mean)) return mean;
    a = mean;
    b = root;
  }
  return a;
}

export interface PeriodBasis {
  /** The smallest positive real period. */
  omega1: Complex;
  /** A second period in the upper half-plane, with real part 0 or ω₁/2. */
  omega2: Complex;
  /**
   * 'rectangular' when ω₂ is purely imaginary (the real points of the curve
   * form two loops), 'rhombic' when Re ω₂ = ω₁/2 (one loop).
   */
  shape: 'rectangular' | 'rhombic';
}

/**
 * A basis of the period lattice Λ of E, for the differential dx/(2y + a₁x + a₃),
 * so that x = ℘(z) − b₂/12 maps C/Λ onto the curve.
 *
 * Two periods come from arithmetic–geometric means of square roots of the
 * differences of the roots of ψ₂² (Cremona and Thongjunthug's form of Gauss's
 * method); they are then recombined so that ω₁ is real. The tests confirm the
 * result by recovering c₄ and c₆ from it.
 */
export function periodBasis(E: Curve): PeriodBasis {
  const [e1, e2, e3] = complexRoots(twoDivisionPolynomial(E));
  const a0 = csqrt(csub(e1, e3));
  let b0 = csqrt(csub(e1, e2));
  if (cabs(csub(a0, b0)) > cabs(cadd(a0, b0))) b0 = cscale(b0, -1);
  let c0 = csqrt(csub(e2, e3));
  if (cabs(csub(a0, c0)) > cabs(cadd(a0, c0))) c0 = cscale(c0, -1);
  const w1 = cdiv(c(Math.PI), agm(a0, b0));
  const w3 = cdiv(c(0, Math.PI), agm(a0, c0));

  // Recombine: search small whole-number combinations for the real period
  // and for the period nearest the real axis above it.
  const combos: Complex[] = [];
  for (let m = -6; m <= 6; m++) {
    for (let n = -6; n <= 6; n++) {
      if (m !== 0 || n !== 0) combos.push(cadd(cscale(w1, m), cscale(w3, n)));
    }
  }
  const scale = Math.max(cabs(w1), cabs(w3));
  const tol = 1e-9 * scale;
  let real = Infinity;
  for (const w of combos) if (Math.abs(w.im) < tol && w.re > tol && w.re < real) real = w.re;
  let height = Infinity;
  for (const w of combos) if (w.im > tol && w.im < height - tol) height = w.im;
  let best: Complex | null = null;
  for (const w of combos) {
    if (Math.abs(w.im - height) > tol) continue;
    const re = w.re - real * Math.floor(w.re / real + 1e-9);
    if (best === null || re < best.re) best = c(re < tol ? 0 : re, height);
  }
  if (!Number.isFinite(real) || best === null) throw new Error('Could not find a real period');
  const rhombic = Math.abs(best.re - real / 2) < 1e-6 * real;
  return {
    omega1: c(real, 0),
    omega2: rhombic ? c(real / 2, height) : c(0, height),
    shape: rhombic ? 'rhombic' : 'rectangular',
  };
}

/**
 * The Weierstrass function ℘(z) of the lattice Zω₁ + Zω₂ (Im ω₂/ω₁ > 0), from
 * its q-expansion. Returns null at lattice points, where ℘ has its poles.
 */
export function weierstrassP(z: Complex, omega1: Complex, omega2: Complex): Complex | null {
  const tau = cdiv(omega2, omega1);
  // Move z into the strip 0 ≤ (coordinate along ω₂) < 1, where the series converges fastest.
  let w = cdiv(z, omega1);
  const shift = Math.floor(w.im / tau.im);
  w = csub(w, cscale(tau, shift));
  w = c(w.re - Math.floor(w.re), w.im);
  const u = cexp(cmul(c(0, 2 * Math.PI), w));
  const one = c(1);
  const d0 = csub(one, u);
  if (cabs(d0) < 1e-12) return null;
  const q = cexp(cmul(c(0, 2 * Math.PI), tau));
  const uInv = cdiv(one, u);
  let sum = cadd(c(1 / 12), cdiv(u, cmul(d0, d0)));
  const terms = Math.min(600, Math.ceil(40 / (2 * Math.PI * tau.im)) + 2);
  let qn = one;
  for (let n = 1; n <= terms; n++) {
    qn = cmul(qn, q);
    const a = cmul(qn, u);
    const b = cmul(qn, uInv);
    const da = csub(one, a);
    const db = csub(one, b);
    if (cabs(db) < 1e-12) return null;
    const dq = csub(one, qn);
    sum = cadd(sum, cdiv(a, cmul(da, da)));
    sum = cadd(sum, cdiv(b, cmul(db, db)));
    sum = csub(sum, cscale(cdiv(qn, cmul(dq, dq)), 2));
  }
  const factor = cdiv(c(0, 2 * Math.PI), omega1);
  return cmul(cmul(factor, factor), sum);
}

/** A point of the n-torsion grid: (i·ω₁ + j·ω₂)/n, with i and j taken modulo n. */
export type GridPoint = readonly [i: number, j: number];

export function gridToComplex(basis: PeriodBasis, n: number, [i, j]: GridPoint): Complex {
  return cscale(cadd(cscale(basis.omega1, i), cscale(basis.omega2, j)), 1 / n);
}

/**
 * The x-coordinate on E of the torsion point (i·ω₁ + j·ω₂)/n, namely
 * ℘(z) − b₂/12; null for the origin (the point at infinity).
 */
export function torsionX(E: Curve, basis: PeriodBasis, n: number, point: GridPoint): Complex | null {
  const i = mod(point[0], n);
  const j = mod(point[1], n);
  if (i === 0 && j === 0) return null;
  const p = weierstrassP(gridToComplex(basis, n, [i, j]), basis.omega1, basis.omega2);
  if (p === null) return null;
  const x = c(p.re - invariants(E).b2 / 12, p.im);
  return Math.abs(x.im) < 1e-9 * (1 + Math.abs(x.re)) ? c(x.re, 0) : x;
}

/** x(2P) from x(P), by the duplication formula. */
export function doubleX(E: Curve, x: Complex): Complex {
  const { b4, b6, b8 } = invariants(E);
  const num = evalPolyComplex([-b8, -2 * b6, -b4, 0, 1], x);
  return cdiv(num, evalPolyComplex(twoDivisionPolynomial(E), x));
}

export type Matrix2 = readonly [readonly [number, number], readonly [number, number]];

/**
 * Complex conjugation acting on the n-torsion grid, as a matrix over Z/n in
 * the basis (ω₁/n, ω₂/n). It fixes ω₁; it sends ω₂ to −ω₂ on a rectangular
 * lattice and to ω₁ − ω₂ on a rhombic one.
 */
export function conjugationMatrix(shape: PeriodBasis['shape'], n: number): Matrix2 {
  return [
    [1, shape === 'rhombic' ? 1 % n : 0],
    [0, mod(-1, n)],
  ];
}

export function applyMatrix(m: Matrix2, [i, j]: GridPoint, n: number): [number, number] {
  return [mod(m[0][0] * i + m[0][1] * j, n), mod(m[1][0] * i + m[1][1] * j, n)];
}

export function addGridPoints(a: GridPoint, b: GridPoint, n: number): [number, number] {
  return [mod(a[0] + b[0], n), mod(a[1] + b[1], n)];
}

/** The order of a grid point in (Z/n)². */
export function gridPointOrder([i, j]: GridPoint, n: number): number {
  const g = (a: number, b: number): number => (b === 0 ? a : g(b, a % b));
  return n / g(g(mod(i, n), mod(j, n)), n);
}

/** Index of the entry of `roots` nearest to z, with its distance. */
export function nearestRoot(z: Complex, roots: readonly Complex[]): { index: number; distance: number } {
  let index = -1;
  let distance = Infinity;
  roots.forEach((r, k) => {
    const d = cabs(csub(z, r));
    if (d < distance) {
      distance = d;
      index = k;
    }
  });
  return { index, distance };
}

// ---------------------------------------------------------------------------
// Matrices of GL₂(F_ℓ) by trace and determinant
// ---------------------------------------------------------------------------

/** |GL₂(F_ℓ)| = (ℓ² − 1)(ℓ² − ℓ). */
export function glOrder(ell: number): number {
  return (ell * ell - 1) * (ell * ell - ell);
}

/** The roots in F_ℓ of x² − t·x + d. */
function charPolyRoots(ell: number, t: number, d: number): number[] {
  const out: number[] = [];
  for (let x = 0; x < ell; x++) if (mod(x * x - t * x + d, ell) === 0) out.push(x);
  return out;
}

export type CharPolyKind = 'split' | 'double' | 'irreducible';

/** How x² − t·x + d factors over F_ℓ: two roots, one double root, or none. */
export function charPolyKind(ell: number, t: number, d: number): CharPolyKind {
  const roots = charPolyRoots(ell, t, d).length;
  return roots === 2 ? 'split' : roots === 1 ? 'double' : 'irreducible';
}

/**
 * The number of matrices in GL₂(F_ℓ) with trace t and determinant d ≠ 0:
 * ℓ² + ℓ, ℓ² or ℓ² − ℓ as the characteristic polynomial has two roots, a
 * double root, or none (for odd ℓ: as t² − 4d is a non-zero square, zero, or
 * a non-square).
 */
export function matrixCount(ell: number, t: number, d: number): number {
  if (mod(d, ell) === 0) return 0;
  const kind = charPolyKind(ell, t, d);
  return kind === 'split' ? ell * ell + ell : kind === 'double' ? ell * ell : ell * ell - ell;
}

/** The share of GL₂(F_ℓ) with trace t and determinant d. */
export function predictedProportion(ell: number, t: number, d: number): number {
  return matrixCount(ell, t, d) / glOrder(ell);
}

/** Counts of invertible matrices by (trace, determinant), by listing all ℓ⁴ matrices. Index t·ℓ + d. */
export function matrixCountsBruteForce(ell: number): Int32Array {
  const out = new Int32Array(ell * ell);
  for (let a = 0; a < ell; a++) {
    for (let b = 0; b < ell; b++) {
      for (let cc = 0; cc < ell; cc++) {
        for (let d = 0; d < ell; d++) {
          const det = mod(a * d - b * cc, ell);
          if (det !== 0) out[((a + d) % ell) * ell + det]++;
        }
      }
    }
  }
  return out;
}

/**
 * One matrix with trace t and determinant d: the companion matrix of
 * x² − t·x + d, or (when asked, and the polynomial has a double root r) the
 * scalar matrix r. Frobenius is only known up to conjugacy, so any picture of
 * it has to choose a representative like this.
 */
export function representativeMatrix(ell: number, t: number, d: number, scalar = false): Matrix2 {
  const roots = charPolyRoots(ell, t, d);
  if (scalar && roots.length === 1) {
    return [
      [roots[0], 0],
      [0, roots[0]],
    ];
  }
  return [
    [0, mod(-d, ell)],
    [1, mod(t, ell)],
  ];
}

/** True when m sends the line through v to itself (v ≠ 0). */
export function onStableLine(m: Matrix2, v: GridPoint, ell: number): boolean {
  const [x, y] = applyMatrix(m, v, ell);
  return mod(v[0] * y - v[1] * x, ell) === 0;
}

/** The number of lines through the origin of F_ℓ² that m preserves. */
export function stableLineCount(m: Matrix2, ell: number): number {
  let vectors = 0;
  for (let i = 0; i < ell; i++) {
    for (let j = 0; j < ell; j++) {
      if ((i !== 0 || j !== 0) && onStableLine(m, [i, j], ell)) vectors++;
    }
  }
  return vectors / (ell - 1);
}

// ---------------------------------------------------------------------------
// Tallies of (trace, determinant) over primes
// ---------------------------------------------------------------------------

export interface Tally {
  ell: number;
  /** counts[t·ℓ + d] for trace t and determinant d. */
  counts: Int32Array;
  total: number;
}

function createTally(ell: number): Tally {
  return { ell, counts: new Int32Array(ell * ell), total: 0 };
}

function addToTally(tally: Tally, trace: number, det: number): void {
  const { ell } = tally;
  const d = mod(det, ell);
  if (d === 0) return;
  tally.counts[mod(trace, ell) * ell + d]++;
  tally.total++;
}

/** True when Frobenius at p has a well-defined class modulo ℓ: p does not divide ℓ or the discriminant. */
export function isUnramified(E: Curve, p: number, ell: number): boolean {
  return p !== ell && mod(discriminant(E), p) !== 0;
}

/**
 * Tally (a_p mod ℓ, p mod ℓ) over the given primes, skipping ℓ and the bad
 * primes. `traces[i]` may supply a_p for primes[i] if already known.
 */
export function tallyCurve(E: Curve, ell: number, primes: readonly number[], traces?: ArrayLike<number>): Tally {
  const tally = createTally(ell);
  primes.forEach((p, i) => {
    if (!isUnramified(E, p, ell)) return;
    addToTally(tally, traces ? traces[i] : traceOfFrobenius(E, p), p);
  });
  return tally;
}

export interface TallySummary {
  /** Largest |observed share − predicted share| over all cells. */
  maxGap: number;
  /** Half the sum of |observed − predicted|: 0 for a perfect match, near 1 for disjoint. */
  totalVariation: number;
  /** Cells with at least one prime, out of ℓ(ℓ − 1). */
  cellsHit: number;
  cells: number;
}

/** Compare a tally with the shares predicted if every matrix of GL₂(F_ℓ) is equally likely. */
export function summariseTally(tally: Tally): TallySummary {
  const { ell, counts, total } = tally;
  let maxGap = 0;
  let variation = 0;
  let cellsHit = 0;
  for (let t = 0; t < ell; t++) {
    for (let d = 1; d < ell; d++) {
      const n = counts[t * ell + d];
      if (n > 0) cellsHit++;
      const gap = Math.abs((total ? n / total : 0) - predictedProportion(ell, t, d));
      maxGap = Math.max(maxGap, gap);
      variation += gap;
    }
  }
  return { maxGap, totalVariation: variation / 2, cellsHit, cells: ell * (ell - 1) };
}

// ---------------------------------------------------------------------------
// Frobenius at one prime
// ---------------------------------------------------------------------------

export interface FrobeniusClass {
  p: number;
  ell: number;
  ap: number;
  /** a_p mod ℓ and p mod ℓ. */
  trace: number;
  det: number;
  kind: CharPolyKind;
  /** Roots of x² − a_p·x + p in F_ℓ. */
  eigenvalues: number[];
  /** How many matrices of GL₂(F_ℓ) have this trace and determinant. */
  matrices: number;
}

/** What is known about the matrix of Frobenius at p acting on E[ℓ] (p must not divide ℓ or Δ). */
export function frobeniusClass(E: Curve, p: number, ell: number, ap = traceOfFrobenius(E, p)): FrobeniusClass {
  const trace = mod(ap, ell);
  const det = mod(p, ell);
  return {
    p,
    ell,
    ap,
    trace,
    det,
    kind: charPolyKind(ell, trace, det),
    eigenvalues: charPolyRoots(ell, trace, det),
    matrices: matrixCount(ell, trace, det),
  };
}

type S3Cycle = 'identity' | 'transposition' | 'three-cycle';

export interface TwoTorsionCheck {
  /** Degrees of the irreducible factors of ψ₂² modulo p. */
  degrees: number[];
  cycle: S3Cycle;
  /** The trace in F₂ of a matrix of GL₂(F₂) ≅ S₃ with that cycle type. */
  traceFromCycle: 0 | 1;
  /** a_p mod 2, from the point count. */
  traceFromCount: number;
  agree: boolean;
}

/**
 * ℓ = 2. Frobenius permutes the three points of order 2, and its cycle type is
 * the factorisation pattern of ψ₂² modulo p. Only a 3-cycle has odd trace, so
 * a_p is odd exactly when the cubic is irreducible. Needs p odd and good.
 */
export function twoTorsionCheck(E: Curve, p: number, ap = traceOfFrobenius(E, p)): TwoTorsionCheck {
  const { degrees } = factorPattern(twoDivisionPolynomial(E), p);
  const cycle: S3Cycle = degrees[0] === 3 ? 'three-cycle' : degrees[0] === 2 ? 'transposition' : 'identity';
  const traceFromCycle = cycle === 'three-cycle' ? 1 : 0;
  const traceFromCount = mod(ap, 2);
  return { degrees, cycle, traceFromCycle, traceFromCount, agree: traceFromCycle === traceFromCount };
}

/**
 * The possible numbers of lines through the origin of F₃² preserved by a
 * matrix with the given characteristic polynomial: 2, 0, or (double root) 1 or 4.
 */
export function eigenlineCounts(kind: CharPolyKind): number[] {
  return kind === 'split' ? [2] : kind === 'irreducible' ? [0] : [1, 4];
}

export interface ThreeTorsionCheck {
  /** Number of roots of ψ₃ in F_p. */
  roots: number;
  kind: CharPolyKind;
  /** The root counts the characteristic polynomial allows. */
  allowed: number[];
  agree: boolean;
}

/**
 * ℓ = 3. The four roots of ψ₃ are the four lines through the origin of
 * E[3] ≅ F₃², so the number of roots of ψ₃ in F_p is the number of lines that
 * Frobenius preserves. Needs p ≠ 3 and good.
 */
export function threeTorsionCheck(E: Curve, p: number, ap = traceOfFrobenius(E, p)): ThreeTorsionCheck {
  const roots = countRootsMod(threeDivisionPolynomial(E), p);
  const kind = charPolyKind(3, mod(ap, 3), mod(p, 3));
  const allowed = eigenlineCounts(kind);
  return { roots, kind, allowed, agree: allowed.includes(roots) };
}

// ---------------------------------------------------------------------------
// Ramanujan's τ modulo m, and its congruences
// ---------------------------------------------------------------------------

export interface TauModJob {
  /** Work for about budgetMs; returns true when finished. */
  step(budgetMs: number): boolean;
  progress(): number;
  /** τ(0 … maxN) modulo m, in 0 … m − 1; valid once step has returned true. */
  result(): Int32Array;
}

/**
 * τ(n) mod m for n ≤ maxN, by multiplying out q ∏ (1 − qⁿ)²⁴ with every
 * coefficient reduced modulo m. Uses Jacobi's ∏ (1 − qⁿ)³ = Σ (−1)^k (2k + 1)
 * q^(k(k+1)/2), a series with very few terms, eight times over. Resumable, so
 * a page can run it in slices. Needs m < 2¹⁶.
 */
export function createTauModJob(maxN: number, m: number): TauModJob {
  const len = Math.max(1, maxN);
  const exps: number[] = [];
  const coeffs: number[] = [];
  for (let k = 0; (k * (k + 1)) / 2 < len; k++) {
    exps.push((k * (k + 1)) / 2);
    coeffs.push(mod((k % 2 === 0 ? 1 : -1) * (2 * k + 1), m));
  }
  let current = new Int32Array(len);
  exps.forEach((e, i) => (current[e] = coeffs[i]));
  let next = new Int32Array(len);
  const passes = 7;
  let pass = 0;
  let row = 0;
  let done = maxN < 1;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  return {
    step(budgetMs: number) {
      if (done) return true;
      const start = now();
      for (;;) {
        const stop = Math.min(len, row + 256);
        for (; row < stop; row++) {
          let acc = 0;
          for (let i = 0; i < exps.length && exps[i] <= row; i++) acc += coeffs[i] * current[row - exps[i]];
          next[row] = acc % m;
        }
        if (row >= len) {
          [current, next] = [next, current];
          row = 0;
          pass++;
          if (pass >= passes) {
            done = true;
            return true;
          }
        }
        if (now() - start >= budgetMs) return false;
      }
    },
    progress() {
      return done ? 1 : (pass + row / len) / passes;
    },
    result() {
      const out = new Int32Array(maxN + 1);
      for (let n = 1; n <= maxN; n++) out[n] = current[n - 1];
      return out;
    },
  };
}

/** τ(0 … maxN) mod m in one go. */
export function tauMod(maxN: number, m: number): Int32Array {
  const job = createTauModJob(maxN, m);
  while (!job.step(1000)) {
    /* keep going */
  }
  return job.result();
}

/** σ_k(n) mod m for n = 0 … maxN (entry 0 is 0). */
export function sigmaMod(k: number, maxN: number, m: number): Int32Array {
  const out = new Int32Array(maxN + 1);
  for (let d = 1; d <= maxN; d++) {
    const dk = powmod(d % m, k, m);
    for (let n = d; n <= maxN; n += d) out[n] = (out[n] + dk) % m;
  }
  return out;
}

export interface TauCongruence {
  /** The prime ℓ at which the representation of Δ is exceptional. */
  ell: number;
  /** The modulus at which the formula is displayed and tested (a power of ℓ). */
  modulus: number;
  modulusLabel: string;
  /** The formula as displayed, for all n. */
  formula: string;
  /** The same formula at a prime p. */
  atPrime: string;
  /** τ(n) ≡ n^power · σ_k(n); absent for ℓ = 23. */
  power?: number;
  k?: number;
  /** True when the congruence is only claimed for odd n. */
  oddOnly?: boolean;
  /** What the image of the representation modulo ℓ looks like. */
  image: 'reducible' | 'dihedral';
}

/**
 * The six primes where the representation of Δ modulo ℓ has small image
 * (Serre and Swinnerton-Dyer), each with its congruence. The moduli are the
 * ones the tests confirm for every n ≤ 2000.
 */
export const TAU_CONGRUENCES: readonly TauCongruence[] = [
  {
    ell: 2,
    modulus: 256,
    modulusLabel: '2⁸',
    formula: 'τ(n) ≡ σ₁₁(n) for odd n',
    atPrime: 'τ(p) ≡ 1 + p¹¹',
    power: 0,
    k: 11,
    oddOnly: true,
    image: 'reducible',
  },
  {
    ell: 3,
    modulus: 27,
    modulusLabel: '3³',
    formula: 'τ(n) ≡ n² σ₇(n)',
    atPrime: 'τ(p) ≡ p² + p⁹',
    power: 2,
    k: 7,
    image: 'reducible',
  },
  {
    ell: 5,
    modulus: 25,
    modulusLabel: '5²',
    formula: 'τ(n) ≡ n σ₉(n)',
    atPrime: 'τ(p) ≡ p + p¹⁰',
    power: 1,
    k: 9,
    image: 'reducible',
  },
  {
    ell: 7,
    modulus: 7,
    modulusLabel: '7',
    formula: 'τ(n) ≡ n σ₃(n)',
    atPrime: 'τ(p) ≡ p + p⁴',
    power: 1,
    k: 3,
    image: 'reducible',
  },
  {
    ell: 23,
    modulus: 23,
    modulusLabel: '23',
    formula: 'τ(n) ≡ a(n), the coefficient of qⁿ in q ∏ (1 − qⁿ)(1 − q²³ⁿ)',
    atPrime: 'τ(p) ≡ (number of roots of x³ − x − 1 mod p) − 1',
    image: 'dihedral',
  },
  {
    ell: 691,
    modulus: 691,
    modulusLabel: '691',
    formula: 'τ(n) ≡ σ₁₁(n)',
    atPrime: 'τ(p) ≡ 1 + p¹¹',
    power: 0,
    k: 11,
    image: 'reducible',
  },
];

export function getTauCongruence(ell: number): TauCongruence | undefined {
  return TAU_CONGRUENCES.find((x) => x.ell === ell);
}

/**
 * The right-hand side of a congruence for n = 0 … maxN, reduced modulo
 * `modulus` (default: the modulus of the congruence).
 */
export function congruenceFormula(cg: TauCongruence, maxN: number, modulus = cg.modulus): Int32Array {
  const out = new Int32Array(maxN + 1);
  if (cg.k === undefined || cg.power === undefined) {
    const a = cubicFormSeries(maxN);
    for (let n = 1; n <= maxN; n++) out[n] = mod(a[n], modulus);
    return out;
  }
  const sigma = sigmaMod(cg.k, maxN, modulus);
  for (let n = 1; n <= maxN; n++) out[n] = (powmod(n % modulus, cg.power, modulus) * sigma[n]) % modulus;
  return out;
}

/** True when the congruence makes a claim about n (every n, or every odd n for ℓ = 2). */
export function congruenceApplies(cg: TauCongruence, n: number): boolean {
  return n >= 1 && !(cg.oddOnly && n % 2 === 0);
}

/** Number of roots of x³ − x − 1 in F_p. */
export function cubicRootCount(p: number): number {
  return countRootsMod(CUBIC, p);
}

/** A residue in 0 … m − 1 moved to the range −m/2 … m/2. */
export function centred(r: number, m: number): number {
  return r > m / 2 ? r - m : r;
}

/**
 * Tally (τ(p) mod ℓ, p¹¹ mod ℓ) over primes p ≠ ℓ: trace and determinant of
 * Frobenius in Deligne's representation attached to Δ. `tau` holds τ modulo
 * any multiple of ℓ.
 */
export function tallyTau(tau: ArrayLike<number>, ell: number, primes: readonly number[]): Tally {
  const tally = createTally(ell);
  for (const p of primes) {
    if (p === ell || p >= tau.length) continue;
    addToTally(tally, tau[p], powmod(p % ell, 11, ell));
  }
  return tally;
}
