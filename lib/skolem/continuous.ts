/**
 * The continuous Skolem problem: zeros of real exponential polynomials.
 *
 * A linear differential equation with integer coefficients,
 *   f⁽ᵏ⁾ = a₁f⁽ᵏ⁻¹⁾ + … + a_k·f,
 * with integer initial values f(0), f′(0), …, f⁽ᵏ⁻¹⁾(0), has the solution
 *   f(t) = Σᵢ Pᵢ(t)·e^(λᵢt),
 * where the λᵢ are the roots of xᵏ − a₁xᵏ⁻¹ − … − a_k (the same characteristic polynomial as the
 * recurrence with those coefficients) and deg Pᵢ is less than the multiplicity of λᵢ. The continuous
 * Skolem problem asks whether f has a zero for t ≥ 0 (or in a bounded interval [0, T]).
 *
 * Numerically, a sign change between two samples proves a zero (f is continuous), and bisection
 * pins it down. What sampling cannot settle is a point where f comes close to 0 without changing
 * sign: it may touch 0 exactly (a double zero) or miss by a tiny margin. Chonev, Ouaknine and Worrell
 * (ICALP 2016) decide the bounded-time problem assuming Schanuel’s conjecture, which is what rules
 * out a hidden exact touch; this file flags those places instead of deciding them.
 *
 * Also: sampling f at times nh gives a linear recurrence whose roots are e^(λh).
 */
import { type Complex, C, cabs, cadd, cmul, cscale, csolve, csub } from './complex';
import { charPoly } from './recurrence';
import { type Root, polyRoots } from './roots';

interface ExpTerm {
  root: Root;
  /** Coefficients of Pᵢ(t) = c₀ + c₁t + …, complex. */
  poly: Complex[];
}

export interface ExpPoly {
  coeffs: number[];
  init: number[];
  terms: ExpTerm[];
  /** The largest real part among the roots: f(t)·e^(−σt) grows at most polynomially. */
  sigma: number;
  /** All initial values zero: f ≡ 0. */
  zero: boolean;
}

const cexp = (z: Complex): Complex => {
  const m = Math.exp(z.re);
  return C(m * Math.cos(z.im), m * Math.sin(z.im));
};

/** The falling factorial m!/(m − j)!. */
function falling(m: number, j: number): number {
  let out = 1;
  for (let i = 0; i < j; i++) out *= m - i;
  return out;
}

/** Solve the ODE’s initial-value problem. Returns null if the system is singular (it should not be). */
export function expPolyFromODE(coeffs: readonly number[], init: readonly number[]): ExpPoly | null {
  const k = coeffs.length;
  if (k === 0 || init.length !== k) return null;
  const roots = polyRoots(charPoly(coeffs.map((c) => BigInt(Math.round(c)))));
  const cols: { r: number; j: number }[] = [];
  roots.forEach((root, r) => {
    for (let j = 0; j < root.multiplicity; j++) cols.push({ r, j });
  });
  // dᵐ/dtᵐ [tʲ e^(λt)] at t = 0 is m!/(m − j)!·λ^(m−j) for m ≥ j, else 0.
  const A: Complex[][] = [];
  for (let m = 0; m < k; m++) {
    A.push(
      cols.map(({ r, j }) => {
        if (m < j) return C(0);
        let pw = C(1);
        for (let i = 0; i < m - j; i++) pw = cmul(pw, roots[r].z);
        return cscale(pw, falling(m, j));
      })
    );
  }
  let x: Complex[];
  try {
    x = csolve(A, init.map((v) => C(v)));
  } catch {
    return null;
  }
  if (x.some((z) => !Number.isFinite(z.re) || !Number.isFinite(z.im))) return null;
  const all: ExpTerm[] = roots.map((root) => ({ root, poly: [] }));
  cols.forEach(({ r }, idx) => all[r].poly.push(x[idx]));
  // A root whose coefficients are rounding noise (the initial values do not excite it) is dropped,
  // or its e^(λt) would set the growth rate σ and swamp the real solution.
  const biggest = Math.max(...x.map(cabs), 0);
  const terms = all.filter((t) => t.poly.some((c) => cabs(c) > 1e-11 * biggest));
  const sigma = terms.length ? Math.max(...terms.map((t) => t.root.z.re)) : 0;
  return { coeffs: [...coeffs], init: [...init], terms, sigma, zero: init.every((v) => v === 0) };
}

/**
 * g(t) = f(t)·e^(−σt) and g′(t), real parts. g has the same zeros as f and stays finite where f
 * itself would overflow.
 */
export function evalScaled(f: ExpPoly, t: number): { g: number; dg: number } {
  let g = C(0);
  let dg = C(0);
  for (const term of f.terms) {
    const lam = term.root.z;
    const e = cexp(C((lam.re - f.sigma) * t, lam.im * t));
    // P(t) and P′(t) by Horner.
    let P = C(0);
    let dP = C(0);
    for (let j = term.poly.length - 1; j >= 0; j--) {
      dP = cadd(cscale(dP, t), P);
      P = cadd(cscale(P, t), term.poly[j]);
    }
    g = cadd(g, cmul(P, e));
    // d/dt [P e^((λ−σ)t)] = (P′ + (λ − σ)P) e^((λ−σ)t)
    dg = cadd(dg, cmul(cadd(dP, cmul(csub(lam, C(f.sigma)), P)), e));
  }
  return { g: g.re, dg: dg.re };
}

