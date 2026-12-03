/**
 * Hunting zeros on the critical line.
 *
 *  - The Riemann–Siegel formula for Hardy's function,
 *      Z(t) = 2 Σ_{n ≤ N} n^(−½) cos(θ(t) − t ln n) + R(t),   N = ⌊√(t/2π)⌋,
 *    with the remainder R(t) = (−1)^(N−1) a^(−½) Σ_k C_k(p) a^(−k), where
 *    a = √(t/2π) and p = a − N is its fractional part. The coefficients C₀ … C₄
 *    are combinations of derivatives of Ψ(p) = cos 2π(p² − p − 1/16) / cos 2πp,
 *    an entire function whose formula is 0/0 at p = ¼ and ¾; it is evaluated
 *    here from its Taylor series about p = ½, which has no such trouble.
 *  - Bracketing and refining a sign change by hand (bisection, false position).
 *  - Gram points, Gram's law, Gram blocks and Rosser's rule, with statistics.
 *  - The history of zero computations, as data.
 *
 * Accuracy of `riemannSiegelZ` with all five corrections, measured against the
 * Euler–Maclaurin value `hardyZ` (see the tests): the difference is below
 * 0.02 · t^(−11/4) + 10⁻¹⁰ for 50 ≤ t ≤ 5000, the second term being the
 * accuracy of `hardyZ` itself. Beyond that, rounding in the phases t ln n takes
 * over: against published zeros (LMFDB), the zeros found here are right to about
 * 10⁻⁸ at heights 10⁶ and 10⁷, 10⁻⁷ at 10⁸ and 10⁻⁶ at 10⁹.
 */
import { ccos, cdiv, cmul, type Complex } from './complex';
import { findRoot } from './numerics';
import { gramPoint, hardyZ, theta } from './zeta';

const TWO_PI = 2 * Math.PI;

// --- Ψ and the remainder coefficients -------------------------------------------

/** Highest power of q = p − ½ kept in the Taylor series of Ψ. */
const PSI_DEGREE = 64;

/**
 * Taylor coefficients of Ψ about p = ½. With q = p − ½ the function is
 * −cos(2πq² − 5π/8) / cos(2πq), entire and even in q. The coefficients are
 * Cauchy integrals round the circle |q| = 1, which passes through none of
 * the points where the quotient is 0/0, done by the trapezium rule (which
 * converges geometrically for a periodic analytic integrand).
 */
const PSI_SERIES: Float64Array = (() => {
  const samples = 256;
  const radius = 1;
  const out = new Float64Array(PSI_DEGREE + 1);
  const values: Complex[] = [];
  for (let j = 0; j < samples; j++) {
    const phi = (TWO_PI * j) / samples;
    const q: Complex = { re: radius * Math.cos(phi), im: radius * Math.sin(phi) };
    const q2 = cmul(q, q);
    const top = ccos({ re: TWO_PI * q2.re - (5 * Math.PI) / 8, im: TWO_PI * q2.im });
    const bottom = ccos({ re: TWO_PI * q.re, im: TWO_PI * q.im });
    const v = cdiv(top, bottom);
    values.push({ re: -v.re, im: -v.im });
  }
  // Ψ is even in q, so only even coefficients are non-zero.
  for (let n = 0; n <= PSI_DEGREE; n += 2) {
    let re = 0;
    for (let j = 0; j < samples; j++) {
      const phi = (TWO_PI * j * n) / samples;
      re += values[j].re * Math.cos(phi) + values[j].im * Math.sin(phi);
    }
    out[n] = re / samples / radius ** n;
  }
  return out;
})();

/** The series of the m-th derivative of a power series. */
function differentiate(series: Float64Array, m: number): Float64Array {
  const out = new Float64Array(series.length);
  for (let n = 0; n + m < series.length; n++) {
    let factor = 1;
    for (let j = 1; j <= m; j++) factor *= n + j;
    out[n] = series[n + m] * factor;
  }
  return out;
}

