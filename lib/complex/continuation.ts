/** Analytic continuation: chains of discs, the gamma function step by step, zeta from its alternating cousin, and a series that cannot be continued. */
import { abs, add, cx, div, exp, isFinite2, mul, neg, scale, sub, TAU, ZERO, type Complex } from './arithmetic';
import { integrateReal } from './contour';
import { runStep, type Formula, type Step } from './formula';
import { radiusFromCoefficients, sumSeries, taylor } from './series';

/** Steps with a choice of value, and the choices nearest to a wanted one. */
function nearestValue(op: Step['op'], principal: Complex, wanted: Complex): Complex {
  const shift = (v: Complex, period: number) => cx(v.re + period * Math.round((wanted.re - v.re) / period), v.im);
  const closer = (a: Complex, b: Complex) => (abs(sub(a, wanted)) <= abs(sub(b, wanted)) ? a : b);
  switch (op) {
    case 'log':
      return cx(principal.re, principal.im + TAU * Math.round((wanted.im - principal.im) / TAU));
    case 'sqrt':
      return closer(principal, neg(principal));
    case 'atan':
      return shift(principal, Math.PI);
    case 'asin':
      return closer(shift(principal, TAU), shift(sub(cx(Math.PI), principal), TAU));
    case 'acos':
      return closer(shift(principal, TAU), shift(neg(principal), TAU));
    default:
      return principal;
  }
}

/**
 * Follows a formula along a path by continuity. Every logarithm, root and inverse function inside
 * it takes, at each new point, the value nearest to the one it had, instead of the principal value.
 */
export class Follower {
  private values: Complex[] | null = null;
  constructor(readonly f: Formula) {}

  /** Move to z, which should be close to the last point, and return the followed value of f there. */
  moveTo(z: Complex): Complex {
    const { steps } = this.f.program;
    const next: Complex[] = [];
    steps.forEach((s, k) => {
      const plain = 'b' in s
        ? runStep(s.op, next[s.a], next[s.b])
        : 'a' in s
          ? runStep(s.op, next[s.a])
          : s.op === 'z' ? z : s.op === 'const' ? s.value : ZERO;
      next.push(this.values ? nearestValue(s.op, plain, this.values[k]) : plain);
    });
    this.values = next;
    return next[next.length - 1];
  }

  /** The value of every step where the follower stands: the branch, for `taylor`. */
  get branches(): Complex[] | undefined {
    return this.values ?? undefined;
  }
}

/** Points along a path no farther apart than `gap`. */
export function densify(path: readonly Complex[], gap: number): Complex[] {
  const out = [path[0]];
  for (let k = 1; k < path.length; k++) {
    const d = sub(path[k], path[k - 1]);
    const n = Math.max(1, Math.min(2000, Math.ceil(abs(d) / gap)));
    for (let j = 1; j <= n; j++) out.push(add(path[k - 1], scale(d, j / n)));
  }
  return out;
}

/** The running value of f along a path, by continuity. */
export function followPath(f: Formula, path: readonly Complex[]): Complex[] {
  const follower = new Follower(f);
  return path.map((z) => follower.moveTo(z));
}

export interface Disc {
  centre: Complex;
  radius: number;
  coefficients: Complex[];
  /** Largest difference between this series and the one before it, at points both discs contain. */
  mismatch: number;
}

export interface Chain {
  discs: Disc[];
  /** True when the discs shrank to nothing before the end of the path: it runs into a singularity. */
  stuck: boolean;
}

/**
 * A chain of power series along a path, each centred inside the disc before it. In principle each
 * series determines the next. Doing it that way in ordinary arithmetic loses most of the digits at
 * every step, so each series is computed afresh from the formula, on the branch reached by
 * continuity, and `mismatch` reports how well it agrees with its predecessor where they overlap.
 */