/** f(t) itself (may be ±Infinity for large t and growing f). */
export function evalExpPoly(f: ExpPoly, t: number): number {
  const { g } = evalScaled(f, t);
  const s = Math.exp(f.sigma * t);
  return g * s;
}

export interface ZeroReport {
  /** Zeros located by a sign change and bisection (certainly zeros of f, up to the bisection width). */
  zeros: number[];
  /** Places where |g| dips to a local minimum close to 0 without a sign change: touch or near miss. */
  nearTouches: { t: number; value: number; relative: number }[];
  /** Sample points, for drawing: [t, g(t)]. */
  samples: [number, number][];
  /** max |g| over the samples, the scale for “close to 0”. */
  scale: number;
  identicallyZero: boolean;
}

function bisect(fn: (t: number) => number, a: number, b: number, fa: number): number {
  let lo = a;
  let hi = b;
  let flo = fa;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    const fm = fn(mid);
    if (fm === 0) return mid;
    if ((fm < 0) === (flo < 0)) {
      lo = mid;
      flo = fm;
    } else hi = mid;
    if (hi - lo < 1e-14 * Math.max(1, Math.abs(lo))) break;
  }
  return (lo + hi) / 2;
}

/**
 * Zeros of f on [0, T] by sampling at `n` points, bisection on each sign change, and a scan of
 * g′ for minima of |g| that come within `touchTol`·scale of 0 without a sign change.
 */
export function findZeros(f: ExpPoly, T: number, { n = 3000, touchTol = 2e-3 }: { n?: number; touchTol?: number } = {}): ZeroReport {
  const TT = Math.max(1e-6, Math.min(1e4, Number.isFinite(T) ? T : 1));
  const N = Math.max(50, Math.min(50000, Math.floor(n)));
  if (f.zero) return { zeros: [], nearTouches: [], samples: [[0, 0], [TT, 0]], scale: 0, identicallyZero: true };
  const g = (t: number) => evalScaled(f, t).g;
  const dg = (t: number) => evalScaled(f, t).dg;
  const samples: [number, number][] = [];
  const dsamples: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = (TT * i) / N;
    const v = evalScaled(f, t);
    samples.push([t, v.g]);
    dsamples.push(v.dg);
  }
  let scale = 0;
  for (const [, v] of samples) if (Number.isFinite(v)) scale = Math.max(scale, Math.abs(v));
  const zeros: number[] = [];
  const nearTouches: { t: number; value: number; relative: number }[] = [];
  const exactTol = 1e-13 * Math.max(scale, 1e-300);
  for (let i = 0; i <= N; i++) {
    const [t, v] = samples[i];
    if (Math.abs(v) <= exactTol) {
      // Samples on a zero (to rounding). A zero of high multiplicity, such as t⁴ at 0, leaves a run
      // of tiny samples: record the run once, at its smallest sample, and skip sign tests across it.
      let best = i;
      while (i < N && Math.abs(samples[i + 1][1]) <= exactTol) {
        i++;
        if (Math.abs(samples[i][1]) < Math.abs(samples[best][1])) best = i;
      }
      zeros.push(samples[best][0]);
      continue;
    }
    if (i < N) {
      const [t1, v1] = samples[i + 1];
      if (Math.abs(v1) > exactTol && (v < 0) !== (v1 < 0)) zeros.push(bisect(g, t, t1, v));
    }
  }
  // Minima of |g|: g′ changes sign while g keeps its sign.
  for (let i = 0; i < N; i++) {
    const [t0, v0] = samples[i];
    const [t1, v1] = samples[i + 1];
    const d0 = dsamples[i];
    const d1 = dsamples[i + 1];
    if ((v0 < 0) !== (v1 < 0)) continue;
    if (!((d0 < 0) !== (d1 < 0))) continue;
    // A minimum of |g| needs g′ to point towards 0 and then away.
    const towards = v0 > 0 ? d0 < 0 && d1 > 0 : d0 > 0 && d1 < 0;
    if (!towards) continue;
    const tc = bisect(dg, t0, t1, d0);
    const value = g(tc);
    const relative = scale > 0 ? Math.abs(value) / scale : 0;
    if (relative <= touchTol && !zeros.some((z) => Math.abs(z - tc) < (2 * TT) / N)) {
      nearTouches.push({ t: tc, value, relative });
    }
  }
  return { zeros, nearTouches, samples, scale, identicallyZero: false };
}

export interface ContinuousExample {
  id: string;
  label: string;
  coeffs: number[];
  init: number[];
  formula: string;
  note: string;
}

