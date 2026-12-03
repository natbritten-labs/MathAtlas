/**
 * The Riemann zeta function, computed.
 *
 * Everything here is double-precision numerics that a browser can run:
 *  - ζ(s) anywhere in the complex plane, by Euler–Maclaurin summation to the
 *    right of Re s = 0 and the functional equation to the left;
 *  - ln Γ(z) for complex z, the Riemann–Siegel angle θ(t) and Hardy's real
 *    function Z(t) = e^(iθ(t)) ζ(½ + it), whose sign changes are the zeros on
 *    the critical line;
 *  - the zeros themselves, located by sign changes of Z and refined, with the
 *    count checked against the Riemann–von Mangoldt formula;
 *  - Gram points, the completed function ξ(s), and the smooth part of the
 *    zero-counting function.
 *
 * Accuracy: about twelve significant figures for |Im s| up to a few thousand.
 * The cost of one value is proportional to |Im s| (Euler–Maclaurin needs about
 * |s| terms), which is fine up to heights of 10⁴ or so; the Riemann–Siegel
 * formula, which needs only √t terms, is what record computations use.
 */
import { Complex, cadd, cexp, clog, cmul, complex, csub, realPow } from './complex';
import { findRoot } from './numerics';

/** Bernoulli numbers B₂, B₄, …, B₂₀. */
const BERNOULLI = [
  1 / 6,
  -1 / 30,
  1 / 42,
  -1 / 30,
  5 / 66,
  -691 / 2730,
  7 / 6,
  -3617 / 510,
  43867 / 798,
  -174611 / 330,
];

/** B₂ₖ/(2k)! for k = 1 … 10. */
const BERNOULLI_OVER_FACTORIAL = (() => {
  const out: number[] = [];
  let factorial = 1;
  for (let k = 1; k <= BERNOULLI.length; k++) {
    factorial *= (2 * k - 1) * (2 * k);
    out.push(BERNOULLI[k - 1] / factorial);
  }
  return out;
})();

let logTable = new Float64Array(0);

/** ln n for n = 0 … at least `upTo`, cached (entry 0 is unused). */
function logs(upTo: number): Float64Array {
  if (logTable.length <= upTo) {
    const size = Math.max(upTo + 1, 2 * logTable.length, 1024);
    const next = new Float64Array(size);
    next.set(logTable);
    for (let n = Math.max(1, logTable.length); n < size; n++) next[n] = Math.log(n);
    logTable = next;
  }
  return logTable;
}

/**
 * ζ(s) by Euler–Maclaurin summation:
 *   ζ(s) = Σ_{n<N} n^(−s) + N^(1−s)/(s − 1) + N^(−s)/2
 *          + Σ_k B₂ₖ/(2k)! · s(s+1)…(s+2k−2) · N^(−s−2k+1).
 * With N a little larger than |s| the correction terms shrink by a factor of
 * about (2π)² each, so ten of them reach machine precision. Valid wherever the
 * formula converges, which with ten terms includes Re s > −15; `zeta` only
 * uses it for Re s ≥ 0.
 */
export function zetaEulerMaclaurin(s: Complex, terms?: number): Complex {
  const N = terms ?? Math.max(12, Math.ceil(Math.hypot(s.re, s.im)) + 12);
  const ln = logs(N);
  let re = 0;
  let im = 0;
  for (let n = 1; n < N; n++) {
    const r = Math.exp(-s.re * ln[n]);
    const phase = -s.im * ln[n];
    re += r * Math.cos(phase);
    im += r * Math.sin(phase);
  }
  const nPowMinusS = realPow(N, { re: -s.re, im: -s.im });
  // N^(1−s)/(s − 1)
  const d = (s.re - 1) * (s.re - 1) + s.im * s.im;
  const tailRe = (N * (nPowMinusS.re * (s.re - 1) + nPowMinusS.im * s.im)) / d;
  const tailIm = (N * (nPowMinusS.im * (s.re - 1) - nPowMinusS.re * s.im)) / d;
  re += tailRe + nPowMinusS.re / 2;
  im += tailIm + nPowMinusS.im / 2;
  // Bernoulli corrections.
  let product: Complex = s; // s(s+1)…(s+2k−2)
  let power = 1 / N; // N^(1−2k)
  for (let k = 1; k <= BERNOULLI_OVER_FACTORIAL.length; k++) {
    if (k > 1) {
      product = cmul(product, cmul({ re: s.re + 2 * k - 3, im: s.im }, { re: s.re + 2 * k - 2, im: s.im }));
      power /= N * N;
    }
    const term = cmul(product, nPowMinusS);
    const c = BERNOULLI_OVER_FACTORIAL[k - 1] * power;
    re += c * term.re;
    im += c * term.im;
  }
  return { re, im };
}

