/**
 * Counting the zeros of zeta without finding them.
 *
 * Sign changes of Z(t) find zeros on the critical line; they say nothing about
 * zeros elsewhere in the strip. This file holds the second, independent counts
 * that close the gap:
 *  - the image of a closed contour under ζ or ξ and its winding number about
 *    0, followed by adaptive subdivision (the argument principle);
 *  - S(T) = (1/π) arg ζ(½ + iT), from the zeros and directly from ζ along the
 *    path 2 → 2 + iT → ½ + iT, and the count N(T) = θ(T)/π + 1 + S(T);
 *  - Backlund's method: the same count from sign changes of Re ζ on the path;
 *  - Turing's method: N(T) from values of Z at Gram points near T alone, using
 *    an explicit bound for the integral of S;
 *  - a "verify up to T" routine that runs the count on the line against the
 *    counts in the strip and returns a structured report.
 *
 * All of it is double-precision arithmetic. Nothing here is a proof: a rigorous
 * verification replaces every number by an interval certain to contain it.
 */
import { Complex, cmul } from './complex';
import { findRoot, integrate } from './numerics';
import { fastZ } from './riemann-siegel';
import { gramPoint, meanZeroSpacing, theta, xi, zeroCountSmooth, zeta, zetaZerosUpTo } from './zeta';

const TWO_PI = 2 * Math.PI;

/** The difference of two angles, brought into (−π, π]. */
function wrapAngle(d: number): number {
  let x = d % TWO_PI;
  if (x > Math.PI) x -= TWO_PI;
  else if (x <= -Math.PI) x += TWO_PI;
  return x;
}

// --- Contours and winding numbers -----------------------------------------------------

/** A closed curve in the s-plane, traversed once anticlockwise as u runs from 0 to 1. */
export interface Contour {
  at: (u: number) => Complex;
  /** Parameters of corners, which the tracer always samples. */
  breaks: number[];
  /** Whether a point lies strictly inside. */
  contains: (s: Complex) => boolean;
  /** The least and greatest imaginary parts on the curve. */
  tRange: [number, number];
}

export interface Rectangle {
  sigmaMin: number;
  sigmaMax: number;
  tMin: number;
  tMax: number;
}

/** The boundary of a rectangle, starting at its lower right corner and going up the right edge. */
export function rectangleContour({ sigmaMin, sigmaMax, tMin, tMax }: Rectangle): Contour {
  const w = sigmaMax - sigmaMin;
  const h = tMax - tMin;
  const perimeter = 2 * (w + h);
  return {
    at: (u) => {
      const d = (((u % 1) + 1) % 1) * perimeter;
      if (d <= h) return { re: sigmaMax, im: tMin + d };
      if (d <= h + w) return { re: sigmaMax - (d - h), im: tMax };
      if (d <= 2 * h + w) return { re: sigmaMin, im: tMax - (d - h - w) };
      return { re: sigmaMin + (d - 2 * h - w), im: tMin };
    },
    breaks: [h / perimeter, (h + w) / perimeter, (2 * h + w) / perimeter],
    contains: (s) => s.re > sigmaMin && s.re < sigmaMax && s.im > tMin && s.im < tMax,
    tRange: [tMin, tMax],
  };
}

/** An ellipse with semi-axes a (in σ) and b (in t); a circle when they are equal. */
export function ellipseContour(centre: Complex, a: number, b = a): Contour {
  return {
    at: (u) => ({ re: centre.re + a * Math.cos(TWO_PI * u), im: centre.im + b * Math.sin(TWO_PI * u) }),
    breaks: [],
    contains: (s) => ((s.re - centre.re) / a) ** 2 + ((s.im - centre.im) / b) ** 2 < 1,
    tRange: [centre.im - b, centre.im + b],
  };
}

export interface ArgumentTrace {
  /** Parameters of the sample points, increasing from 0 to 1. */
  u: number[];
  /** The sample points on the path. */
  s: Complex[];
  /** The values of the function there. */
  w: Complex[];
  /** The argument of the value, followed continuously from 0 at the first point (radians). */
  arg: number[];
  /** The total change of argument along the path. */
  total: number;
  /** The total in turns, rounded to the nearest whole number. */
  winding: number;
  /** How far the total in turns is from that whole number (zero for a closed curve, up to rounding). */
  residual: number;
  /** Values of the function computed. */
  evaluations: number;
  /** Steps the subdivision could not make safe (a zero or pole on, or very near, the path). */
  unresolved: number;
}