/** Presets; each formula is checked against the ODE solution in the tests. */
export const CONTINUOUS_EXAMPLES: readonly ContinuousExample[] = [
  {
    id: 'sine',
    label: 'sin t',
    coeffs: [0, -1],
    init: [0, 1],
    formula: 'f(t) = sin t',
    note: 'Roots ±i. A zero every π, for ever: in unbounded time, infinitely many.',
  },
  {
    id: 'damped',
    label: 'Damped',
    coeffs: [-2, -5],
    init: [1, 0],
    formula: 'f(t) = e^(−t)(cos 2t + ½ sin 2t)',
    note: 'Roots −1 ± 2i. Infinitely many zeros, but the oscillation shrinks like e^(−t).',
  },
  {
    id: 'dominant',
    label: 'eᵗ − 2 cos t',
    coeffs: [1, -1, 1],
    init: [-1, 1, 3],
    formula: 'f(t) = eᵗ − 2 cos t',
    note: 'Roots 1 and ±i. The real root dominates, so after one early zero there are no more.',
  },
  {
    id: 'touch',
    label: '1 − cos t',
    coeffs: [0, -1, 0],
    init: [0, 0, 1],
    formula: 'f(t) = 1 − cos t',
    note: 'Roots 0 and ±i. Every zero is a double zero: f touches 0 at 2πk and never changes sign.',
  },
  {
    id: 'two-frequencies',
    label: '2 − cos t − cos √2t',
    coeffs: [0, -3, 0, -2, 0],
    init: [0, 0, 3, 0, -5],
    formula: 'f(t) = 2 − cos t − cos(√2·t)',
    note: 'Zero only at t = 0, since cos t = cos √2t = 1 would make √2 rational. But f comes arbitrarily close to 0 again and again.',
  },
];

/* ------------------------------------------------------------------ */
/* Sampling at whole-number times                                      */
/* ------------------------------------------------------------------ */

export interface SampledRecurrence {
  h: number;
  /** The roots μ = e^(λh), with multiplicities. */
  roots: { z: Complex; multiplicity: number; modulus: number }[];
  /** Real coefficients b₁…b_k of u(n + k) = b₁u(n + k − 1) + … + b_k·u(n), u(n) = f(nh). */
  coeffs: number[];
}

/** Sampling f at t = nh gives u(n) = Σ Pᵢ(nh)·(e^(λᵢh))ⁿ: a linear recurrence with roots e^(λᵢh). */
export function sampledRecurrence(f: ExpPoly, h: number): SampledRecurrence {
  const roots = f.terms.map((t) => {
    const z = cexp(cscale(t.root.z, h));
    return { z, multiplicity: t.root.multiplicity, modulus: cabs(z) };
  });
  // ∏ (x − μ)^m, coefficients constant term first.
  let poly: Complex[] = [C(1)];
  for (const r of roots) {
    for (let i = 0; i < r.multiplicity; i++) {
      const next: Complex[] = new Array(poly.length + 1).fill(C(0));
      poly.forEach((c, j) => {
        next[j + 1] = cadd(next[j + 1], c);
        next[j] = csub(next[j], cmul(c, r.z));
      });
      poly = next;
    }
  }
  const k = poly.length - 1;
  // xᵏ − b₁xᵏ⁻¹ − … − b_k: b_i = −poly[k − i].
  const coeffs = Array.from({ length: k }, (_, i) => -poly[k - 1 - i].re);
  return { h, roots, coeffs };
}

export interface SampleComparison {
  /** Zeros of f in [0, T]. */
  zerosOfF: number[];
  /** Sample indices n with a sign change between u(n) and u(n + 1). */
  signChanges: number[];
  /** Zeros of f that fall strictly between two samples of the same sign (two zeros, or a touch). */
  hidden: number[];
  /** Samples equal to 0 up to rounding. */
  sampleZeros: number[];
  samples: [number, number][];
}

/** Compare the zeros of f on [0, T] with what the samples u(n) = f(nh) show. */
export function compareSamples(f: ExpPoly, T: number, h: number): SampleComparison {
  const hh = Math.max(0.05, Math.min(10, h));
  const report = findZeros(f, T, { n: 4000 });
  const count = Math.max(1, Math.min(2000, Math.floor(T / hh)));
  const samples: [number, number][] = [];
  for (let n = 0; n <= count; n++) samples.push([n * hh, evalScaled(f, n * hh).g]);
  const tol = 1e-12 * Math.max(report.scale, 1e-300);
  const sampleZeros: number[] = [];
  const signChanges: number[] = [];
  samples.forEach(([, v], n) => {
    if (Math.abs(v) <= tol) sampleZeros.push(n);
  });
  for (let n = 0; n < count; n++) {
    const a = samples[n][1];
    const b = samples[n + 1][1];
    if (Math.abs(a) > tol && Math.abs(b) > tol && (a < 0) !== (b < 0)) signChanges.push(n);
  }
  const hidden = report.zeros.filter((z) => {
    const n = Math.floor(z / hh);
    if (n >= count) return false;
    const a = samples[n][1];
    const b = samples[n + 1][1];
    if (Math.abs(a) <= tol || Math.abs(b) <= tol) return false;
    return (a < 0) === (b < 0);
  });
  return { zerosOfF: report.zeros, signChanges, hidden, sampleZeros, samples };
}
