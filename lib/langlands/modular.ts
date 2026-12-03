/**
 * The modular group and level 1 modular forms, numerically.
 *
 * SL₂(Z) acts on the upper half-plane by z ↦ (az + b)/(cz + d). Every point
 * can be carried into the fundamental domain F = {|z| ≥ 1, |Re z| ≤ ½} by a
 * word in T: z ↦ z + 1 and S: z ↦ −1/z, and inside F the q-series of a
 * modular form converges extremely fast, because |q| = e^(−2π Im z) ≤ 0.0044
 * there. So to evaluate E₄, E₆, Δ or j anywhere — even a hair above the real
 * axis — reduce the point to F, sum a dozen terms, and carry the value back
 * with f(γz) = (cz + d)^k f(z).
 *
 * Also here: the dimension of the space of level 1 forms of each weight, and
 * the identities between Eisenstein series that those small dimensions force.
 */

import {
  type BigSeries,
  bigAdd,
  bigMul,
  bigScale,
  deltaSeries,
  eisenstein,
  sigmaTable,
} from './qseries';

// ---------------------------------------------------------------------------
// Complex numbers and matrices
// ---------------------------------------------------------------------------

export interface Complex {
  re: number;
  im: number;
}

/** An integer matrix (a b; c d) of determinant 1. */
export interface Matrix {
  a: number;
  b: number;
  c: number;
  d: number;
}

export const IDENTITY: Matrix = { a: 1, b: 0, c: 0, d: 1 };
/** S: z ↦ −1/z. */
export const S_MATRIX: Matrix = { a: 0, b: -1, c: 1, d: 0 };
/** T: z ↦ z + 1. */
export const T_MATRIX: Matrix = { a: 1, b: 1, c: 0, d: 1 };
export const T_INVERSE: Matrix = { a: 1, b: -1, c: 0, d: 1 };

/** ρ = e^(2πi/3), the corner of the fundamental domain. */
export const RHO: Complex = { re: -0.5, im: Math.sqrt(3) / 2 };
export const I: Complex = { re: 0, im: 1 };

export function matMul(m: Matrix, n: Matrix): Matrix {
  return {
    a: m.a * n.a + m.b * n.c,
    b: m.a * n.b + m.b * n.d,
    c: m.c * n.a + m.d * n.c,
    d: m.c * n.b + m.d * n.d,
  };
}

export function matInverse(m: Matrix): Matrix {
  return { a: m.d, b: -m.b, c: -m.c, d: m.a };
}

export function determinant(m: Matrix): number {
  return m.a * m.d - m.b * m.c;
}

/**
 * A matrix and its negative act the same way. This picks the one with c > 0,
 * or with d > 0 when c = 0, and turns −0 into 0.
 */
export function normaliseSign(m: Matrix): Matrix {
  const flip = m.c < 0 || (m.c === 0 && m.d < 0);
  const s = flip ? -1 : 1;
  return { a: s * m.a + 0, b: s * m.b + 0, c: s * m.c + 0, d: s * m.d + 0 };
}

/** The action z ↦ (az + b)/(cz + d). */
export function mobius(m: Matrix, z: Complex): Complex {
  const nr = m.a * z.re + m.b;
  const ni = m.a * z.im;
  const dr = m.c * z.re + m.d;
  const di = m.c * z.im;
  const den = dr * dr + di * di;
  return { re: (nr * dr + ni * di) / den, im: (ni * dr - nr * di) / den };
}

/** Where the matrix sends the cusp at infinity: a/c, or Infinity when c = 0. */
export function cuspOf(m: Matrix): number {
  return m.c === 0 ? Infinity : m.a / m.c;
}

/** The Cayley transform (z − i)/(z + i), from the half-plane to the unit disc. */
export function toDisc(z: Complex): Complex {
  const dr = z.re;
  const di = z.im + 1;
  const nr = z.re;
  const ni = z.im - 1;
  const den = dr * dr + di * di;
  return { re: (nr * dr + ni * di) / den, im: (ni * dr - nr * di) / den };
}