export interface TraceOptions {
  /** Sample points to begin with. */
  initial?: number;
  /** The largest change of argument allowed between neighbouring samples. */
  maxStep?: number;
  /** The largest change of ln |f| allowed between neighbouring samples. */
  maxLogStep?: number;
  /** Parameters that must be sampled (corners). */
  breaks?: number[];
  maxEvaluations?: number;
}

/**
 * Follow the argument of f along a path u ↦ s(u), 0 ≤ u ≤ 1. Any stretch on
 * which the argument turns by more than `maxStep`, or the size changes by more
 * than a factor e^`maxLogStep`, is halved until neither happens, so the
 * principal value of each small step is the true change and the steps can be
 * added up. This is safe as long as the path keeps clear of zeros and poles;
 * steps that cannot be made small are reported in `unresolved`.
 */
export function traceArgument(
  f: (s: Complex) => Complex,
  at: (u: number) => Complex,
  { initial = 48, maxStep = Math.PI / 8, maxLogStep = 1, breaks = [], maxEvaluations = 20000 }: TraceOptions = {},
): ArgumentTrace {
  interface Node {
    u: number;
    s: Complex;
    w: Complex;
    phase: number;
    size: number;
  }
  let evaluations = 0;
  const node = (u: number): Node => {
    const s = at(u);
    const w = f(s);
    evaluations++;
    return { u, s, w, phase: Math.atan2(w.im, w.re), size: Math.log(Math.hypot(w.re, w.im)) };
  };
  const start: number[] = [];
  for (let i = 0; i <= initial; i++) start.push(i / initial);
  for (const b of breaks) if (b > 0 && b < 1) start.push(b);
  start.sort((x, y) => x - y);
  const stack: Node[] = [];
  for (let i = start.length - 1; i >= 1; i--) {
    if (start[i] - start[i - 1] > 1e-12) stack.push(node(start[i]));
  }
  const first = node(0);
  const out: ArgumentTrace = {
    u: [0],
    s: [first.s],
    w: [first.w],
    arg: [0],
    total: 0,
    winding: 0,
    residual: 0,
    evaluations: 0,
    unresolved: 0,
  };
  let prev = first;
  let total = 0;
  while (stack.length) {
    const next = stack[stack.length - 1];
    const turn = wrapAngle(next.phase - prev.phase);
    const safe = Math.abs(turn) <= maxStep && Math.abs(next.size - prev.size) <= maxLogStep;
    const gap = next.u - prev.u;
    if (!safe && gap > 1e-9 && evaluations < maxEvaluations) {
      stack.push(node(prev.u + gap / 2));
      continue;
    }
    if (!(Math.abs(turn) <= Math.max(maxStep, Math.PI / 2))) out.unresolved++;
    stack.pop();
    if (Number.isFinite(turn)) total += turn;
    out.u.push(next.u);
    out.s.push(next.s);
    out.w.push(next.w);
    out.arg.push(total);
    prev = next;
  }
  out.total = total;
  // Adding 0 turns a rounded −0 into 0.
  out.winding = Math.round(total / TWO_PI) + 0;
  out.residual = total / TWO_PI - out.winding;
  out.evaluations = evaluations;
  return out;
}

/**
 * The winding number about 0 of the image of a closed contour under f: by the
 * argument principle, the number of zeros of f inside minus the number of
 * poles, each counted with its multiplicity.
 */
export function windingNumber(f: (s: Complex) => Complex, contour: Contour, options: TraceOptions = {}): ArgumentTrace {
  return traceArgument(f, contour.at, { ...options, breaks: contour.breaks });
}

/**
 * A polynomial that vanishes at ρ = β + iγ and at the three points the
 * symmetries of ξ would force on a zero off the line: the conjugate of ρ,
 * 1 − ρ and its conjugate. Multiplying ξ by it plants a hypothetical quartet
 * of zeros. On the critical line the polynomial is real and positive, so the
 * product has exactly the sign changes that ξ has: the planted zeros are
 * invisible to a search for sign changes.
 */