function combine(parts: [number, number][]): Float64Array {
  const out = new Float64Array(PSI_DEGREE + 1);
  for (const [order, weight] of parts) {
    const d = differentiate(PSI_SERIES, order);
    for (let n = 0; n < out.length; n++) out[n] += weight * d[n];
  }
  return out;
}

const PI2 = Math.PI ** 2;
const PI4 = PI2 * PI2;
const PI6 = PI4 * PI2;
const PI8 = PI4 * PI4;

/**
 * Power series in q = p − ½ of the remainder coefficients (Riemann's, as
 * worked out by Siegel; this form follows Edwards, Riemann's Zeta Function, §7.5):
 *   C₀ = Ψ
 *   C₁ = −Ψ⁽³⁾/(96π²)
 *   C₂ = Ψ⁽²⁾/(64π²) + Ψ⁽⁶⁾/(18432π⁴)
 *   C₃ = −Ψ⁽¹⁾/(64π²) − Ψ⁽⁵⁾/(3840π⁴) − Ψ⁽⁹⁾/(5308416π⁶)
 *   C₄ = Ψ/(128π²) + 19Ψ⁽⁴⁾/(24576π⁴) + 11Ψ⁽⁸⁾/(5898240π⁶) + Ψ⁽¹²⁾/(2038431744π⁸)
 */
const COEFFICIENT_SERIES: Float64Array[] = [
  combine([[0, 1]]),
  combine([[3, -1 / (96 * PI2)]]),
  combine([
    [2, 1 / (64 * PI2)],
    [6, 1 / (18432 * PI4)],
  ]),
  combine([
    [1, -1 / (64 * PI2)],
    [5, -1 / (3840 * PI4)],
    [9, -1 / (5308416 * PI6)],
  ]),
  combine([
    [0, 1 / (128 * PI2)],
    [4, 19 / (24576 * PI4)],
    [8, 11 / (5898240 * PI6)],
    [12, 1 / (2038431744 * PI8)],
  ]),
];

/** The highest correction implemented: C₀ … C₄. */
export const MAX_CORRECTION = COEFFICIENT_SERIES.length - 1;

/** The remainder coefficient C_k(p) for 0 ≤ k ≤ 4 and 0 ≤ p ≤ 1. */
export function remainderCoefficient(k: number, p: number): number {
  const series = COEFFICIENT_SERIES[k];
  const q = p - 0.5;
  let value = 0;
  for (let n = series.length - 1; n >= 0; n--) value = value * q + series[n];
  return value;
}

/** Ψ(p) = cos 2π(p² − p − 1/16) / cos 2πp, with its removable singularities removed. */
export function psi(p: number): number {
  return remainderCoefficient(0, p);
}

/** Ψ(p) from the quotient as written: fine away from p = ¼ and ¾, 0/0 at them. */
export function psiQuotient(p: number): number {
  return Math.cos(TWO_PI * (p * p - p - 1 / 16)) / Math.cos(TWO_PI * p);
}

// --- The formula ------------------------------------------------------------------

let lnTable = new Float64Array(0);
let weightTable = new Float64Array(0);

/** ln n and 2/√n for n up to at least `upTo`, cached. */
function tables(upTo: number): void {
  if (lnTable.length > upTo) return;
  const size = Math.max(upTo + 1, 2 * lnTable.length, 512);
  const ln = new Float64Array(size);
  const weight = new Float64Array(size);
  ln.set(lnTable);
  weight.set(weightTable);
  for (let n = Math.max(1, lnTable.length); n < size; n++) {
    ln[n] = Math.log(n);
    weight[n] = 2 / Math.sqrt(n);
  }
  lnTable = ln;
  weightTable = weight;
}

/** The number of terms in the Riemann–Siegel main sum: N = ⌊√(t/2π)⌋. */
export function riemannSiegelTerms(t: number): number {
  return Math.floor(Math.sqrt(t / TWO_PI));
}