/**
 * ln Γ(z) for complex z, continuous away from the negative real axis: the
 * argument is shifted to the right until Stirling's series is accurate, and
 * the reflection formula covers Re z < ½.
 */
export function logGamma(z: Complex): Complex {
  if (z.re < 0.5) {
    // Γ(z) Γ(1 − z) = π / sin(πz)
    const rest = logGamma({ re: 1 - z.re, im: -z.im });
    const ls = logSin({ re: Math.PI * z.re, im: Math.PI * z.im });
    return { re: Math.log(Math.PI) - ls.re - rest.re, im: -ls.im - rest.im };
  }
  let shiftRe = 0;
  let shiftIm = 0;
  let w = z;
  while (w.re < 14) {
    const l = clog(w);
    shiftRe += l.re;
    shiftIm += l.im;
    w = { re: w.re + 1, im: w.im };
  }
  const lw = clog(w);
  // (w − ½) ln w − w + ½ ln 2π + 1/(12w) − 1/(360w³) + 1/(1260w⁵) − 1/(1680w⁷) + 1/(1188w⁹)
  const main = cmul({ re: w.re - 0.5, im: w.im }, lw);
  const inv = { re: w.re / (w.re * w.re + w.im * w.im), im: -w.im / (w.re * w.re + w.im * w.im) };
  const inv2 = cmul(inv, inv);
  const coefficients = [1 / 12, -1 / 360, 1 / 1260, -1 / 1680, 1 / 1188];
  let series: Complex = { re: 0, im: 0 };
  let p = inv;
  for (const c of coefficients) {
    series = { re: series.re + c * p.re, im: series.im + c * p.im };
    p = cmul(p, inv2);
  }
  return {
    re: main.re - w.re + 0.5 * Math.log(2 * Math.PI) + series.re - shiftRe,
    im: main.im - w.im + series.im - shiftIm,
  };
}

/** Γ(z) for complex z. */
export function gamma(z: Complex): Complex {
  return cexp(logGamma(z));
}

/**
 * A logarithm of sin z that does not overflow for large |Im z|. Its imaginary
 * part is only meaningful modulo 2π, which is all an exponential needs.
 */
function logSin(z: Complex): Complex {
  if (z.im >= 0) {
    // sin z = (i/2) e^(−iz) (1 − e^(2iz))
    const e = cexp({ re: -2 * z.im, im: 2 * z.re });
    const l = clog({ re: 1 - e.re, im: -e.im });
    return { re: z.im + l.re - Math.LN2, im: -z.re + l.im + Math.PI / 2 };
  }
  // sin z = (−i/2) e^(iz) (1 − e^(−2iz))
  const e = cexp({ re: 2 * z.im, im: -2 * z.re });
  const l = clog({ re: 1 - e.re, im: -e.im });
  return { re: -z.im + l.re - Math.LN2, im: z.re + l.im - Math.PI / 2 };
}

/**
 * The factor χ(s) in the functional equation ζ(s) = χ(s) ζ(1 − s):
 * χ(s) = 2^s π^(s−1) sin(πs/2) Γ(1 − s) = π^(s−½) Γ((1 − s)/2) / Γ(s/2).
 * The second form is used: it is finite wherever χ is (the first is 0 × ∞ at
 * s = 2, 4, 6, …), with poles only at s = 1, 3, 5, ….
 */