export function plantedQuartet(rho: Complex): (s: Complex) => Complex {
  const roots: Complex[] = [
    rho,
    { re: rho.re, im: -rho.im },
    { re: 1 - rho.re, im: rho.im },
    { re: 1 - rho.re, im: -rho.im },
  ];
  const scale = (rho.re * rho.re + rho.im * rho.im) ** 2;
  return (s) => {
    let p: Complex = { re: 1 / scale, im: 0 };
    for (const r of roots) p = cmul(p, { re: s.re - r.re, im: s.im - r.im });
    return p;
  };
}

export type CountedFunction = 'xi' | 'zeta';

/** ξ or ζ, optionally with a hypothetical quartet of zeros planted off the line. */
export function countedFunction(kind: CountedFunction, planted?: Complex): (s: Complex) => Complex {
  const base = kind === 'xi' ? xi : zeta;
  if (!planted) return base;
  const extra = plantedQuartet(planted);
  return (s) => cmul(base(s), extra(s));
}

export interface KnownInside {
  /** Heights (signed) of the zeros found on the critical line that lie inside the contour. */
  lineZeros: number[];
  /** Trivial zeros −2, −4, … of ζ inside (always empty for ξ). */
  trivialZeros: number[];
  /** Whether the pole of ζ at s = 1 is inside (always false for ξ). */
  pole: boolean;
  /** Zeros minus poles: what the winding number should be if there is nothing else inside. */
  expected: number;
}

/**
 * What is already known to lie inside a contour: the zeros found on the
 * critical line by sign changes (and their mirror images below the real axis),
 * and for ζ its trivial zeros and its pole.
 */
export function knownInside(kind: CountedFunction, contour: Contour): KnownInside {
  const reach = Math.max(Math.abs(contour.tRange[0]), Math.abs(contour.tRange[1]));
  const lineZeros: number[] = [];
  for (const gamma of zetaZerosUpTo(reach)) {
    if (contour.contains({ re: 0.5, im: -gamma })) lineZeros.push(-gamma);
    if (contour.contains({ re: 0.5, im: gamma })) lineZeros.push(gamma);
  }
  lineZeros.sort((a, b) => a - b);
  const trivialZeros: number[] = [];
  let pole = false;
  if (kind === 'zeta') {
    for (let x = -2; x >= -40; x -= 2) if (contour.contains({ re: x, im: 0 })) trivialZeros.push(x);
    pole = contour.contains({ re: 1, im: 0 });
  }
  return { lineZeros, trivialZeros, pole, expected: lineZeros.length + trivialZeros.length - (pole ? 1 : 0) };
}

// --- S(T) and the zero-counting formula -----------------------------------------------

