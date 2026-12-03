/**
 * Vector spaces beyond arrows: polynomials, sampled functions and qubit states.
 *
 * Polynomials of degree ≤ n are coefficient vectors [a₀, a₁, …, aₙ] (lowest power first), so
 * p(x) = a₀ + a₁x + … + aₙxⁿ. Differentiation is then the (n + 1) × (n + 1) matrix D with
 * D[k − 1][k] = k, and the Legendre polynomials come from Gram–Schmidt on 1, x, x², … with the inner
 * product ⟨p, q⟩ = ∫₋₁¹ p(x) q(x) dx, done in exact rational arithmetic.
 *
 * Functions on [−π, π] are sampled on a fine periodic grid; their inner product ⟨f, g⟩ = ∫ f g is the
 * trapezoid rule (spectrally accurate for smooth periodic integrands, and second-order accurate at a
 * jump when the function takes its mid-value there). Fourier coefficients are projections onto the
 * waves 1, cos kx, sin kx: coefficient = ⟨f, wave⟩ / ⟨wave, wave⟩.
 *
 * A qubit state is a complex 2-vector (α, β); gates are 2 × 2 complex matrices.
 */
import { fAdd, fDiv, fIsZero, fMul, fSub, frac, fromNumber, fToNumber, F_ZERO, type Fraction } from './fraction';
import { matPow, maxAbs, type Matrix } from './dense';

// ─────────────────────────────── polynomials ───────────────────────────────

/** p(x) by Horner’s rule. */
export function polyEval(p: readonly number[], x: number): number {
  let y = 0;
  for (let k = p.length - 1; k >= 0; k--) y = y * x + p[k];
  return y;
}

/** The degree of p, ignoring zero top coefficients; −1 for the zero polynomial. */
export function polyDegree(p: readonly number[], tol = 1e-12): number {
  for (let k = p.length - 1; k >= 0; k--) if (Math.abs(p[k]) > tol) return k;
  return -1;
}

/** The differentiation matrix on polynomials of degree ≤ n: column k holds the coordinates of (xᵏ)′ = k xᵏ⁻¹. */
export function diffMatrix(n: number): Matrix {
  const size = n + 1;
  const d: Matrix = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  for (let k = 1; k < size; k++) d[k - 1][k] = k;
  return d;
}

/**
 * The integration matrix from degree ≤ n to degree ≤ n + 1, integrating from 0: column k holds the
 * coordinates of xᵏ⁺¹/(k + 1). D times it is the identity; it times D is not (constants are lost).
 */
export function integrationMatrix(n: number): Matrix {
  const j: Matrix = Array.from({ length: n + 2 }, () => new Array<number>(n + 1).fill(0));
  for (let k = 0; k <= n; k++) j[k + 1][k] = 1 / (k + 1);
  return j;
}

/** The smallest m with Aᵐ = 0 (to within tol), or null if no power up to the size of A vanishes (A is not nilpotent). */
export function nilpotencyIndex(a: Matrix, tol = 1e-12): number | null {
  const n = a.length;
  for (let m = 1; m <= n; m++) if (maxAbs(matPow(a, m)) <= tol) return m;
  return null;
}

// ─────────────────────────── exact polynomials, Legendre ───────────────────────────

/** A polynomial with exact rational coefficients, lowest power first. */
export type ExactPoly = Fraction[];

/** ⟨p, q⟩ = ∫₋₁¹ p q dx exactly: ∫₋₁¹ xᵐ dx is 2/(m + 1) for even m and 0 for odd m. */
export function exactInner(p: readonly Fraction[], q: readonly Fraction[]): Fraction {
  let sum = F_ZERO;
  for (let i = 0; i < p.length; i++) {
    if (fIsZero(p[i])) continue;
    for (let j = 0; j < q.length; j++) {
      if ((i + j) % 2 === 1 || fIsZero(q[j])) continue;
      sum = fAdd(sum, fMul(fMul(p[i], q[j]), frac(2, i + j + 1)));
    }
  }
  return sum;
}

/** Value at x = 1: the sum of the coefficients. */
function valueAtOne(p: readonly Fraction[]): Fraction {
  return p.reduce((s, c) => fAdd(s, c), F_ZERO);
}