/** The inverse Cayley transform i(1 + w)/(1 − w), from the disc to the half-plane. */
export function fromDisc(w: Complex): Complex {
  // i(1 + w)/(1 − w)
  const nr = -w.im;
  const ni = 1 + w.re;
  const dr = 1 - w.re;
  const di = -w.im;
  const den = dr * dr + di * di;
  return { re: (nr * dr + ni * di) / den, im: (ni * dr - nr * di) / den };
}

// ---------------------------------------------------------------------------
// Reduction to the fundamental domain
// ---------------------------------------------------------------------------

/** One move of the reduction: T^power (z ↦ z + power) or S (z ↦ −1/z). */
export type Move = { kind: 'T'; power: number } | { kind: 'S' };

export interface Reduction {
  start: Complex;
  /** The equivalent point in the fundamental domain. */
  end: Complex;
  /** The matrix γ with γ(start) = end. */
  matrix: Matrix;
  /** The moves in the order they are applied. */
  moves: Move[];
  /** start, then the point after each move; the last entry is `end`. */
  path: Complex[];
}

const MAX_REDUCTION_STEPS = 400;
/** Points this close inside the unit circle count as on it. */
const CIRCLE_TOLERANCE = 1e-12;

// Scratch output of reduceCore, so that the per-pixel path allocates nothing.
let outX = 0;
let outY = 0;
let outA = 1;
let outB = 0;
let outC = 0;
let outD = 1;

/**
 * Translate to |Re z| ≤ ½, invert if inside the unit circle, repeat. Each
 * inversion raises the imaginary part, and only finitely many points of an
 * orbit lie above any height, so this stops. It is the nearest-integer
 * continued fraction algorithm in disguise.
 */
function reduceCore(x: number, y: number, moves: Move[] | null, path: Complex[] | null): void {
  let a = 1;
  let b = 0;
  let c = 0;
  let d = 1;
  for (let step = 0; step < MAX_REDUCTION_STEPS; step++) {
    const n = Math.round(x);
    if (n !== 0) {
      x -= n;
      a -= n * c;
      b -= n * d;
      if (moves) moves.push({ kind: 'T', power: -n });
      if (path) path.push({ re: x, im: y });
    }
    const r2 = x * x + y * y;
    if (r2 >= 1 - CIRCLE_TOLERANCE) break;
    x = -x / r2;
    y = y / r2;
    const na = -c;
    const nb = -d;
    c = a;
    d = b;
    a = na;
    b = nb;
    if (moves) moves.push({ kind: 'S' });
    if (path) path.push({ re: x, im: y });
  }
  outX = x;
  outY = y;
  outA = a;
  outB = b;
  outC = c;
  outD = d;
}

/** Carry a point of the upper half-plane into the fundamental domain. */
export function reduceToFundamentalDomain(z: Complex): Reduction {
  if (!(z.im > 0) || !Number.isFinite(z.re) || !Number.isFinite(z.im)) {
    throw new Error('The point must lie in the upper half-plane');
  }
  const moves: Move[] = [];
  const path: Complex[] = [{ re: z.re, im: z.im }];
  reduceCore(z.re, z.im, moves, path);
  return {
    start: { re: z.re, im: z.im },
    end: { re: outX, im: outY },
    matrix: normaliseSign({ a: outA, b: outB, c: outC, d: outD }),
    moves,
    path,
  };
}

/** Whether a point lies in the (closed) fundamental domain, up to a tolerance. */
export function inFundamentalDomain(z: Complex, tolerance = 1e-9): boolean {
  return Math.abs(z.re) <= 0.5 + tolerance && z.re * z.re + z.im * z.im >= 1 - tolerance;
}

export function moveMatrix(move: Move): Matrix {
  return move.kind === 'S' ? S_MATRIX : { a: 1, b: move.power, c: 0, d: 1 };
}

/**
 * A point part of the way through a move, for animation: T^k slides the point
 * sideways, and S turns it half a turn about i (S is the hyperbolic rotation
 * by 180° about i). t runs from 0 to 1.
 */