export function chainOfDiscs(f: Formula, path: readonly Complex[], { stride = 0.55, terms = 64, maxDiscs = 60 }: { stride?: number; terms?: number; maxDiscs?: number } = {}): Chain {
  const follower = new Follower(f);
  const discs: Disc[] = [];
  const plant = (z: Complex): boolean => {
    follower.moveTo(z);
    const coefficients = taylor(f, z, terms, [], follower.branches);
    if (!coefficients) return false;
    const radius = Math.min(50, radiusFromCoefficients(coefficients));
    const before = discs[discs.length - 1];
    let mismatch = 0;
    if (before) {
      const m = scale(add(before.centre, z), 0.5);
      const reach = 0.12 * Math.min(before.radius, radius);
      for (const p of [m, cx(m.re + reach, m.im), cx(m.re, m.im + reach)]) mismatch = Math.max(mismatch, abs(sub(sumSeries(before.coefficients, before.centre, p), sumSeries(coefficients, z, p))));
    }
    discs.push({ centre: z, radius, coefficients, mismatch });
    return radius > 2e-3;
  };
  const points = densify(path, 0.01 * Math.max(1e-6, Math.max(...path.map(abs), 0.1)));
  if (!plant(points[0])) return { discs, stuck: true };
  for (let k = 1; k < points.length; k++) {
    const last = discs[discs.length - 1];
    const next = points[k];
    if (abs(sub(next, last.centre)) > stride * last.radius || k === points.length - 1) {
      if (discs.length >= maxDiscs) return { discs, stuck: true };
      // step back to the last point still inside the stride, unless that is where we stand
      const z = k > 1 && abs(sub(points[k - 1], last.centre)) > 0.02 * last.radius && k < points.length - 1 ? points[k - 1] : next;
      if (abs(sub(z, last.centre)) >= 0.98 * last.radius || !plant(z)) return { discs, stuck: true };
    } else follower.moveTo(next);
  }
  return { discs, stuck: false };
}

/** The value a chain gives at the end of its path. */
export const chainValue = (chain: Chain): Complex => chain.discs[chain.discs.length - 1].coefficients[0];

/** Γ(z) = ∫₀^∞ t^(z−1) e^(−t) dt for Re z > 0, integrated numerically after t = e^u. */
export function gammaIntegral(z: Complex): { value: Complex; error: number } {
  const g = (u: number) => exp(cx(z.re * u - Math.exp(u), z.im * u));
  const low = -36 / Math.max(z.re, 0.02);
  const r = integrateReal(g, low, 5.5, 1e-11);
  return { value: r.value, error: r.error };
}

/** Γ(z) to the left of the line Re z = 0 from values to its right: divide Γ(z + n) by z(z + 1)…(z + n − 1). */
export function gammaByRecurrence(z: Complex): { value: Complex; from: Complex; divisors: Complex[] } {
  const divisors: Complex[] = [];
  let w = z;
  while (w.re < 0.5) {
    divisors.push(w);
    w = cx(w.re + 1, w.im);
  }
  const value = divisors.reduce((v, d) => div(v, d), gammaIntegral(w).value);
  return { value, from: w, divisors };
}

const power = (n: number, s: Complex): Complex => exp(scale(s, -Math.log(n)));

/** The first `n` partial sums of Σ k^(−s), or of the alternating 1 − 2^(−s) + 3^(−s) − … */
export function dirichletSums(s: Complex, n: number, alternating: boolean): Complex[] {
  const out: Complex[] = [];
  let sum = ZERO;
  for (let k = 1; k <= n; k++) {
    sum = add(sum, scale(power(k, s), alternating && k % 2 === 0 ? -1 : 1));
    out.push(sum);
  }
  return out;
}

/** The alternating series summed by Borwein's method, which converges for every s that we use. */
export function eta(s: Complex, n = 40): Complex {
  let term = 1 / n;
  let partial = term;
  const d = [partial];
  for (let k = 1; k <= n; k++) {
    // terms (n + k − 1)! 4^k / ((n − k)! (2k)!)
    term *= ((n + k - 1) * (n - k + 1) * 4) / ((2 * k - 1) * (2 * k));
    partial += term;
    d.push(partial);
  }
  let sum = ZERO;
  for (let k = 0; k < n; k++) sum = add(sum, scale(power(k + 1, s), ((k % 2 ? -1 : 1) * (d[k] - d[n])) / -d[n]));
  return sum;
}

/** ζ(s) = η(s)/(1 − 2^(1−s)). */
export function zetaFromEta(s: Complex): Complex {
  return div(eta(s), sub(cx(1), power(2, sub(s, cx(1)))));
}

/** Σ z^(2ⁿ) for |z| < 1: every point of the unit circle is singular (Weierstrass and Hadamard's gap theorem). */
export function lacunary(z: Complex, terms = 60): Complex {
  let w = z;
  let sum = ZERO;
  for (let k = 0; k < terms; k++) {
    sum = add(sum, w);
    w = mul(w, w);
    if (abs(w) < 1e-17) break;
  }
  return isFinite2(sum) ? sum : cx(NaN, NaN);
}