/** How many entries of an increasing list are ≤ t. */
export function countUpTo(sorted: ArrayLike<number>, t: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * S(T) from a list of zeros: the number of them up to T, minus the smooth
 * count θ(T)/π + 1. Equal to the true S(T) only if the list is complete.
 */
export function sFromZeros(T: number, zeros: ArrayLike<number> = zetaZerosUpTo(T)): number {
  return countUpTo(zeros, T) - zeroCountSmooth(T);
}

export interface EdgeArgument {
  /** arg ζ(½ + iT), continued from arg ζ(2) = 0 along 2 → 2 + iT → ½ + iT (radians). */
  arg: number;
  /** Values of ζ computed. */
  evaluations: number;
  unresolved: number;
}

/**
 * The argument of ζ(½ + iT) by continuous variation along 2 → 2 + iT → ½ + iT.
 * On the line Re s = 2 nothing needs following: |ζ(2 + it) − 1| ≤ ζ(2) − 1 < 1,
 * so ζ stays in the right half-plane and its argument there is the principal
 * one. Only the top edge, from 2 + iT to ½ + iT, is traced.
 */
export function argZetaAlongEdge(T: number): EdgeArgument {
  const trace = traceArgument(zeta, (u) => ({ re: 2 - 1.5 * u, im: T }), { initial: 12, maxStep: Math.PI / 6 });
  const startValue = trace.w[0];
  return {
    arg: Math.atan2(startValue.im, startValue.re) + trace.total,
    evaluations: trace.evaluations,
    unresolved: trace.unresolved,
  };
}

/** S(T) = (1/π) arg ζ(½ + iT), computed from ζ alone with no knowledge of the zeros. */
export function sDirect(T: number): number {
  return argZetaAlongEdge(T).arg / Math.PI;
}

export interface StripCount {
  /** The number of zeros with 0 < Im ρ ≤ T in the whole critical strip. */
  count: number;
  /** θ(T)/π + 1. */
  smooth: number;
  /** S(T) as this method determined it. */
  s: number;
  /** How far smooth + S is from a whole number: a check on the arithmetic. */
  residual: number;
  /** Values of ζ computed. */
  evaluations: number;
}

/**
 * N(T) by the argument principle. Applied to ξ on the rectangle with corners
 * −1, 2, 2 + iT, −1 + iT, the symmetry of ξ leaves only the quarter of the
 * boundary from 2 to ½ + iT to compute, and there the gamma factor contributes
 * exactly θ(T) + π and ζ contributes π S(T): N(T) = θ(T)/π + 1 + S(T).
 */
export function countByArgumentPrinciple(T: number): StripCount {
  const edge = argZetaAlongEdge(T);
  const smooth = zeroCountSmooth(T);
  const s = edge.arg / Math.PI;
  const count = Math.round(smooth + s);
  return { count, smooth, s, residual: smooth + s - count, evaluations: edge.evaluations };
}

export interface BacklundCount extends StripCount {
  /** Points on the top edge where Re ζ changes sign, with the sign of Im ζ there. */
  crossings: { sigma: number; imSign: number }[];
  /** The whole number k with k − ½ < S(T) < k + ½. */
  halfTurns: number;
}

/**
 * N(T) by Backlund's method (1914): no arguments are followed, only signs
 * read. Re ζ is positive all along Re s = 2. If it has no sign change on the
 * top edge either, the argument of ζ(½ + iT) lies within π/2 of 0, so
 * |S(T)| < ½ and N(T) is the whole number nearest to θ(T)/π + 1. In general
 * each sign change of Re ζ on the edge moves the argument across an odd
 * multiple of π/2, upwards or downwards according to the sign of Im ζ there,
 * and keeping score gives the whole number k with |S(T) − k| < ½.
 */
export function backlundCount(T: number, samples = 96): BacklundCount {
  let evaluations = 0;
  const value = (sigma: number) => {
    evaluations++;
    return zeta({ re: sigma, im: T });
  };
  const crossings: { sigma: number; imSign: number }[] = [];
  let halfTurns = 0;
  let sigma = 2;
  let re = value(sigma).re;
  for (let i = 1; i <= samples; i++) {
    const next = 2 - (1.5 * i) / samples;
    const reNext = value(next).re;
    if (re * reNext < 0) {
      const root = findRoot((x) => value(x).re, next, sigma, 1e-10);
      const imSign = Math.sign(value(root).im);
      crossings.push({ sigma: root, imSign });
      // In the half-plane numbered k the sign of Re ζ is (−1)^k; leaving it through
      // the boundary where Im ζ has that same sign raises k, the other lowers it.
      const here = halfTurns % 2 === 0 ? 1 : -1;
      halfTurns += imSign === here ? 1 : -1;
    }
    sigma = next;
    re = reNext;
  }
  const smooth = zeroCountSmooth(T);
  const count = Math.round(smooth + halfTurns);
  return { count, smooth, s: count - smooth, residual: 0, evaluations, crossings, halfTurns };
}

/** The greatest and least values S takes up to the last zero of a complete list, and where. */
export function sExtremes(zeros: ArrayLike<number>): { max: number; maxAt: number; min: number; minAt: number } {
  let max = 0;
  let maxAt = 0;
  let min = 0;
  let minAt = 0;
  for (let i = 0; i < zeros.length; i++) {
    // S falls between zeros and jumps by one at each: its extremes are at the jumps.
    const smooth = zeroCountSmooth(zeros[i]);
    if (i + 1 - smooth > max) {
      max = i + 1 - smooth;
      maxAt = zeros[i];
    }
    if (i - smooth < min) {
      min = i - smooth;
      minAt = zeros[i];
    }
  }
  return { max, maxAt, min, minAt };
}

/**
 * The standard deviation Selberg's theorem predicts for S(t) at height T:
 * √(ln ln T / 2π²). The theorem is a statement about the limit T → ∞.
 */
export function selbergDeviation(T: number): number {
  return Math.sqrt(Math.log(Math.log(T)) / (2 * Math.PI * Math.PI));
}

export const S_HISTOGRAM = { lo: -2, hi: 2, bins: 48 };

export interface SStatistics {
  /** Samples taken, and the height reached. */
  samples: number;
  reached: number;
  sum: number;
  sumSquares: number;
  /** Counts of samples in equal bins from S_HISTOGRAM.lo to S_HISTOGRAM.hi. */
  bins: number[];
}

export function emptySStatistics(): SStatistics {
  return { samples: 0, reached: 0, sum: 0, sumSquares: 0, bins: new Array<number>(S_HISTOGRAM.bins).fill(0) };
}

/** Sample S(t) from a complete list of zeros at t = from + step, from + 2 step, … ≤ to, and add to the tally. */
export function accumulateS(stats: SStatistics, zeros: ArrayLike<number>, from: number, to: number, step: number): void {
  let index = countUpTo(zeros, from);
  const { lo, hi, bins } = S_HISTOGRAM;
  for (let t = from + step; t <= to + 1e-9; t += step) {
    while (index < zeros.length && zeros[index] <= t) index++;
    const s = index - zeroCountSmooth(t);
    stats.samples++;
    stats.sum += s;
    stats.sumSquares += s * s;
    const bin = Math.floor(((s - lo) / (hi - lo)) * bins);
    if (bin >= 0 && bin < bins) stats.bins[bin]++;
  }
  stats.reached = to;
}

/** Mean and standard deviation of the samples in a tally. */
export function sMoments(stats: SStatistics): { mean: number; deviation: number } {
  if (!stats.samples) return { mean: 0, deviation: 0 };
  const mean = stats.sum / stats.samples;
  return { mean, deviation: Math.sqrt(Math.max(0, stats.sumSquares / stats.samples - mean * mean)) };
}

// --- Turing's method ------------------------------------------------------------------

/**
 * Explicit bounds |∫_{t₁}^{t₂} S(t) dt| ≤ a + b ln t₂, each proved for
 * t₂ > t₁ > 168π. Turing's own constants (1953) rested on arguments with
 * errors; Lehman (1970) repaired the proof and improved them; Trudgian's are
 * Theorem 2.2 of "Improvements to Turing's method", Math. Comp. 80 (2011).
 */
export const TURING_BOUNDS = {
  turing: { a: 2.07, b: 0.128, source: 'Turing, 1953' },
  lehman: { a: 1.7, b: 0.114, source: 'Lehman, 1970' },
  trudgian: { a: 2.067, b: 0.059, source: 'Trudgian, 2011' },
} as const;

export type TuringBoundName = keyof typeof TURING_BOUNDS;

/** The height above which the bounds are proved: 168π ≈ 527.8. */
export const TURING_BOUND_FROM = 168 * Math.PI;

/** a + b ln t₂ for the named bound. */
export function turingBound(t2: number, name: TuringBoundName = 'trudgian'): number {
  const { a, b } = TURING_BOUNDS[name];
  return a + b * Math.log(t2);
}

interface TuringSample {
  /** Gram point number, or null for the sample at T itself and for points added between samples. */
  n: number | null;
  /** True for a point added between two samples to look for sign changes they missed. */
  fill?: boolean;
  /** The Gram point g_n (or T). */
  g: number;
  /** The adjustment: Z was evaluated at t = g + h. */
  h: number;
  t: number;
  z: number;
  /** Whether Z has the sign (−1)ⁿ that a good Gram point has, after adjustment. */
  good: boolean;
}

export interface TuringCount {
  T: number;
  /** The window [t1, t2] of heights used, with t1 < T < t2. */
  t1: number;
  t2: number;
  /** Z at T and at the (adjusted) Gram points in the window, in increasing order of height. */
  samples: TuringSample[];
  /** Intervals between neighbouring samples across which Z changes sign: each holds a zero on the line. */
  changes: [number, number][];
  /** The bound for the integral of S over [T, t2] and over [t1, T]. */
  boundAbove: number;
  boundBelow: number;
  /** N(T) can be no larger than this (from the window above T) … */
  upper: number;
  /** … and no smaller than this (from the window below). */
  lower: number;
  /** The only whole number between them, or null if the window does not decide. */
  count: number | null;
  /** Whether the window lies above 168π, where the bound is a theorem. */
  withinTheorem: boolean;
  /** Values of Z computed. */
  evaluations: number;
  /** Gram points that had to be moved to get the right sign. */
  adjusted: number;
}

/** Z at T and at Gram points in [t1, t2], each bad Gram point moved a little until Z has the sign (−1)ⁿ. */
function turingSamples(T: number, t1: number, t2: number, z: (t: number) => number, fill: number): TuringSample[] {
  const samples: TuringSample[] = [];
  const first = Math.max(-1, Math.ceil(theta(t1) / Math.PI));
  let tDone = false;
  let previous = t1 - 1;
  for (let n = first; ; n++) {
    const g = gramPoint(n);
    if (!tDone && g >= T) {
      samples.push({ n: null, g: T, h: 0, t: T, z: z(T), good: true });
      previous = T;
      tDone = true;
    }
    if (g > t2) break;
    if (g === T || g < t1) continue;
    const want = n % 2 === 0 ? 1 : -1;
    const next = gramPoint(n + 1);
    const gap = next - g;
    // The points on either side that an adjusted Gram point must stay between,
    // without crossing T.
    const floor = Math.max(previous, g < T ? t1 : T);
    const ceiling = Math.min(next, g < T ? T : Infinity);
    let h = 0;
    let value = z(g);
    if (value * want <= 0) {
      search: for (const divisions of [8, 32, 128]) {
        for (let j = 1; j < divisions; j++) {
          for (const sign of [1, -1]) {
            const t = g + (sign * j * gap) / divisions;
            if (t <= floor || t >= ceiling) continue;
            const v = z(t);
            if (v * want > 0) {
              h = t - g;
              value = v;
              break search;
            }
          }
        }
      }
    }
    samples.push({ n, g, h, t: g + h, z: value, good: value * want > 0 });
    previous = g + h;
  }
  if (!tDone) samples.push({ n: null, g: T, h: 0, t: T, z: z(T), good: true });
  samples.sort((a, b) => a.t - b.t);
  if (fill < 2) return samples;
  // Gram points, even adjusted, see at most one sign change per gap. Where Gram's law
  // fails near T a gap can hold two zeros, so look inside every gap as well.
  const filled: TuringSample[] = [samples[0]];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1].t;
    const b = samples[i].t;
    for (let j = 1; j < fill; j++) {
      const t = a + ((b - a) * j) / fill;
      filled.push({ n: null, fill: true, g: t, h: 0, t, z: z(t), good: true });
    }
    filled.push(samples[i]);
  }
  return filled;
}