export function moveFlow(z: Complex, move: Move, t: number): Complex {
  if (move.kind === 'T') return { re: z.re + t * move.power, im: z.im };
  const co = Math.cos((Math.PI * t) / 2);
  const si = Math.sin((Math.PI * t) / 2);
  const nr = co * z.re - si;
  const ni = co * z.im;
  const dr = si * z.re + co;
  const di = si * z.im;
  const den = dr * dr + di * di;
  return { re: (nr * dr + ni * di) / den, im: (ni * dr - nr * di) / den };
}

const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function superscriptInt(n: number): string {
  return String(n)
    .split('')
    .map((ch) => (ch === '-' ? '⁻' : SUPERSCRIPT_DIGITS[Number(ch)]))
    .join('');
}

/**
 * The moves written as a product of matrices, so the move applied first is on
 * the right: [T⁻², S, T³, S] becomes "S T³ S T⁻²". No moves gives "1".
 */
export function wordString(moves: readonly Move[]): string {
  if (moves.length === 0) return '1';
  return moves
    .map((m) => (m.kind === 'S' ? 'S' : m.power === 1 ? 'T' : `T${superscriptInt(m.power)}`))
    .reverse()
    .join(' ');
}

// ---------------------------------------------------------------------------
// The tiling
// ---------------------------------------------------------------------------

/**
 * The parity of the number of letters in any word in S, T and T⁻¹ for a
 * matrix. It is well defined (the relations S² = 1 and (ST)³ = 1 have even
 * length), and it two-colours the tiling: tiles that share an edge get
 * different parities.
 */
export function wordParity(m: Matrix): 0 | 1 {
  let { a, b, c, d } = m;
  let parity = 0;
  while (c !== 0) {
    const k = Math.round(a / c);
    a -= k * c;
    b -= k * d;
    parity += Math.abs(k);
    const na = -c;
    const nb = -d;
    c = a;
    d = b;
    a = na;
    b = nb;
    parity += 1;
  }
  // now the matrix is ±T^m with m = b/d
  parity += Math.abs(b);
  return (parity % 2) as 0 | 1;
}

export interface Tile {
  /** The tile is the image of the fundamental domain under this matrix. */
  matrix: Matrix;
  parity: 0 | 1;
}

function matrixKey(m: Matrix): string {
  return `${m.a},${m.b},${m.c},${m.d}`;
}

/**
 * The tiles reachable from `start` through tiles that `accept` keeps, breadth
 * first. Neighbours of the tile γF across its three sides are γT, γT⁻¹ and γS.
 */
export function enumerateTiles(
  start: Matrix,
  accept: (m: Matrix) => boolean,
  maxTiles = 2000,
): Tile[] {
  const first = normaliseSign(start);
  const tiles: Tile[] = [{ matrix: first, parity: wordParity(first) }];
  const seen = new Set<string>([matrixKey(first)]);
  for (let head = 0; head < tiles.length && tiles.length < maxTiles; head++) {
    const { matrix, parity } = tiles[head];
    for (const g of [T_MATRIX, T_INVERSE, S_MATRIX]) {
      const next = normaliseSign(matMul(matrix, g));
      const key = matrixKey(next);
      if (seen.has(key)) continue;
      seen.add(key);
      if (!accept(next)) continue;
      tiles.push({ matrix: next, parity: (1 - parity) as 0 | 1 });
      if (tiles.length >= maxTiles) break;
    }
  }
  return tiles;
}

// ---------------------------------------------------------------------------
// Evaluating E₄, E₆, Δ and j at a point
// ---------------------------------------------------------------------------

export type FormName = 'E4' | 'E6' | 'Delta' | 'j';

export const FORM_WEIGHT: Record<FormName, number> = { E4: 4, E6: 6, Delta: 12, j: 0 };

/** Terms of the q-series used inside the fundamental domain, where |q| ≤ 0.0044. */
const SERIES_TERMS = 12;
const PRODUCT_FACTORS = 10;

function sigmaNumbers(k: number, maxN: number): Float64Array {
  const out = new Float64Array(maxN + 1);
  for (let d = 1; d <= maxN; d++) {
    const dk = d ** k;
    for (let m = d; m <= maxN; m += d) out[m] += dk;
  }
  return out;
}