/**
 * The number of terms `hardyZ` adds up at height t: the library's
 * Euler–Maclaurin rule N = ⌈|½ + it|⌉ + 12 (with ten Bernoulli corrections on top).
 */
export function eulerMaclaurinTerms(t: number): number {
  return Math.max(12, Math.ceil(Math.hypot(0.5, t)) + 12);
}

/** The first height at which the main sum has N terms: t = 2πN². The sum jumps there. */
export function jumpHeight(N: number): number {
  return TWO_PI * N * N;
}

/** The main sum alone: 2 Σ_{n ≤ N} n^(−½) cos(θ(t) − t ln n). Discontinuous at t = 2πN². */
export function riemannSiegelMainSum(t: number): number {
  const N = riemannSiegelTerms(t);
  tables(N);
  const th = theta(t);
  let sum = 0;
  for (let n = 1; n <= N; n++) sum += weightTable[n] * Math.cos(th - t * lnTable[n]);
  return sum;
}

/** The k-th remainder term, (−1)^(N−1) a^(−½−k) C_k(p), at height t. */
function correctionTerm(k: number, a: number, N: number, p: number): number {
  const sign = N % 2 === 1 ? 1 : -1;
  return (sign * remainderCoefficient(k, p)) / (Math.sqrt(a) * a ** k);
}

/**
 * Z(t) by the Riemann–Siegel formula with the corrections C₀ … C_k
 * (`corrections` = k, from −1 for the main sum alone to 4). Needs t ≥ 2π.
 */
export function riemannSiegelZ(t: number, corrections = MAX_CORRECTION): number {
  const a = Math.sqrt(t / TWO_PI);
  const N = Math.floor(a);
  const p = a - N;
  let value = riemannSiegelMainSum(t);
  for (let k = 0; k <= Math.min(corrections, MAX_CORRECTION); k++) value += correctionTerm(k, a, N, p);
  return value;
}

export interface RiemannSiegelParts {
  t: number;
  /** a = √(t/2π); N is its whole part and p its fractional part. */
  a: number;
  N: number;
  p: number;
  theta: number;
  /** The N terms 2 n^(−½) cos(θ − t ln n), n = 1 … N (index 0 is n = 1). */
  terms: number[];
  mainSum: number;
  /** The remainder terms for k = 0 … 4, signs and powers of a included. */
  corrections: number[];
  /** values[0] is the main sum; values[k + 1] includes corrections C₀ … C_k. */
  values: number[];
}

/** Everything that goes into one Riemann–Siegel value, laid out for display. */
export function riemannSiegelParts(t: number): RiemannSiegelParts {
  const a = Math.sqrt(t / TWO_PI);
  const N = Math.floor(a);
  const p = a - N;
  tables(N);
  const th = theta(t);
  const terms: number[] = [];
  let mainSum = 0;
  for (let n = 1; n <= N; n++) {
    const term = weightTable[n] * Math.cos(th - t * lnTable[n]);
    terms.push(term);
    mainSum += term;
  }
  const corrections: number[] = [];
  const values = [mainSum];
  for (let k = 0; k <= MAX_CORRECTION; k++) {
    const c = correctionTerm(k, a, N, p);
    corrections.push(c);
    values.push(values[k] + c);
  }
  return { t, a, N, p, theta: th, terms, mainSum, corrections, values };
}

/** Below this height the curve-drawing function `fastZ` uses Euler–Maclaurin. */
export const FAST_Z_SWITCH = 200;

/**
 * Z(t) for drawing curves and scanning: Euler–Maclaurin below t = 200, where it
 * is cheap and the Riemann–Siegel remainder is at its largest, and
 * Riemann–Siegel with five corrections above. The two differ by less than
 * 10⁻⁸ at the switch.
 */
export function fastZ(t: number): number {
  return t < FAST_Z_SWITCH ? hardyZ(t) : riemannSiegelZ(t);
}

// --- Hunting one zero by hand -------------------------------------------------------