/**
 * The Legendre polynomials P₀, …, Pₙ (n ≤ 10), exactly: Gram–Schmidt applied to 1, x, …, xⁿ with
 * ⟨p, q⟩ = ∫₋₁¹ p q, without normalising to length 1. Each is then scaled so that Pₖ(1) = 1, the
 * standard normalisation: P₂ = (3x² − 1)/2, P₃ = (5x³ − 3x)/2. Each has length n + 1.
 */
export function legendreBasis(n: number): ExactPoly[] {
  const size = n + 1;
  const basis: ExactPoly[] = [];
  for (let k = 0; k < size; k++) {
    let v: ExactPoly = Array.from({ length: size }, (_, i) => (i === k ? frac(1) : F_ZERO));
    for (const u of basis) {
      // subtract the projection of xᵏ onto each earlier (orthogonal) polynomial
      const c = fDiv(exactInner(v, u), exactInner(u, u)) as Fraction;
      v = v.map((vi, i) => fSub(vi, fMul(c, u[i])));
    }
    const scale = fDiv(frac(1), valueAtOne(v)) as Fraction; // Pₖ(1) ≠ 0 for these polynomials
    basis.push(v.map((vi) => fMul(vi, scale)));
  }
  return basis;
}

/**
 * Coordinates of p in an orthogonal basis: cₖ = ⟨p, bₖ⟩ / ⟨bₖ, bₖ⟩, exactly. Projection onto each
 * basis element separately is enough because they are orthogonal.
 */
export function exactCoordinates(p: readonly Fraction[], basis: readonly ExactPoly[]): Fraction[] {
  return basis.map((b) => fDiv(exactInner(p, b), exactInner(b, b)) as Fraction);
}

/** Exact derivative of an exact polynomial (same length, top coefficient 0). */
function exactDerivative(p: readonly Fraction[]): ExactPoly {
  return p.map((_, k) => (k + 1 < p.length ? fMul(frac(k + 1), p[k + 1]) : F_ZERO));
}

/** The reader’s decimal coefficients as exact fractions (sliders move in steps of 0.01 or coarser). */
export function toExactPoly(p: readonly number[]): ExactPoly {
  return p.map((x) => fromNumber(x, 6));
}

/**
 * The Legendre picture of degree ≤ n polynomials: the basis, the change-of-basis matrix B whose
 * column k is Pₖ written in powers of x (so monomial coefficients = B × Legendre coordinates), and D
 * written in the Legendre basis (column k = Legendre coordinates of Pₖ′), all exact.
 */
export function legendrePicture(n: number): { basis: ExactPoly[]; change: Fraction[][]; diffInBasis: Fraction[][] } {
  const basis = legendreBasis(n);
  const size = n + 1;
  const change = Array.from({ length: size }, (_, i) => basis.map((b) => b[i]));
  const cols = basis.map((b) => exactCoordinates(exactDerivative(b), basis));
  const diffInBasis = Array.from({ length: size }, (_, i) => cols.map((c) => c[i]));
  return { basis, change, diffInBasis };
}

/** Legendre coordinates of a polynomial with decimal coefficients, as exact fractions. */
export function legendreCoordinates(p: readonly number[], basis: readonly ExactPoly[]): Fraction[] {
  return exactCoordinates(toExactPoly(p), basis);
}

/** An exact polynomial evaluated in floating point. */
export function exactEval(p: readonly Fraction[], x: number): number {
  return polyEval(p.map(fToNumber), x);
}

// ─────────────────────────────── sampled functions ───────────────────────────────

/** Number of intervals on the periodic grid over [−π, π]. */
const SAMPLES = 4096;

/** Grid points x_j = −π + 2πj/N, j = 0 … N − 1 (the endpoint π is the same point as −π on the circle). */
export const GRID: readonly number[] = Array.from({ length: SAMPLES }, (_, j) => -Math.PI + (2 * Math.PI * j) / SAMPLES);

/** ⟨f, g⟩ = ∫₋π^π f g dx for samples on GRID (the periodic trapezoid rule). */
export function innerProduct(f: readonly number[], g: readonly number[]): number {
  let s = 0;
  for (let j = 0; j < f.length; j++) s += f[j] * g[j];
  return (s * 2 * Math.PI) / f.length;
}

/** Sample a function on GRID. */
export function sample(fn: (x: number) => number): number[] {
  return GRID.map(fn);
}

export type TargetId = 'square' | 'sawtooth' | 'triangle';

/** Wrap x into [−π, π). */
function wrap(x: number): number {
  const t = (x + Math.PI) / (2 * Math.PI);
  return (t - Math.floor(t)) * 2 * Math.PI - Math.PI;
}