let sigma3 = sigmaNumbers(3, SERIES_TERMS);
let sigma5 = sigmaNumbers(5, SERIES_TERMS);

function ensureSigma(maxN: number): void {
  if (sigma3.length > maxN) return;
  const size = Math.max(maxN, 2 * sigma3.length);
  sigma3 = sigmaNumbers(3, size);
  sigma5 = sigmaNumbers(5, size);
}

// Scratch for complex results.
let valRe = 0;
let valIm = 0;

/** 1 + scale · Σ_{n=1}^{terms} σ(n) qⁿ by Horner's rule. */
function eisensteinAt(qr: number, qi: number, scale: number, sigma: Float64Array, terms: number): void {
  let sr = 0;
  let si = 0;
  for (let n = terms; n >= 1; n--) {
    const tr = sr + sigma[n];
    const ti = si;
    sr = tr * qr - ti * qi;
    si = tr * qi + ti * qr;
  }
  valRe = 1 + scale * sr;
  valIm = scale * si;
}

/** q ∏_{n=1}^{factors} (1 − qⁿ)²⁴. */
function deltaAt(qr: number, qi: number, factors: number): void {
  let pr = 1;
  let pi = 0;
  let wr = 1;
  let wi = 0;
  for (let n = 1; n <= factors; n++) {
    const nwr = wr * qr - wi * qi;
    wi = wr * qi + wi * qr;
    wr = nwr;
    const fr = 1 - wr;
    const fi = -wi;
    const npr = pr * fr - pi * fi;
    pi = pr * fi + pi * fr;
    pr = npr;
    if (wr * wr + wi * wi < 1e-40) break;
  }
  // P³, then P²⁴ = ((P³)²)² squared once more
  let cr = pr * pr - pi * pi;
  let ci = 2 * pr * pi;
  const tr = cr * pr - ci * pi;
  ci = cr * pi + ci * pr;
  cr = tr;
  for (let i = 0; i < 3; i++) {
    const nr = cr * cr - ci * ci;
    ci = 2 * cr * ci;
    cr = nr;
  }
  valRe = cr * qr - ci * qi;
  valIm = cr * qi + ci * qr;
}

/** The form at q, from its q-series; accurate when |q| is small. */
function formAtQ(name: FormName, qr: number, qi: number, terms: number, factors: number): void {
  if (name === 'E4') {
    eisensteinAt(qr, qi, 240, sigma3, terms);
  } else if (name === 'E6') {
    eisensteinAt(qr, qi, -504, sigma5, terms);
  } else if (name === 'Delta') {
    deltaAt(qr, qi, factors);
  } else {
    eisensteinAt(qr, qi, 240, sigma3, terms);
    const er = valRe;
    const ei = valIm;
    const e2r = er * er - ei * ei;
    const e2i = 2 * er * ei;
    const e3r = e2r * er - e2i * ei;
    const e3i = e2r * ei + e2i * er;
    deltaAt(qr, qi, factors);
    const den = valRe * valRe + valIm * valIm;
    if (den === 0) {
      valRe = Infinity;
      valIm = Infinity;
    } else {
      const dr = valRe;
      const di = valIm;
      valRe = (e3r * dr + e3i * di) / den;
      valIm = (e3i * dr - e3r * di) / den;
    }
  }
}

/**
 * The value of E₄, E₆, Δ or j at x + iy, written into `out` as [re, im]:
 * reduce to the fundamental domain, sum the q-series there, and divide by
 * (cz + d)^k to come back. Allocation-free, for colouring a plane pixel by
 * pixel. Gives NaN on or below the real axis.
 */