/**
 * Turing's method, with the window chosen by hand: Z at T and at the Gram
 * points within `halfWidth` of it and, if `fill` is 2 or more, at that many
 * equal steps across each gap between them. Every sign change of Z
 * between neighbouring samples is a zero. Above T that gives a staircase that
 * N(t) − N(T) cannot fall below, hence a lower bound for the integral of S
 * over [T, t2] that grows with N(T); the proved upper bound for that integral
 * caps N(T). Below T the same argument run backwards gives the floor.
 */
export function turingWindow(
  T: number,
  halfWidth: number,
  z: (t: number) => number = fastZ,
  boundName: TuringBoundName = 'trudgian',
  fill = 0,
): TuringCount {
  let evaluations = 0;
  const counted = (t: number) => {
    evaluations++;
    return z(t);
  };
  const t1 = Math.max(10, T - halfWidth);
  const t2 = T + halfWidth;
  const samples = turingSamples(T, t1, t2, counted, fill);
  const changes: [number, number][] = [];
  for (let i = 1; i < samples.length; i++) {
    if (samples[i - 1].z * samples[i].z < 0) changes.push([samples[i - 1].t, samples[i].t]);
  }
  // Above T: N(t) ≥ N(T) + (sign changes completed by t).
  let stairsAbove = 0;
  // Below T: N(t) ≤ N(T) − (sign changes that begin at or after t).
  let stairsBelow = 0;
  for (const [from, to] of changes) {
    if (from >= T) stairsAbove += t2 - to;
    else stairsBelow += from - t1;
  }
  const smooth = (t: number) => theta(t) / Math.PI + 1;
  const smoothAbove = integrate(smooth, T, t2, 400);
  const smoothBelow = integrate(smooth, t1, T, 400);
  const boundAbove = turingBound(t2, boundName);
  const boundBelow = turingBound(T, boundName);
  // ∫_T^{t2} S ≥ N(T)(t2 − T) + stairsAbove − smoothAbove, and it is at most boundAbove.
  const upper = (boundAbove - stairsAbove + smoothAbove) / (t2 - T);
  // ∫_{t1}^T S ≤ N(T)(T − t1) − stairsBelow − smoothBelow, and it is at least −boundBelow.
  const lower = (-boundBelow + stairsBelow + smoothBelow) / (T - t1);
  const count = Math.floor(upper) === Math.ceil(lower) ? Math.floor(upper) : null;
  return {
    T,
    t1,
    t2,
    samples,
    changes,
    boundAbove,
    boundBelow,
    upper,
    lower,
    count,
    withinTheorem: t1 > TURING_BOUND_FROM,
    evaluations,
    adjusted: samples.filter((s) => s.h !== 0).length,
  };
}