export type RefineMethod = 'bisection' | 'false-position';

export interface Bracket {
  a: number;
  b: number;
  fa: number;
  fb: number;
  /** Evaluations of the function spent on this bracket so far. */
  evaluations: number;
  /** Which end the last false-position step kept (for the Illinois safeguard). */
  kept: 0 | 1 | 2;
}

/** A bracket [a, b] if f changes sign across it, otherwise null. Costs two evaluations. */
export function startBracket(f: (t: number) => number, a: number, b: number): Bracket | null {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const fa = f(lo);
  const fb = f(hi);
  if (!(fa * fb < 0)) return null;
  return { a: lo, b: hi, fa, fb, evaluations: 2, kept: 0 };
}

/**
 * One refinement step, costing one evaluation. Bisection halves the bracket.
 * False position cuts where the chord crosses zero; the Illinois safeguard
 * halves the value at an end that has been kept twice running, so the bracket
 * always closes in from both sides.
 */
export function refineBracket(f: (t: number) => number, bracket: Bracket, method: RefineMethod): Bracket {
  const { a, b, fa, fb } = bracket;
  let c = (a + b) / 2;
  if (method === 'false-position') {
    const chord = (a * fb - b * fa) / (fb - fa);
    if (chord > a && chord < b) c = chord;
  }
  const fc = f(c);
  const evaluations = bracket.evaluations + 1;
  if (fc === 0) return { a: c, b: c, fa: 0, fb: 0, evaluations, kept: 0 };
  if (fa * fc < 0) {
    // The zero is in [a, c]: a is kept.
    const halve = method === 'false-position' && bracket.kept === 1;
    return { a, b: c, fa: halve ? fa / 2 : fa, fb: fc, evaluations, kept: 1 };
  }
  const halve = method === 'false-position' && bracket.kept === 2;
  return { a: c, b, fa: fc, fb: halve ? fb / 2 : fb, evaluations, kept: 2 };
}

/**
 * Walk forward from `from` in steps of `step(t)` until f changes sign, and
 * return the bracket (its evaluation count includes the walk), or null if
 * `limit` is reached first.
 */
export function bracketNextSignChange(
  f: (t: number) => number,
  from: number,
  step: (t: number) => number,
  limit: number,
): Bracket | null {
  let a = from;
  let fa = f(a);
  let evaluations = 1;
  while (a < limit) {
    const b = a + step(a);
    const fb = f(b);
    evaluations++;
    if (fa * fb < 0) return { a, b, fa, fb, evaluations, kept: 0 };
    a = b;
    fa = fb;
  }
  return null;
}

/**
 * How many decimal places the two ends of a bracket share: the number of
 * digits of the zero that are settled. (14.13 and 14.14 share one.)
 */
export function sharedDecimals(a: number, b: number, max = 12): number {
  const x = a.toFixed(max);
  const y = b.toFixed(max);
  if (x.length !== y.length) return 0;
  const point = x.indexOf('.');
  if (x.slice(0, point) !== y.slice(0, point)) return 0;
  let n = 0;
  while (n < max && x[point + 1 + n] === y[point + 1 + n]) n++;
  return n;
}

// --- Gram points, Gram's law and Gram blocks ---------------------------------------

export interface GramRecord {
  n: number;
  /** The Gram point g_n, where θ(g_n) = nπ. */
  g: number;
  /** Z(g_n). */
  z: number;
  /** ζ(½ + i g_n) = (−1)ⁿ Z(g_n), a real number. */
  zetaValue: number;
  /** Good if ζ(½ + i g_n) > 0, the usual case. */
  good: boolean;
}

/** The n-th Gram point and the value of zeta there. */
export function gramRecord(n: number, z: (t: number) => number = fastZ): GramRecord {
  const g = gramPoint(n);
  const value = z(g);
  const zetaValue = n % 2 === 0 ? value : -value;
  return { n, g, z: value, zetaValue, good: zetaValue > 0 };
}