export function evaluateFormInto(name: FormName, x: number, y: number, out: Float64Array | number[]): void {
  if (!(y > 0)) {
    out[0] = NaN;
    out[1] = NaN;
    return;
  }
  reduceCore(x, y, null, null);
  const amp = Math.exp(-2 * Math.PI * outY);
  const phase = 2 * Math.PI * outX;
  formAtQ(name, amp * Math.cos(phase), amp * Math.sin(phase), SERIES_TERMS, PRODUCT_FACTORS);
  const k = FORM_WEIGHT[name];
  if (k > 0 && (outC !== 0 || outD !== 1)) {
    // f(z) = f(γz) / (cz + d)^k
    const ur = outC * x + outD;
    const ui = outC * y;
    let pr = 1;
    let pi = 0;
    for (let i = 0; i < k; i++) {
      const nr = pr * ur - pi * ui;
      pi = pr * ui + pi * ur;
      pr = nr;
    }
    const den = pr * pr + pi * pi;
    const fr = valRe;
    const fi = valIm;
    valRe = (fr * pr + fi * pi) / den;
    valIm = (fi * pr - fr * pi) / den;
  }
  out[0] = valRe;
  out[1] = valIm;
}

/** The value of E₄, E₆, Δ or j at a point of the upper half-plane. */
export function evaluateForm(name: FormName, z: Complex): Complex {
  const out = [0, 0];
  evaluateFormInto(name, z.re, z.im, out);
  return { re: out[0], im: out[1] };
}

/** How many terms the q-series needs at height y for full double precision. */
export function directTermsNeeded(y: number): number {
  return Math.ceil(60 / (2 * Math.PI * y)) + 8;
}

/**
 * The same value with no use of the symmetry: sum the q-series at z itself.
 * Near the real axis this needs thousands of terms where the reduced
 * computation needs twelve, so it is an independent check, not a method.
 */
export function evaluateFormDirect(name: FormName, z: Complex, terms = directTermsNeeded(z.im)): Complex {
  if (!(z.im > 0)) return { re: NaN, im: NaN };
  ensureSigma(terms);
  const amp = Math.exp(-2 * Math.PI * z.im);
  const phase = 2 * Math.PI * z.re;
  formAtQ(name, amp * Math.cos(phase), amp * Math.sin(phase), terms, terms);
  return { re: valRe, im: valIm };
}

/** |f(z)| (Im z)^(k/2), which is the same at every point of an orbit. */
export function invariantModulus(name: FormName, z: Complex): number {
  const f = evaluateForm(name, z);
  return Math.hypot(f.re, f.im) * z.im ** (FORM_WEIGHT[name] / 2);
}

/** (cz + d)^k, the factor by which a weight k form changes under the matrix. */
export function automorphyFactor(m: Matrix, z: Complex, k: number): Complex {
  const ur = m.c * z.re + m.d;
  const ui = m.c * z.im;
  let pr = 1;
  let pi = 0;
  for (let i = 0; i < k; i++) {
    const nr = pr * ur - pi * ui;
    pi = pr * ui + pi * ur;
    pr = nr;
  }
  return { re: pr, im: pi };
}

// ---------------------------------------------------------------------------
// Dimensions
// ---------------------------------------------------------------------------

/**
 * The dimension of M_k, the level 1 modular forms of weight k: zero for odd
 * or negative k; otherwise ⌊k/12⌋ when k ≡ 2 (mod 12) and ⌊k/12⌋ + 1 if not.
 */
export function dimModularForms(k: number): number {
  if (!Number.isInteger(k) || k < 0 || k % 2 !== 0) return 0;
  const base = Math.floor(k / 12);
  return k % 12 === 2 ? base : base + 1;
}

/** The dimension of S_k, the cusp forms: S_k = Δ · M_(k−12). */
export function dimCuspForms(k: number): number {
  return dimModularForms(k - 12);
}

