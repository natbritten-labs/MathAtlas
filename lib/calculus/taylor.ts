/**
 * Taylor series. Coefficients cₖ = f⁽ᵏ⁾(a)/k! of a function the reader typed,
 * first from exact symbolic derivatives (nthDiff, evaluated at a) and, once a
 * derivative’s expression tree grows too large to be worth carrying, from
 * Taylor-mode arithmetic: every operation in the formula is applied to
 * truncated power series instead of numbers. Both are exact up to rounding;
 * neither is a finite-difference estimate.
 *
 * Also: the radius of convergence of a few classic series, read off from the
 * nearest complex singularity, partial sums at complex points, and the partial
 * sums of e^(iθ) = ∑ (iθ)ⁿ/n!.
 */

import { diff, div, equal, evaluate, mul, num, pow, type Expr } from './expr';
import * as C from '../complex/arithmetic';
import { runStep } from '../complex/formula';

// ---------------------------------------------------------- jet arithmetic

/** A truncated power series c₀ + c₁t + … + c_N t^N, here the expansion of something about t = 0. */
type Jet = Float64Array;

const constJet = (c: number, N: number): Jet => {
  const out = new Float64Array(N + 1);
  out[0] = c;
  return out;
};

function jetMul(A: Jet, B: Jet): Jet {
  const N = A.length - 1;
  const out = new Float64Array(N + 1);
  for (let k = 0; k <= N; k++) {
    let s = 0;
    for (let j = 0; j <= k; j++) s += A[j] * B[k - j];
    out[k] = s;
  }
  return out;
}

function jetDiv(A: Jet, B: Jet): Jet {
  const N = A.length - 1;
  const q = new Float64Array(N + 1);
  for (let k = 0; k <= N; k++) {
    let s = A[k];
    for (let j = 1; j <= k; j++) s -= B[j] * q[k - j];
    q[k] = s / B[0];
  }
  return q;
}

function jetExp(A: Jet): Jet {
  const N = A.length - 1;
  const b = new Float64Array(N + 1);
  b[0] = Math.exp(A[0]);
  for (let k = 1; k <= N; k++) {
    let s = 0;
    for (let j = 1; j <= k; j++) s += j * A[j] * b[k - j];
    b[k] = s / k;
  }
  return b;
}

function jetLn(A: Jet): Jet {
  const N = A.length - 1;
  const b = new Float64Array(N + 1);
  b[0] = Math.log(A[0]);
  for (let k = 1; k <= N; k++) {
    let s = k * A[k];
    for (let j = 1; j < k; j++) s -= j * b[j] * A[k - j];
    b[k] = s / (k * A[0]);
  }
  return b;
}

/** sin and cos (or sinh and cosh) of a series together, from s′ = c·A′, c′ = ∓s·A′. */
function jetSinCos(A: Jet, hyperbolic: boolean): [Jet, Jet] {
  const N = A.length - 1;
  const s = new Float64Array(N + 1);
  const c = new Float64Array(N + 1);
  s[0] = hyperbolic ? Math.sinh(A[0]) : Math.sin(A[0]);
  c[0] = hyperbolic ? Math.cosh(A[0]) : Math.cos(A[0]);
  const sign = hyperbolic ? 1 : -1;
  for (let k = 1; k <= N; k++) {
    let ss = 0;
    let cc = 0;
    for (let j = 1; j <= k; j++) {
      ss += j * A[j] * c[k - j];
      cc += j * A[j] * s[k - j];
    }
    s[k] = ss / k;
    c[k] = (sign * cc) / k;
  }
  return [s, c];
}

/** a^p for real a, with odd roots of negatives kept real, as the parser does. */
function realPow(a: number, p: number): number {
  if (a < 0 && !Number.isInteger(p)) {
    for (let q = 3; q <= 15; q += 2) {
      const pq = p * q;
      if (Math.abs(pq - Math.round(pq)) < 1e-9) {
        const r = Math.pow(-a, p);
        return Math.round(pq) % 2 === 0 ? r : -r;
      }
    }
  }
  return Math.pow(a, p);
}

/** A^p for a constant p, from b′A = p A′ b. */
function jetPowConst(A: Jet, p: number): Jet {
  const N = A.length - 1;
  if (A[0] === 0) {
    if (Number.isInteger(p) && p >= 0) {
      let out = constJet(1, N);
      for (let i = 0; i < p; i++) out = jetMul(out, A);
      return out;
    }
    return new Float64Array(N + 1).fill(NaN);
  }
  const b = new Float64Array(N + 1);
  b[0] = realPow(A[0], p);
  for (let k = 1; k <= N; k++) {
    let s = 0;
    for (let j = 1; j <= k; j++) s += (p * j - (k - j)) * A[j] * b[k - j];
    b[k] = s / (k * A[0]);
  }
  return b;
}