/**
 * Windows tried in turn by `turingCount` until one pins N(T) to a single whole
 * number: [half-width, steps across each gap]. Gram points alone settle most
 * heights; where S(T) is large, zeros have to be looked for between them.
 */
const TURING_WINDOWS: [number, number][] = [
  [12, 0],
  [20, 0],
  [20, 6],
  [30, 12],
  [45, 24],
  [70, 48],
];

/** Turing's method: N(T) from values of Z at Gram points near T, widening the window until it decides. */
export function turingCount(
  T: number,
  z: (t: number) => number = fastZ,
  boundName: TuringBoundName = 'trudgian',
): TuringCount {
  let evaluations = 0;
  let result: TuringCount | null = null;
  for (const [halfWidth, fill] of TURING_WINDOWS) {
    result = turingWindow(T, halfWidth, z, boundName, fill);
    evaluations += result.evaluations;
    if (result.count !== null) break;
  }
  return { ...result!, evaluations };
}

// --- Verifying the hypothesis up to a height --------------------------------------------

export type StripMethod = 'argument' | 'backlund' | 'turing';

export interface VerifyOptions {
  /** Which count of the whole strip is compared with the count on the line. */
  method?: StripMethod;
  /** Strike one sign change from the record, to see the comparison catch it. */
  dropOne?: boolean;
  /** Grid points per mean spacing of zeros in the first scan. */
  resolution?: number;
}