/** The exponents (a, b) with 4a + 6b = k: the monomials E₄^a E₆^b spanning M_k. */
export function monomialBasis(k: number): Array<{ a: number; b: number }> {
  const out: Array<{ a: number; b: number }> = [];
  if (!Number.isInteger(k) || k < 0) return out;
  for (let b = 0; 6 * b <= k; b++) {
    const rest = k - 6 * b;
    if (rest % 4 === 0) out.push({ a: rest / 4, b });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Identities forced by small dimensions
// ---------------------------------------------------------------------------

export type IdentityId = 'w8' | 'w10' | 'w12' | 'w14';

export interface FormIdentity {
  id: IdentityId;
  weight: number;
  /** The two sides as labels, in Unicode. */
  left: string;
  right: string;
}

export const FORM_IDENTITIES: readonly FormIdentity[] = [
  { id: 'w8', weight: 8, left: 'E₄²', right: 'E₈' },
  { id: 'w10', weight: 10, left: 'E₄E₆', right: 'E₁₀' },
  { id: 'w12', weight: 12, left: 'E₄³ − E₆²', right: '1728 Δ' },
  { id: 'w14', weight: 14, left: 'E₄²E₆', right: 'E₁₄' },
];

/**
 * The q-expansions of the two sides of an identity up to q^maxExp, each
 * computed its own way: the left by multiplying Eisenstein series, the right
 * from divisor sums (or, for Δ, from the infinite product).
 */
export function identitySides(id: IdentityId, maxExp: number): { left: BigSeries; right: BigSeries } {
  const e4 = eisenstein(4, maxExp);
  if (id === 'w8') {
    return { left: bigMul(e4, e4, maxExp), right: eisenstein(8, maxExp) };
  }
  const e6 = eisenstein(6, maxExp);
  if (id === 'w10') {
    return { left: bigMul(e4, e6, maxExp), right: eisenstein(10, maxExp) };
  }
  const e4sq = bigMul(e4, e4, maxExp);
  if (id === 'w14') {
    return { left: bigMul(e4sq, e6, maxExp), right: eisenstein(14, maxExp) };
  }
  const cube = bigMul(e4sq, e4, maxExp);
  const square = bigMul(e6, e6, maxExp);
  return {
    left: bigAdd(cube, bigScale(square, BigInt(-1))),
    right: bigScale(deltaSeries(maxExp), BigInt(1728)),
  };
}

/** The divisors of n in increasing order. */
export function divisors(n: number): number[] {
  const small: number[] = [];
  const large: number[] = [];
  for (let d = 1; d * d <= n; d++) {
    if (n % d !== 0) continue;
    small.push(d);
    if (d * d !== n) large.push(n / d);
  }
  return small.concat(large.reverse());
}

/** σ_k(n) = Σ_{d | n} d^k, exactly. */
export function sigma(k: number, n: number): bigint {
  let total = BigInt(0);
  const kk = BigInt(k);
  for (const d of divisors(n)) total += BigInt(d) ** kk;
  return total;
}

/** The terms σ_j(m) σ_k(n − m) for m = 1 … n − 1. */
export function convolutionTerms(j: number, k: number, n: number): bigint[] {
  if (n < 2) return [];
  const sj = sigmaTable(j, n);
  const sk = sigmaTable(k, n);
  const out: bigint[] = [];
  for (let m = 1; m < n; m++) out.push(sj[m] * sk[n - m]);
  return out;
}

/** Σ_{m=1}^{n−1} σ_j(m) σ_k(n − m). */
export function sigmaConvolution(j: number, k: number, n: number): bigint {
  return convolutionTerms(j, k, n).reduce((acc, t) => acc + t, BigInt(0));
}

export interface DivisorIdentity {
  left: bigint;
  right: bigint;
  /** The convolution sum that appears on the right. */
  convolution: bigint;
}

/**
 * What an identity between Eisenstein series says about divisors of n:
 *  - weight 8, E₄² = E₈:   σ₇(n) = σ₃(n) + 120 Σ σ₃(m) σ₃(n − m);
 *  - weight 10, E₄E₆ = E₁₀: 11 σ₉(n) = 21 σ₅(n) − 10 σ₃(n) + 5040 Σ σ₃(m) σ₅(n − m).
 * Both sides are computed straight from divisors, with no q-series.
 */
export function divisorIdentity(weight: 8 | 10, n: number): DivisorIdentity {
  if (weight === 8) {
    const convolution = sigmaConvolution(3, 3, n);
    return { left: sigma(7, n), right: sigma(3, n) + BigInt(120) * convolution, convolution };
  }
  const convolution = sigmaConvolution(3, 5, n);
  return {
    left: BigInt(11) * sigma(9, n),
    right: BigInt(21) * sigma(5, n) - BigInt(10) * sigma(3, n) + BigInt(5040) * convolution,
    convolution,
  };
}