export interface GramBlock {
  /** Index of the good Gram point the block starts at. */
  start: number;
  /** The Gram points g_start … g_(start + length): good at both ends, bad between. */
  points: GramRecord[];
  /** Number of Gram intervals in the block. */
  length: number;
  /** The zeros of Z found in [g_start, g_(start + length)), in increasing order. */
  zeros: number[];
  /** How many of them lie in each of the block's Gram intervals. */
  counts: number[];
  /** Rosser's rule: the block holds exactly as many zeros as it has intervals. */
  rosser: boolean;
  /** Grid points per Gram interval the scan needed. */
  resolution: number;
  /** Evaluations of Z spent on the block. */
  evaluations: number;
}

/**
 * The Gram block starting at the good Gram point g_start: its Gram points, and
 * the zeros of Z inside, found from sign changes on a grid and refined. If the
 * grid finds fewer zeros than Rosser's rule predicts, a close pair has probably
 * been stepped over, and the scan is repeated on a finer grid (up to 192 points
 * per interval) before the block is reported as breaking the rule.
 */
export function gramBlock(
  start: number,
  z: (t: number) => number = fastZ,
  first: GramRecord = gramRecord(start, z),
): GramBlock {
  let evaluations = 0;
  const f = (t: number) => {
    evaluations++;
    return z(t);
  };
  const points = [first];
  for (;;) {
    const next = gramRecord(start + points.length, f);
    points.push(next);
    if (next.good || points.length > 64) break;
  }
  const length = points.length - 1;
  let zeros: number[] = [];
  let resolution = 6;
  for (; ; resolution *= 2) {
    zeros = [];
    for (let i = 0; i < length; i++) {
      const lo = points[i].g;
      const hi = points[i + 1].g;
      let a = lo;
      let fa = points[i].z;
      for (let j = 1; j <= resolution; j++) {
        const b = j === resolution ? hi : lo + ((hi - lo) * j) / resolution;
        const fb = j === resolution ? points[i + 1].z : f(b);
        if (fa * fb < 0) zeros.push(findRoot(f, a, b, 1e-11 * Math.max(1, a * 1e-3)));
        a = b;
        fa = fb;
      }
    }
    if (zeros.length >= length || resolution >= 192) break;
  }
  const counts = new Array<number>(length).fill(0);
  for (const zero of zeros) {
    let i = 0;
    while (i < length - 1 && zero >= points[i + 1].g) i++;
    counts[i]++;
  }
  return { start, points, length, zeros, counts, rosser: zeros.length === length, resolution, evaluations };
}

/** The first good Gram point at or above height t: where a Gram block can start. */
export function goodGramPointAbove(t: number, z: (t: number) => number = fastZ): GramRecord {
  let n = Math.ceil(theta(t) / Math.PI);
  let record = gramRecord(n, z);
  while (!record.good) record = gramRecord(++n, z);
  return record;
}

export interface GramStatistics {
  /** Gram points g_0 … g_(points − 1) have been examined, and the intervals that start at them. */
  points: number;
  /** How many of those Gram points are good. */
  good: number;
  /** byZeros[k] is the number of Gram intervals holding exactly k zeros (k = 0 … 4). */
  byZeros: number[];
  /** Zeros found in [g_0, g_points). */
  zeros: number;
  /** The sum of ζ(½ + i g_n) over the points examined. */
  zetaSum: number;
  /** blocks[L] is the number of Gram blocks of length L (L = 1 … 8; longer ones count as 8). */
  blocks: number[];
  /** Blocks that do not hold exactly as many zeros as intervals. */
  rosserFailures: number;
  /** Index of the first bad Gram point met, or −1. */
  firstBad: number;
}

export function emptyGramStatistics(): GramStatistics {
  return {
    points: 0,
    good: 0,
    byZeros: [0, 0, 0, 0, 0],
    zeros: 0,
    zetaSum: 0,
    blocks: new Array<number>(9).fill(0),
    rosserFailures: 0,
    firstBad: -1,
  };
}