/** b with b′ = D and b(0) = b0: integrate a series term by term. */
function jetIntegrate(D: Jet, b0: number): Jet {
  const N = D.length - 1;
  const b = new Float64Array(N + 1);
  b[0] = b0;
  for (let k = 1; k <= N; k++) b[k] = D[k - 1] / k;
  return b;
}

function jetDeriv(A: Jet): Jet {
  const N = A.length - 1;
  const d = new Float64Array(N + 1);
  for (let k = 0; k < N; k++) d[k] = (k + 1) * A[k + 1];
  return d;
}

const lin = (A: Jet, B: Jet, sb: number): Jet => A.map((v, i) => v + sb * B[i]);

/**
 * The expansion of `e` about v = a, to order N: entry k is f⁽ᵏ⁾(a)/k!.
 * Non-finite entries mean f is not analytic (or not defined) there.
 */
export function jet(e: Expr, a: number, N: number, v = 'x'): Float64Array {
  const go = (e: Expr): Jet => {
    switch (e.k) {
      case 'num':
        return constJet(e.v, N);
      case 'const':
        return constJet(e.n === 'π' ? Math.PI : e.n === 'e' ? Math.E : NaN, N);
      case 'var': {
        if (e.n !== v) return new Float64Array(N + 1).fill(NaN);
        const out = constJet(a, N);
        if (N >= 1) out[1] = 1;
        return out;
      }
      case 'neg':
        return go(e.a).map((x) => -x);
      case 'add':
        return lin(go(e.a), go(e.b), 1);
      case 'sub':
        return lin(go(e.a), go(e.b), -1);
      case 'mul':
        return jetMul(go(e.a), go(e.b));
      case 'div':
        return jetDiv(go(e.a), go(e.b));
      case 'pow': {
        const B = go(e.b);
        const constantExponent = B.every((x, i) => i === 0 || x === 0);
        if (e.a.k === 'const' && e.a.n === 'e') return jetExp(B);
        const A = go(e.a);
        if (constantExponent) return jetPowConst(A, B[0]);
        // u^w = e^(w ln u)
        return jetExp(jetMul(B, jetLn(A)));
      }
      case 'fn': {
        const A = go(e.a);
        switch (e.f) {
          case 'sin':
            return jetSinCos(A, false)[0];
          case 'cos':
            return jetSinCos(A, false)[1];
          case 'tan': {
            const [s, c] = jetSinCos(A, false);
            return jetDiv(s, c);
          }
          case 'sec':
            return jetDiv(constJet(1, N), jetSinCos(A, false)[1]);
          case 'csc':
            return jetDiv(constJet(1, N), jetSinCos(A, false)[0]);
          case 'cot': {
            const [s, c] = jetSinCos(A, false);
            return jetDiv(c, s);
          }
          case 'sinh':
            return jetSinCos(A, true)[0];
          case 'cosh':
            return jetSinCos(A, true)[1];
          case 'tanh': {
            const [s, c] = jetSinCos(A, true);
            return jetDiv(s, c);
          }
          case 'exp':
            return jetExp(A);
          case 'ln':
            return jetLn(A);
          case 'log10':
            return jetLn(A).map((x) => x / Math.LN10);
          case 'sqrt':
            return jetPowConst(A, 0.5);
          case 'cbrt':
            return A[0] < 0 ? jetPowConst(A.map((x) => -x), 1 / 3).map((x) => -x) : jetPowConst(A, 1 / 3);
          case 'atan':
            return jetIntegrate(jetDiv(jetDeriv(A), lin(constJet(1, N), jetMul(A, A), 1)), Math.atan(A[0]));
          case 'asin':
          case 'acos': {
            const D = jetDiv(jetDeriv(A), jetPowConst(lin(constJet(1, N), jetMul(A, A), -1), 0.5));
            return e.f === 'asin' ? jetIntegrate(D, Math.asin(A[0])) : jetIntegrate(D.map((x) => -x), Math.acos(A[0]));
          }
          case 'abs':
            return A[0] > 0 ? A : A[0] < 0 ? A.map((x) => -x) : new Float64Array(N + 1).fill(NaN);
          case 'sign':
            return A[0] !== 0 ? constJet(Math.sign(A[0]), N) : new Float64Array(N + 1).fill(NaN);
          default: // the complex dialect's functions, which never reach here
            return new Float64Array(N + 1).fill(NaN);
        }
      }
    }
  };
  return go(e);
}

// ------------------------------------------------------ Taylor coefficients