/**
 * The built-in targets, one period on [−π, π], extended periodically. At a jump each takes the
 * mid-value (0), which is also where its Fourier series converges.
 */
export function targetValue(id: TargetId, x: number): number {
  const t = wrap(x);
  const atJump = Math.abs(t) < 1e-12 || Math.abs(Math.abs(t) - Math.PI) < 1e-12;
  if (id === 'square') return atJump ? 0 : t > 0 ? 1 : -1;
  if (id === 'sawtooth') return Math.abs(Math.abs(t) - Math.PI) < 1e-12 ? 0 : t;
  return Math.abs(t);
}

/**
 * A reader-drawn function: values at `count` equally spaced points across [−π, π] (first at −π,
 * last at π), joined by straight lines. Sampled on GRID.
 */
export function sampleDrawn(values: readonly number[]): number[] {
  const m = values.length;
  if (m === 0) return GRID.map(() => 0);
  if (m === 1) return GRID.map(() => values[0]);
  return GRID.map((x) => {
    const u = ((x + Math.PI) / (2 * Math.PI)) * (m - 1);
    const i = Math.min(m - 2, Math.max(0, Math.floor(u)));
    const t = u - i;
    return values[i] * (1 - t) + values[i + 1] * t;
  });
}

export interface FourierCoefficients {
  /** a₀: the constant term (the average value). */
  a0: number;
  /** a[k] for k = 1 … K (a[0] unused, 0): coefficient of cos kx. */
  a: number[];
  /** b[k] for k = 1 … K (b[0] unused, 0): coefficient of sin kx. */
  b: number[];
}

/** Precomputed cos kx and sin kx on GRID, k = 1 … K. */
const waveCache = new Map<number, { cos: Float64Array; sin: Float64Array }>();
function waves(k: number) {
  let w = waveCache.get(k);
  if (!w) {
    const cos = new Float64Array(SAMPLES);
    const sin = new Float64Array(SAMPLES);
    for (let j = 0; j < SAMPLES; j++) {
      cos[j] = Math.cos(k * GRID[j]);
      sin[j] = Math.sin(k * GRID[j]);
    }
    w = { cos, sin };
    waveCache.set(k, w);
  }
  return w;
}

/** A basis wave sampled on GRID: 'cos' or 'sin' with frequency k (k = 0 cos is the constant 1). */
export function wave(kind: 'cos' | 'sin', k: number): number[] {
  if (k === 0) return GRID.map(() => (kind === 'cos' ? 1 : 0));
  return Array.from(waves(k)[kind]);
}

/**
 * Fourier coefficients up to frequency K by projection: each one is ⟨f, wave⟩ / ⟨wave, wave⟩, a dot
 * product divided by the wave’s squared length (2π for the constant, π for cos kx and sin kx, which
 * the grid reproduces exactly). Values below 1e−12 are set to 0 so symmetry zeros display as 0.
 */
export function fourierCoefficients(f: readonly number[], K: number): FourierCoefficients {
  const clean = (x: number) => (Math.abs(x) < 1e-12 ? 0 : x);
  const one = f.map(() => 1);
  const a0 = clean(innerProduct(f, one) / (2 * Math.PI));
  const a = [0];
  const b = [0];
  for (let k = 1; k <= K; k++) {
    const w = waves(k);
    let sc = 0;
    let ss = 0;
    let cc = 0;
    let nn = 0;
    for (let j = 0; j < f.length; j++) {
      sc += f[j] * w.cos[j];
      ss += f[j] * w.sin[j];
      cc += w.cos[j] * w.cos[j];
      nn += w.sin[j] * w.sin[j];
    }
    a.push(clean(sc / cc));
    b.push(nn > 0 ? clean(ss / nn) : 0);
  }
  return { a0, a, b };
}

/** The partial sum with frequencies up to N at x. */
export function partialSum(c: FourierCoefficients, N: number, x: number): number {
  let s = c.a0;
  const top = Math.min(N, c.a.length - 1);
  for (let k = 1; k <= top; k++) s += c.a[k] * Math.cos(k * x) + c.b[k] * Math.sin(k * x);
  return s;
}

/** The partial sum with frequencies up to N, sampled on GRID. */
export function partialSumSamples(c: FourierCoefficients, N: number): number[] {
  const out = new Array<number>(SAMPLES).fill(c.a0);
  const top = Math.min(N, c.a.length - 1);
  for (let k = 1; k <= top; k++) {
    const w = waves(k);
    for (let j = 0; j < SAMPLES; j++) out[j] += c.a[k] * w.cos[j] + c.b[k] * w.sin[j];
  }
  return out;
}