/** Add one Gram block to the running statistics (the blocks must be added in order). */
export function addGramBlock(stats: GramStatistics, block: GramBlock): void {
  for (let i = 0; i < block.length; i++) {
    const point = block.points[i];
    stats.points++;
    if (point.good) stats.good++;
    else if (stats.firstBad < 0) stats.firstBad = point.n;
    stats.zetaSum += point.zetaValue;
    stats.byZeros[Math.min(4, block.counts[i])]++;
  }
  stats.zeros += block.zeros.length;
  stats.blocks[Math.min(8, block.length)]++;
  if (!block.rosser) stats.rosserFailures++;
}

// --- The history of zero computations ------------------------------------------------

export interface ZeroComputation {
  year: number;
  who: string;
  /** Number of zeros located. */
  count: number;
  /** The count as it should be printed. */
  countLabel: string;
  /**
   * 'verified': every zero up to some height shown to lie on the line, with the total
   * count checked. 'rigorous': the same, with interval arithmetic and proved error
   * bounds throughout. 'unpublished': announced but never published in a journal.
   * 'high': zeros far up the line, not a verification from the bottom.
   */
  kind: 'early' | 'verified' | 'rigorous' | 'unpublished' | 'high';
  how: string;
  note: string;
  source: string;
}

const SURVEY = 'https://arxiv.org/abs/1810.05244';
const WIKI_TABLE = 'https://en.wikipedia.org/wiki/Riemann_hypothesis#Numerical_calculations';

/**
 * Computations of zeros of zeta, in order. Counts and years follow the survey
 * of Moree, Petrykiewicz and Sedunova (2018) and the sources named; where
 * sources differ, the note says so.
 */