export interface VerificationReport {
  T: number;
  method: StripMethod;
  /** Count A: sign changes of Z on (0, T]. */
  countA: number;
  /** Count B: all zeros in the strip up to T, by the chosen method (null if Turing's window did not decide). */
  countB: number | null;
  /** Count B by each method. */
  argument: StripCount;
  backlund: BacklundCount;
  turing: TuringCount;
  /** Whether the two counts agree: then every zero up to T is on the line and simple. */
  agree: boolean;
  /** θ(T)/π + 1 and S(T) = count B − that. */
  smooth: number;
  s: number;
  /** Values of Z computed for count A, and values of ζ and Z computed for the three counts B. */
  zEvaluations: number;
  zetaEvaluations: number;
  turingEvaluations: number;
  /** Grid points per mean spacing in the scan that produced count A. */
  resolution: number;
  /** Scans made (more than one if a coarse grid stepped over a close pair). */
  scans: number;
  /** Whether a sign change was struck out on purpose, and where. */
  dropped: number | null;
  /** Time spent computing, in milliseconds. */
  elapsedMs: number;
}

export interface Verification {
  T: number;
  method: StripMethod;
  dropOne: boolean;
  stage: 'scan' | 'compare' | 'done';
  /** How far the scan for sign changes has reached. */
  reached: number;
  /** Estimated heights of the sign changes found so far (the zeros, to grid accuracy). */
  crossings: number[];
  resolution: number;
  scans: number;
  zEvaluations: number;
  elapsedMs: number;
  /** Lines describing what has happened, for a live log. */
  log: string[];
  report: VerificationReport | null;
  /** Internal: the last grid point and the value of Z there. */
  cursor: { t: number; z: number } | null;
  counts: { argument: StripCount; backlund: BacklundCount; turing: TuringCount } | null;
}

const SCAN_FROM = 1;