/**
 * Squared error ‖f − S_N‖² two ways: directly, by integrating (f − S_N)², and by Parseval, as
 * ‖f‖² minus the squared lengths of the projections (2π a₀² + π Σ (aₖ² + bₖ²)). They agree because
 * the waves are orthogonal. Also returns ‖f‖².
 */
export function squaredError(f: readonly number[], c: FourierCoefficients, N: number): { direct: number; parseval: number; total: number } {
  const s = partialSumSamples(c, N);
  const diff = f.map((v, j) => v - s[j]);
  const direct = innerProduct(diff, diff);
  const total = innerProduct(f, f);
  let captured = 2 * Math.PI * c.a0 * c.a0;
  const top = Math.min(N, c.a.length - 1);
  for (let k = 1; k <= top; k++) captured += Math.PI * (c.a[k] * c.a[k] + c.b[k] * c.b[k]);
  return { direct, parseval: Math.max(0, total - captured), total };
}

/**
 * The squared error ‖f − S_N‖² for every N = 0 … K at once, by Parseval: ‖f‖² minus the squared
 * lengths of the projections kept so far. Clamped at 0 against rounding.
 */
export function parsevalErrors(total: number, c: FourierCoefficients): number[] {
  const out: number[] = [];
  let captured = 2 * Math.PI * c.a0 * c.a0;
  out.push(Math.max(0, total - captured));
  for (let k = 1; k < c.a.length; k++) {
    captured += Math.PI * (c.a[k] * c.a[k] + c.b[k] * c.b[k]);
    out.push(Math.max(0, total - captured));
  }
  return out;
}

/**
 * The Gibbs overshoot: how far the partial sum rises above the target on the high side of its jump,
 * max (S_N − f), searched on a fine grid within 3π/N of the jump. For a square wave or sawtooth this tends to about 8.95% of the
 * jump as N grows (the Wilbraham–Gibbs constant (1/π)∫₀^π sin t / t dt − 1/2 ≈ 0.0895).
 */
export function gibbsOvershoot(c: FourierCoefficients, N: number, id: 'square' | 'sawtooth'): { overshoot: number; at: number; jump: number } {
  // The highest peak sits within about π/N of the jump: at 0⁺ for the square wave, at π⁻ for the sawtooth.
  const [from, to] = id === 'square' ? [0, Math.min(Math.PI, (3 * Math.PI) / Math.max(1, N))] : [Math.max(0, Math.PI - (3 * Math.PI) / Math.max(1, N)), Math.PI];
  const steps = 2000;
  let best = -Infinity;
  let at = from;
  for (let i = 0; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps;
    if (x <= 0 || x >= Math.PI) continue;
    const v = partialSum(c, N, x) - targetValue(id, x);
    if (v > best) {
      best = v;
      at = x;
    }
  }
  return { overshoot: best, at, jump: id === 'square' ? 2 : 2 * Math.PI };
}

/** The limiting Gibbs overshoot as a fraction of the jump, (1/π)∫₀^π sin t / t dt − 1/2, by Simpson’s rule. */
export function gibbsConstant(): number {
  const n = 2000;
  const h = Math.PI / n;
  const f = (t: number) => (t === 0 ? 1 : Math.sin(t) / t);
  let s = f(0) + f(Math.PI);
  for (let i = 1; i < n; i++) s += (i % 2 === 1 ? 4 : 2) * f(i * h);
  return (s * h) / 3 / Math.PI - 0.5;
}

// ─────────────────────────────── qubits ───────────────────────────────

export interface C {
  re: number;
  im: number;
}

export type Qubit = [C, C];
export type Gate = [[C, C], [C, C]];

const c = (re: number, im = 0): C => ({ re, im });
const cMul = (a: C, b: C): C => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
const cAdd = (a: C, b: C): C => ({ re: a.re + b.re, im: a.im + b.im });
const conj = (a: C): C => ({ re: a.re, im: -a.im });
export const abs2 = (a: C): number => a.re * a.re + a.im * a.im;

/** The real state cos t |0⟩ + sin t |1⟩ with a relative phase e^{iφ} on |1⟩. */
export function qubitFromAngle(t: number, phase = 0): Qubit {
  const s = Math.sin(t);
  return [c(Math.cos(t)), c(s * Math.cos(phase), s * Math.sin(phase))];
}