/** Number of nodes in an expression tree, counting no further than `cap`. */
function treeSize(e: Expr, cap = Infinity): number {
  let n = 0;
  const stack: Expr[] = [e];
  while (stack.length && n <= cap) {
    const x = stack.pop()!;
    n++;
    if (x.k === 'neg' || x.k === 'fn') stack.push(x.a);
    else if (x.k === 'add' || x.k === 'sub' || x.k === 'mul' || x.k === 'div' || x.k === 'pow') stack.push(x.a, x.b);
  }
  return n;
}

export interface TaylorCoefficients {
  /** cₖ = f⁽ᵏ⁾(a)/k!, k = 0 … N; NaN where undefined */
  c: Float64Array;
  /** orders 0 … symbolic−1 came from exact symbolic derivatives */
  symbolic: number;
  /** size of the last symbolic derivative tree */
  lastTreeSize: number;
  /** the centre is a removable trouble spot and the coefficients are limits from both sides */
  limit: boolean;
}

/**
 * Cancel a common power in a quotient, c·uᵐ/uⁿ → c·u^(m − n), wherever it
 * occurs. The quotient rule leaves these behind (the n-th derivative of
 * 1/(1 − x) arrives as n!(1 − x)^(2ⁿ − …)/(1 − x)^(2ⁿ)), and left alone the
 * powers overflow long before the derivative itself is large.
 */
function cancelPowers(e: Expr): Expr {
  switch (e.k) {
    case 'num':
    case 'const':
    case 'var':
      return e;
    case 'neg':
    case 'fn': {
      const a = cancelPowers(e.a);
      return a === e.a ? e : { ...e, a };
    }
    default: {
      const a = cancelPowers(e.a);
      const b = cancelPowers(e.b);
      if (e.k === 'div') {
        const [c, top] = a.k === 'mul' && a.a.k === 'num' ? [a.a.v, a.b] : [1, a];
        const [tb, te] = top.k === 'pow' ? [top.a, top.b] : [top, num(1)];
        const [bb, be] = b.k === 'pow' ? [b.a, b.b] : [b, num(1)];
        if (te.k === 'num' && be.k === 'num' && equal(tb, bb)) return mul(num(c), pow(tb, num(te.v - be.v)));
        // c·u / (k·uⁿ) is rarer; leave it to the constructors
        return div(a, b);
      }
      return a === e.a && b === e.b ? e : { ...e, a, b };
    }
  }
}

/** The largest symbolic derivative we are willing to build and evaluate. */
export const TREE_CAP = 2500;

/**
 * Taylor coefficients of `e` about `a`, to order N. Symbolic derivatives are
 * taken while their trees stay under `cap` nodes and evaluate to finite
 * numbers; the remaining orders come from power-series arithmetic. If even
 * that fails at a itself (e^(−1/x²) at 0, say), the coefficients are taken as
 * the common limit of the expansions just left and right of a, when they agree.
 */
export function taylorCoefficients(e: Expr, a: number, N: number, v = 'x', cap = TREE_CAP): TaylorCoefficients {
  const c = new Float64Array(N + 1).fill(NaN);
  let d = e;
  let fact = 1;
  let symbolic = 0;
  let lastTreeSize = treeSize(e);
  for (let k = 0; k <= N; k++) {
    if (k > 0) fact *= k;
    const size = treeSize(d, cap);
    if (size > cap) break;
    lastTreeSize = size;
    const val = evaluate(d, { [v]: a }) / fact;
    if (!Number.isFinite(val)) break;
    c[k] = val;
    symbolic = k + 1;
    if (k < N) d = cancelPowers(diff(d, v));
  }
  let limit = false;
  if (symbolic <= N) {
    let J = jet(e, a, N, v);
    if (!J.every(Number.isFinite)) {
      const h = 1e-3 * Math.max(1, Math.abs(a));
      const L = jet(e, a - h, N, v);
      const R = jet(e, a + h, N, v);
      const agree = L.every((l, i) => Number.isFinite(l) && Number.isFinite(R[i]) && Math.abs(l - R[i]) <= 1e-9 * (1 + Math.abs(l)));
      if (agree) {
        J = L.map((l, i) => (l + R[i]) / 2);
        limit = true;
      }
    }
    for (let k = symbolic; k <= N; k++) c[k] = J[k];
  }
  return { c, symbolic, lastTreeSize, limit };
}

/** Pₙ(x) = ∑ₖ₌₀ⁿ cₖ (x − a)ᵏ by Horner’s rule. */
export function taylorEval(c: ArrayLike<number>, a: number, n: number, x: number): number {
  const t = x - a;
  let s = 0;
  for (let k = Math.min(n, c.length - 1); k >= 0; k--) s = s * t + c[k];
  return s;
}