export function chi(s: Complex): Complex {
  const top = logGamma({ re: (1 - s.re) / 2, im: -s.im / 2 });
  const bottom = logGamma({ re: s.re / 2, im: s.im / 2 });
  const lnPi = Math.log(Math.PI);
  return cexp({
    re: (s.re - 0.5) * lnPi + top.re - bottom.re,
    im: s.im * lnPi + top.im - bottom.im,
  });
}

/** ζ(s) for any complex s ≠ 1. */
export function zeta(s: Complex): Complex {
  if (s.re === 1 && s.im === 0) return { re: Infinity, im: 0 };
  if (s.re >= 0) return zetaEulerMaclaurin(s);
  return cmul(chi(s), zetaEulerMaclaurin({ re: 1 - s.re, im: -s.im }));
}

/** ζ(x) for real x ≠ 1. */
export function zetaReal(x: number): number {
  return zeta(complex(x)).re;
}

/**
 * The completed zeta function ξ(s) = ½ s(s − 1) π^(−s/2) Γ(s/2) ζ(s): entire,
 * symmetric under s → 1 − s, real on the critical line, and with exactly the
 * non-trivial zeros of ζ.
 */
export function xi(s: Complex): Complex {
  if (s.re < 0.5) return xi({ re: 1 - s.re, im: -s.im });
  if (s.re === 1 && s.im === 0) return { re: 0.5, im: 0 };
  const lg = logGamma({ re: s.re / 2, im: s.im / 2 });
  const lnPi = Math.log(Math.PI);
  const factor = cexp({ re: lg.re - (s.re / 2) * lnPi, im: lg.im - (s.im / 2) * lnPi });
  const poly = cmul(s, csub(s, complex(1)));
  return cmul({ re: poly.re / 2, im: poly.im / 2 }, cmul(factor, zeta(s)));
}

/**
 * The Riemann–Siegel angle θ(t) = Im ln Γ(¼ + it/2) − (t/2) ln π, the phase
 * that makes Z(t) real. For large t it is (t/2) ln(t/2π) − t/2 − π/8 + ….
 */
export function theta(t: number): number {
  if (t < 0) return -theta(-t);
  return logGamma({ re: 0.25, im: t / 2 }).im - (t / 2) * Math.log(Math.PI);
}

/** θ′(t), from the asymptotic series: ½ ln(t/2π) − 1/(48t²) − …. Accurate for t ≳ 5. */
export function thetaDerivative(t: number): number {
  return 0.5 * Math.log(t / (2 * Math.PI)) - 1 / (48 * t * t) - 7 / (1920 * t ** 4);
}

/** Hardy's function Z(t) = e^(iθ(t)) ζ(½ + it): real for real t, with |Z(t)| = |ζ(½ + it)|. */
export function hardyZ(t: number): number {
  const z = zetaEulerMaclaurin({ re: 0.5, im: t });
  const th = theta(t);
  return Math.cos(th) * z.re - Math.sin(th) * z.im;
}

/**
 * The smooth part of the zero count: the number of zeros with 0 < Im ρ ≤ T is
 * N(T) = θ(T)/π + 1 + S(T), where S(T) = (1/π) arg ζ(½ + iT) is small (it
 * averages to zero and grows no faster than ln T).
 */
export function zeroCountSmooth(T: number): number {
  return theta(T) / Math.PI + 1;
}

/** The mean spacing of zeros near height t: 2π / ln(t/2π). */
export function meanZeroSpacing(t: number): number {
  return (2 * Math.PI) / Math.log(Math.max(t, 10) / (2 * Math.PI));
}

/** The n-th Gram point (n ≥ −1): the solution of θ(g) = nπ with g > 7. */
export function gramPoint(n: number): number {
  // Start from the leading asymptotics and polish with Newton's method.
  let g = Math.max(10, (2 * Math.PI * (n + 1.125)) / Math.max(1, Math.log((n + 2) / Math.E)));
  for (let i = 0; i < 60; i++) {
    const step = (theta(g) - n * Math.PI) / thetaDerivative(g);
    g -= step;
    if (g < 8) g = 8;
    if (Math.abs(step) < 1e-12) break;
  }
  return g;
}