export const ZERO_COMPUTATIONS: ZeroComputation[] = [
  {
    year: 1859,
    who: 'Bernhard Riemann',
    count: 2,
    countLabel: 'at least 2',
    kind: 'early',
    how: 'By hand, with the formula now called Riemann–Siegel',
    note: 'Never published. His notes locate zeros near 14.1386 and 25.31; Siegel found the calculations in Göttingen and published the method in 1932.',
    source: SURVEY,
  },
  {
    year: 1903,
    who: 'Jørgen Gram',
    count: 15,
    countLabel: '15',
    kind: 'verified',
    how: 'By hand, Euler–Maclaurin summation',
    note: 'The first published zeros, and the hypothesis checked up to height 50. Gram points are named after this paper.',
    source: SURVEY,
  },
  {
    year: 1914,
    who: 'Ralf Backlund',
    count: 79,
    countLabel: '79',
    kind: 'verified',
    how: 'By hand, Euler–Maclaurin summation',
    note: 'Up to height 200, with a method for counting every zero in the strip so that none off the line can be missed.',
    source: SURVEY,
  },
  {
    year: 1925,
    who: 'John Hutchinson',
    count: 138,
    countLabel: '138',
    kind: 'verified',
    how: 'By hand, Euler–Maclaurin summation',
    note: 'Up to height 300. Met the first failures of Gram’s law, which he named.',
    source: SURVEY,
  },
  {
    year: 1936,
    who: 'Edward Titchmarsh and Leslie Comrie',
    count: 1041,
    countLabel: '1,041',
    kind: 'verified',
    how: 'Riemann–Siegel formula on punched-card tabulating machines',
    note: 'Up to height 1,468: the first large computation to use the formula Siegel had published four years earlier.',
    source: WIKI_TABLE,
  },
  {
    year: 1953,
    who: 'Alan Turing',
    count: 1104,
    countLabel: '1,104',
    kind: 'verified',
    how: 'Riemann–Siegel formula on the Manchester Mark 1',
    note: 'Computed in June 1950, published in 1953: the first zeros found by an electronic computer, and the method still used to check that none has been missed.',
    source: 'https://www-users.cse.umn.edu/~odlyzko/doc/turing.zeta.pdf',
  },
  {
    year: 1956,
    who: 'Derrick Lehmer',
    count: 25000,
    countLabel: '25,000',
    kind: 'verified',
    how: 'Riemann–Siegel formula on the SWAC computer',
    note: 'Found pairs of zeros so close together that Z barely crosses the axis between them, now called Lehmer’s phenomenon.',
    source: WIKI_TABLE,
  },
  {
    year: 1968,
    who: 'J. Barkley Rosser, J. M. Yohe and Lowell Schoenfeld',
    count: 3500000,
    countLabel: '3,500,000',
    kind: 'verified',
    how: 'Riemann–Siegel formula with Gram blocks',
    note: 'Presented in 1968, printed in 1969. Stated Rosser’s rule, which held without exception through this range.',
    source: WIKI_TABLE,
  },
  {
    year: 1979,
    who: 'Richard Brent',
    count: 81000001,
    countLabel: '81,000,001',
    kind: 'verified',
    how: 'Riemann–Siegel formula with Gram blocks',
    note: 'The abstract of the paper reports 75,000,000 zeros, up to height 32,585,736.4; later tables credit it with 81,000,001. Its tables contain the first Gram block that breaks Rosser’s rule.',
    source: 'https://maths-people.anu.edu.au/~brent/pd/rpb047a.pdf',
  },
  {
    year: 1986,
    who: 'Jan van de Lune, Herman te Riele and Dik Winter',
    count: 1500000001,
    countLabel: '1,500,000,001',
    kind: 'verified',
    how: 'Riemann–Siegel formula with Gram blocks',
    note: 'The end of a series with Brent that had reached 200,000,001 in 1982 and 300,000,001 in 1983.',
    source: SURVEY,
  },
  {
    year: 2004,
    who: 'Sebastian Wedeniwski (ZetaGrid)',
    count: 9e11,
    countLabel: 'about 9 × 10¹¹',
    kind: 'unpublished',
    how: 'Riemann–Siegel formula, distributed over more than 10,000 computers',
    note: 'A volunteer computing project that ran from 2001 to 2005. Its results were never published in a journal.',
    source: SURVEY,
  },
  {
    year: 2004,
    who: 'Xavier Gourdon and Patrick Demichel',
    count: 1e13,
    countLabel: '10¹³',
    kind: 'unpublished',
    how: 'Odlyzko–Schönhage algorithm',
    note: 'The first ten trillion zeros. The computation was not repeated and was not published in a journal.',
    source: SURVEY,
  },
  {
    year: 2021,
    who: 'David Platt and Timothy Trudgian',
    count: 1.2363e13,
    countLabel: 'about 1.236 × 10¹³',
    kind: 'rigorous',
    how: 'Interval arithmetic with proved error bounds',
    note: 'Every zero up to height 3 × 10¹², rigorously: the furthest a published verification had reached when the hypothesis was proved in November 2026.',
    source: 'https://arxiv.org/abs/2004.09765',
  },
];

/** Zeros computed far up the line: data about high zeros, not verifications from the bottom. */
export const HIGH_ZERO_COMPUTATIONS: ZeroComputation[] = [
  {
    year: 1992,
    who: 'Andrew Odlyzko',
    count: 1.75e8,
    countLabel: '175 million',
    kind: 'high',
    how: 'Odlyzko–Schönhage algorithm',
    note: 'Zero number 10²⁰ and 175 million of its neighbours, at a height near 1.5 × 10¹⁹.',
    source: 'https://www-users.cse.umn.edu/~odlyzko/unpublished/index.html',
  },
  {
    year: 2001,
    who: 'Andrew Odlyzko',
    count: 1e10,
    countLabel: '10 billion',
    kind: 'high',
    how: 'Odlyzko–Schönhage algorithm',
    note: 'Ten billion zeros near zero number 10²², every one of them on the line.',
    source: SURVEY,
  },
];