/** Pₙ(z) at a complex point z = re + i·im, by Horner’s rule. */
export function taylorEvalComplex(c: ArrayLike<number>, a: number, n: number, re: number, im: number): [number, number] {
  const tr = re - a;
  const ti = im;
  let sr = 0;
  let si = 0;
  for (let k = Math.min(n, c.length - 1); k >= 0; k--) {
    const r = sr * tr - si * ti + c[k];
    si = sr * ti + si * tr;
    sr = r;
  }
  return [sr, si];
}

// --------------------------------------------- radius of convergence presets

export interface RadiusPreset {
  id: string;
  label: string;
  /** the real formula, for the parser */
  src: string;
  /** f on the complex plane (principal branch) */
  complex: (z: C.Complex) => C.Complex;
  /** the singularities nearest the real interval we look at */
  singularities: (a: number) => C.Complex[];
  /** the allowed range of the centre a */
  aRange: [number, number];
  /** the real-axis plotting box */
  yRange: [number, number];
  /** a sentence on what blocks the series */
  why: string;
}

const ONE: C.Complex = { re: 1, im: 0 };

export const RADIUS_PRESETS: RadiusPreset[] = [
  {
    id: 'runge',
    label: '1/(1 + x²)',
    src: '1/(1 + x^2)',
    complex: (z) => C.div(ONE, C.add(ONE, C.mul(z, z))),
    singularities: () => [{ re: 0, im: 1 }, { re: 0, im: -1 }],
    aRange: [-2.5, 2.5],
    yRange: [-0.6, 1.6],
    why: 'poles at ±i, invisible on the real line',
  },
  {
    id: 'geometric',
    label: '1/(1 − x)',
    src: '1/(1 - x)',
    complex: (z) => C.div(ONE, C.sub(ONE, z)),
    singularities: () => [{ re: 1, im: 0 }],
    aRange: [-2.5, 0.8],
    yRange: [-3, 5],
    why: 'a pole at x = 1',
  },
  {
    id: 'log',
    label: 'ln(1 + x)',
    src: 'ln(1 + x)',
    complex: (z) => C.log(C.add(ONE, z)),
    singularities: () => [{ re: -1, im: 0 }],
    aRange: [-0.8, 2.5],
    yRange: [-3, 2.5],
    why: 'a branch point at x = −1',
  },
  {
    id: 'tan',
    label: 'tan x',
    src: 'tan(x)',
    complex: (z) => runStep('tan', z),
    singularities: (a) => {
      const k = Math.round(a / Math.PI);
      return [-2, -1, 0, 1].map((j) => ({ re: (k + j) * Math.PI + Math.PI / 2, im: 0 }));
    },
    aRange: [-1.4, 1.4],
    yRange: [-4, 4],
    why: 'poles at odd multiples of π/2',
  },
  {
    id: 'exp',
    label: 'eˣ',
    src: 'e^x',
    complex: (z) => C.exp(z),
    singularities: () => [],
    aRange: [-2.5, 2.5],
    yRange: [-1, 8],
    why: 'no singularities at all',
  },
];

/** Distance from a to the nearest singularity, and which one it is (Infinity / null if none). */
export function radiusOfConvergence(p: RadiusPreset, a: number): { R: number; nearest: C.Complex | null } {
  let R = Infinity;
  let nearest: C.Complex | null = null;
  for (const s of p.singularities(a)) {
    const d = Math.hypot(s.re - a, s.im);
    if (d < R - 1e-12) {
      R = d;
      nearest = s;
    }
  }
  return { R, nearest };
}

/** The ratio-test estimate |cₖ/cₖ₊₁| from the last few nonzero coefficient pairs (root test fallback). */
export function radiusFromCoefficients(c: ArrayLike<number>): number {
  // cₖ^(−1/k) over the top half of the coefficients, ignoring zeros
  const N = c.length - 1;
  let best = NaN;
  for (let k = N; k >= Math.floor(N / 2) && k >= 1; k--) {
    const v = Math.abs(c[k]);
    if (v > 0 && Number.isFinite(v)) {
      best = v ** (-1 / k);
      break;
    }
  }
  return best;
}

// ----------------------------------------------------------- Euler’s formula

/**
 * Partial sums S₀ … Sₙ of e^(iθ) = ∑ (iθ)ᵏ/k!, as points of the complex plane.
 * Each term is the last one turned a quarter turn and scaled by θ/k.
 */
export function eulerPartialSums(theta: number, n: number): [number, number][] {
  const out: [number, number][] = [];
  let tr = 1;
  let ti = 0;
  let sr = 0;
  let si = 0;
  for (let k = 0; k <= n; k++) {
    if (k > 0) {
      // multiply the term by iθ/k
      const r = (-ti * theta) / k;
      ti = (tr * theta) / k;
      tr = r;
    }
    sr += tr;
    si += ti;
    out.push([sr, si]);
  }
  return out;
}