/** Set up a verification of the hypothesis up to height T; advance it with `stepVerification`. */
export function startVerification(T: number, options: VerifyOptions = {}): Verification {
  return {
    T,
    method: options.method ?? 'argument',
    dropOne: options.dropOne ?? false,
    stage: 'scan',
    reached: SCAN_FROM,
    crossings: [],
    resolution: options.resolution ?? 8,
    scans: 1,
    zEvaluations: 0,
    elapsedMs: 0,
    log: [`Count A: scanning Z(t) for sign changes on 0 < t ≤ ${T}, ${options.resolution ?? 8} grid points per mean spacing.`],
    report: null,
    cursor: null,
    counts: null,
  };
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * Advance a verification by about `gridPoints` values of Z (during the scan)
 * or by one stage. Returns true once the report is ready.
 */
export function stepVerification(v: Verification, gridPoints = 400): boolean {
  if (v.stage === 'done') return true;
  const started = now();
  if (v.stage === 'scan') {
    if (!v.cursor) {
      v.cursor = { t: SCAN_FROM, z: fastZ(SCAN_FROM) };
      v.zEvaluations++;
    }
    let { t, z } = v.cursor;
    for (let i = 0; i < gridPoints && t < v.T; i++) {
      const next = Math.min(v.T, t + meanZeroSpacing(t) / v.resolution);
      const zNext = fastZ(next);
      v.zEvaluations++;
      // The crossing is placed where the chord meets the axis: good enough to draw and to order.
      if (z * zNext < 0) v.crossings.push(t + ((next - t) * z) / (z - zNext));
      t = next;
      z = zNext;
    }
    v.cursor = { t, z };
    v.reached = t;
    if (t >= v.T) {
      v.stage = 'compare';
      v.log.push(`Count A = ${v.crossings.length} sign changes, from ${v.zEvaluations} values of Z.`);
    }
  } else {
    if (!v.counts) {
      const argument = countByArgumentPrinciple(v.T);
      const backlund = backlundCount(v.T);
      const turing = turingCount(v.T);
      v.counts = { argument, backlund, turing };
    }
    const { argument, backlund, turing } = v.counts;
    const countB = v.method === 'argument' ? argument.count : v.method === 'backlund' ? backlund.count : turing.count;
    if (countB !== null && v.crossings.length < countB && v.resolution < 512 && !v.dropOne) {
      // Fewer sign changes than zeros in the strip. Before believing in a zero off the
      // line, look harder on it: a coarse grid steps over two zeros that lie close together.
      v.log.push(
        `Count B = ${countB}: the scan is ${countB - v.crossings.length} short. Scanning again on a grid four times finer.`,
      );
      v.resolution *= 4;
      v.scans++;
      v.crossings = [];
      v.cursor = null;
      v.reached = SCAN_FROM;
      v.stage = 'scan';
      v.elapsedMs += now() - started;
      return false;
    }
    let dropped: number | null = null;
    if (v.dropOne && v.crossings.length > 2) {
      const index = Math.floor(v.crossings.length / 2);
      dropped = v.crossings[index];
      v.crossings.splice(index, 1);
      v.log.push(`One sign change, near t = ${dropped.toFixed(3)}, struck from the record on purpose. Count A is now ${v.crossings.length}.`);
    }
    const countA = v.crossings.length;
    v.log.push(
      `Argument principle: N(T) = ${argument.count} (${argument.evaluations} values of ζ). Backlund: ${backlund.count} (${backlund.evaluations} values of ζ, ${backlund.crossings.length} sign changes of Re ζ). Turing: ${turing.count ?? 'undecided'} (${turing.evaluations} values of Z).`,
    );
    v.elapsedMs += now() - started;
    v.report = {
      T: v.T,
      method: v.method,
      countA,
      countB,
      argument,
      backlund,
      turing,
      agree: countB !== null && countA === countB,
      smooth: argument.smooth,
      s: (countB ?? argument.count) - argument.smooth,
      zEvaluations: v.zEvaluations,
      zetaEvaluations: argument.evaluations + backlund.evaluations,
      turingEvaluations: turing.evaluations,
      resolution: v.resolution,
      scans: v.scans,
      dropped,
      elapsedMs: v.elapsedMs,
    };
    v.log.push(
      countB === null
        ? 'Turing’s window did not settle on one whole number.'
        : countA === countB
          ? `A = B = ${countA}: every zero with 0 < Im ρ ≤ ${v.T} is on the critical line, and each is simple.`
          : `A = ${countA} but B = ${countB}: ${countB - countA} zero${countB - countA === 1 ? ' is' : 's are'} unaccounted for.`,
    );
    v.stage = 'done';
    return true;
  }
  v.elapsedMs += now() - started;
  return false;
}

/** Verify the Riemann hypothesis up to height T in one go and return the report. */
export function verifyUpTo(T: number, options: VerifyOptions = {}): VerificationReport {
  const v = startVerification(T, options);
  while (!stepVerification(v, 4000)) {
    // keep going
  }
  return v.report!;
}