export interface ZeroSearch {
  /** Heights of the zeros found on the critical line, in increasing order. */
  zeros: number[];
  /** The height up to which the search has run. */
  reached: number;
}

/**
 * Find zeros of Z(t) in (from, to] by scanning for sign changes on a grid of
 * `resolution` points per mean spacing and refining each bracket. A grid can
 * step over a close pair of zeros; `zeroCountSmooth` gives the count to check
 * against (see `zetaZeros`).
 */
export function findZerosBetween(from: number, to: number, resolution = 8): number[] {
  const zeros: number[] = [];
  let t = Math.max(from, 1);
  let z = hardyZ(t);
  while (t < to) {
    const next = Math.min(to, t + meanZeroSpacing(t) / resolution);
    const zNext = hardyZ(next);
    if (z === 0) zeros.push(t);
    else if (z * zNext < 0) zeros.push(findRoot(hardyZ, t, next, 1e-11));
    t = next;
    z = zNext;
  }
  return zeros;
}

let zeroCache: number[] = [];
let zeroCacheReached = 9;

/**
 * Extend the cached list of zeros by one block of height. Call repeatedly from
 * a chunked loop to find many zeros without blocking; `zetaZeros` does it in
 * one go.
 */
export function extendZeroSearch(blockHeight = 40): ZeroSearch {
  const to = zeroCacheReached + blockHeight;
  let found = findZerosBetween(zeroCacheReached, to);
  // Riemann–von Mangoldt check: if the count falls short of the smooth count
  // by more than S(T) plausibly allows, a close pair was stepped over; rescan
  // the block on a finer grid.
  const expected = zeroCountSmooth(to);
  if (zeroCache.length + found.length < expected - 1.5) {
    found = findZerosBetween(zeroCacheReached, to, 64);
  }
  zeroCache = zeroCache.concat(found);
  zeroCacheReached = to;
  return { zeros: zeroCache, reached: zeroCacheReached };
}

/** The current state of the cached search, without extending it. */
export function zeroSearchState(): ZeroSearch {
  return { zeros: zeroCache, reached: zeroCacheReached };
}

/** The heights of the first `count` zeros on the critical line (cached). */
export function zetaZeros(count: number): number[] {
  while (zeroCache.length < count) extendZeroSearch();
  return zeroCache.slice(0, count);
}

/** All cached zeros up to height T (cached; extends the search as needed). */
export function zetaZerosUpTo(T: number): number[] {
  while (zeroCacheReached < T) extendZeroSearch();
  let hi = zeroCache.length;
  let lo = 0;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (zeroCache[mid] <= T) lo = mid + 1;
    else hi = mid;
  }
  return zeroCache.slice(0, lo);
}

/** ζ on the critical line: ζ(½ + it). */
export function zetaOnCriticalLine(t: number): Complex {
  return zetaEulerMaclaurin({ re: 0.5, im: t });
}

/** The Dirichlet eta function η(s) = (1 − 2^(1−s)) ζ(s) = Σ (−1)^(n−1) n^(−s), finite at s = 1. */
export function eta(s: Complex): Complex {
  if (s.re === 1 && s.im === 0) return { re: Math.LN2, im: 0 };
  const factor = csub(complex(1), realPow(2, { re: 1 - s.re, im: -s.im }));
  return cmul(factor, zeta(s));
}

/** ζ(s) − 1/(s − 1): the zeta function with its pole removed (→ Euler's constant at s = 1). */
export function zetaMinusPole(s: Complex): Complex {
  if (s.re === 1 && s.im === 0) return { re: 0.5772156649015329, im: 0 };
  const d = (s.re - 1) * (s.re - 1) + s.im * s.im;
  return cadd(zeta(s), { re: -(s.re - 1) / d, im: s.im / d });
}