/** The state scaled to length 1, or null for the zero vector (which is not a state). */
export function normaliseQubit(q: Qubit): Qubit | null {
  const n = Math.sqrt(abs2(q[0]) + abs2(q[1]));
  if (!(n > 1e-12) || !Number.isFinite(n)) return null;
  return [c(q[0].re / n, q[0].im / n), c(q[1].re / n, q[1].im / n)];
}

/** Gate times state. */
export function applyGate(g: Gate, q: Qubit): Qubit {
  return [cAdd(cMul(g[0][0], q[0]), cMul(g[0][1], q[1])), cAdd(cMul(g[1][0], q[0]), cMul(g[1][1], q[1]))];
}

const R2 = Math.SQRT1_2;
export const GATES: Record<'X' | 'Z' | 'H', Gate> = {
  X: [
    [c(0), c(1)],
    [c(1), c(0)],
  ],
  Z: [
    [c(1), c(0)],
    [c(0), c(-1)],
  ],
  H: [
    [c(R2), c(R2)],
    [c(R2), c(-R2)],
  ],
};

/** Rotation of the real (α, β) plane by θ: [[cos θ, −sin θ], [sin θ, cos θ]] (written R_y(2θ) in quantum computing). */
export function rotationGate(theta: number): Gate {
  const co = Math.cos(theta);
  const si = Math.sin(theta);
  return [
    [c(co), c(-si)],
    [c(si), c(co)],
  ];
}

/** The phase gate diag(1, e^{iφ}). */
export function phaseGate(phi: number): Gate {
  return [
    [c(1), c(0)],
    [c(0), c(Math.cos(phi), Math.sin(phi))],
  ];
}

/** Largest entry of |U*U − I|: 0 (to rounding) exactly when U is unitary. */
export function unitarityError(g: Gate): number {
  let worst = 0;
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      const e = cAdd(cMul(conj(g[0][i]), g[0][j]), cMul(conj(g[1][i]), g[1][j]));
      worst = Math.max(worst, Math.hypot(e.re - (i === j ? 1 : 0), e.im));
    }
  return worst;
}

/**
 * Probabilities of the two outcomes when measuring in the real basis turned by angle a:
 * b₀ = (cos a, sin a), b₁ = (−sin a, cos a). Each is |⟨bᵢ, ψ⟩|², the squared length of the
 * projection of ψ onto bᵢ; they sum to |ψ|² = 1.
 */
export function measurementProbabilities(q: Qubit, a = 0): [number, number] {
  const co = Math.cos(a);
  const si = Math.sin(a);
  const p0 = abs2(cAdd(cMul(c(co), q[0]), cMul(c(si), q[1])));
  const p1 = abs2(cAdd(cMul(c(-si), q[0]), cMul(c(co), q[1])));
  return [p0, p1];
}

/** Simulate `shots` measurements with outcome-0 probability p0, using rng; returns the two counts. */
export function simulateMeasurements(p0: number, shots: number, rng: () => number): [number, number] {
  let zeros = 0;
  for (let i = 0; i < shots; i++) if (rng() < p0) zeros++;
  return [zeros, shots - zeros];
}

/**
 * The state with its global phase removed: multiplied by a unit complex number so that α is real and
 * ≥ 0 (β real and ≥ 0 if α = 0). ψ and e^{iγ}ψ give the same probabilities in every basis, so they
 * are the same physical state. Also returns the relative phase arg β (0 when β = 0), in [0, 2π).
 */
export function canonicalQubit(q: Qubit): { alpha: number; beta: C; phase: number } {
  const lead = abs2(q[0]) > 1e-20 ? q[0] : q[1];
  const r = Math.sqrt(abs2(lead));
  const u = r > 0 ? c(lead.re / r, -lead.im / r) : c(1);
  const a = cMul(u, q[0]);
  const b = cMul(u, q[1]);
  const clean = (x: number) => (Math.abs(x) < 1e-12 ? 0 : x);
  const beta = c(clean(b.re), clean(b.im));
  let phase = abs2(beta) > 1e-20 ? Math.atan2(beta.im, beta.re) : 0;
  if (phase < 0) phase += 2 * Math.PI;
  if (Math.abs(phase - 2 * Math.PI) < 1e-9) phase = 0;
  return { alpha: clean(a.re), beta, phase };
}
