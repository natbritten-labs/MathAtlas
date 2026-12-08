/**
 * The metric theory: what is true for almost every real number.
 *
 * Pick α at random in (0, 1). Its partial quotients follow the Gauss–Kuzmin law
 * P(a = k) = log₂(1 + 1/(k(k + 2))) (Gauss, proved by Kuzmin 1928); their geometric mean tends to
 * Khinchin’s constant 2.685452…; and (log qₙ)/n tends to π²/(12 log 2) = 1.186569… (Lévy, 1936).
 * Khintchine (1924): for decreasing ψ, ‖qα‖ < ψ(q) has infinitely many solutions for almost
 * every α if Σψ(q) diverges, and finitely many if it converges. Duffin and Schaeffer (1941) asked
 * what happens without the monotonicity, counting only reduced fractions; Koukoulopoulos and
 * Maynard proved their conjecture (Annals of Mathematics 192, 2020).
 *
 * Random numbers come from a seeded generator, so a run can be repeated.
 */
import { cfOfInterval } from './cf';
import { pow10, type Interval } from './real';
import { totients } from './farey';

export const KHINCHIN = 2.6854520010653064;
export const LEVY = Math.PI ** 2 / (12 * Math.LN2);

/** P(a = k) under the Gauss–Kuzmin law. */
export function gaussKuzmin(k: number): number {
  return Math.log2(1 + 1 / (k * (k + 2)));
}

/** mulberry32: a small, fast seeded generator returning numbers in [0, 1). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A uniformly random number in (0, 1) to `digits` decimals, as an interval of width 10^(−digits). */
function randomReal(rand: () => number, digits: number): Interval {
  let s = '';
  while (s.length < digits) s += Math.floor(rand() * 1e9).toString().padStart(9, '0');
  const lo = BigInt(s.slice(0, digits));
  return { lo, hi: lo + BigInt(1), scale: pow10(digits) };
}

export interface MetricSample {
  /** Certain partial quotients a₁, a₂, … (a₀ = 0 dropped). */
  terms: number[];
  /** log qₙ for n = 1, 2, … */
  logQ: number[];
}

/** Random numbers to `digits` decimals and their continued fractions (count capped at 4000). */
export function sampleContinuedFractions(seed: number, count: number, digits = 80): MetricSample[] {
  const rand = seededRandom(seed);
  const n = Math.max(1, Math.min(4000, Math.floor(Number.isFinite(count) ? count : 1)));
  const out: MetricSample[] = [];
  for (let i = 0; i < n; i++) out.push(sampleOne(randomReal(rand, digits)));
  return out;
}

/** Counts of partial quotients 1, 2, …, maxK − 1 and “maxK or more”, over all samples. */
export function digitHistogram(samples: readonly MetricSample[], maxK = 10): { counts: number[]; total: number } {
  const counts = new Array(maxK).fill(0);
  let total = 0;
  for (const s of samples) {
    for (const a of s.terms) {
      counts[Math.min(a, maxK) - 1]++;
      total++;
    }
  }
  return { counts, total };
}

/** The geometric mean of all partial quotients in the samples. */
export function geometricMean(samples: readonly MetricSample[]): number {
  let sum = 0;
  let n = 0;
  for (const s of samples) {
    for (const a of s.terms) {
      sum += Math.log(a);
      n++;
    }
  }
  return n ? Math.exp(sum / n) : Number.NaN;
}

/** The average over samples of (log qₙ)/n, for n = 1 … the shortest expansion. */
export function levyCurve(samples: readonly MetricSample[]): number[] {
  if (!samples.length) return [];
  const len = Math.min(...samples.map((s) => s.logQ.length));
  const out: number[] = [];
  for (let n = 1; n <= len; n++) {
    let s = 0;
    for (const sm of samples) s += sm.logQ[n - 1];
    out.push(s / samples.length / n);
  }
  return out;
}

export type PsiId = 'one-over-q-log-q' | 'one-over-q-log2-q' | 'one-over-q';

export const PSI: Record<PsiId, { label: string; psi: (q: number) => number; diverges: boolean }> = {
  'one-over-q': { label: '1/(2q)', psi: (q) => 1 / (2 * q), diverges: true },
  'one-over-q-log-q': { label: '1/(q log q)', psi: (q) => 1 / (q * Math.log(q + 1)), diverges: true },
  'one-over-q-log2-q': { label: '1/(q log² q)', psi: (q) => 1 / (q * Math.log(q + 1) ** 2), diverges: false },
};

/** A random α in (0, 1) with exactly 15 decimals, k / 10¹⁵: q·α is then exact in doubles for q ≤ 10⁶. */
export function randomAlpha15(rand: () => number): number {
  return Math.floor(rand() * 1e9) * 1e6 + Math.floor(rand() * 1e6);
}

const S15 = 1e15;

function gcdNum(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * For each α = k / 10¹⁵, count the q ≤ Q with ‖qα‖ < ψ(q), recording the count at each checkpoint.
 * With `reduced`, count only q whose nearest numerator p is coprime to q, as in Duffin–Schaeffer.
 * Exact integer arithmetic throughout; Q capped at 10⁶.
 */
export function khintchineCounts(alphas: readonly number[], psi: (q: number) => number, Q: number, checkpoints: readonly number[], reduced = false): number[][] {
  const n = Math.max(1, Math.min(1_000_000, Math.floor(Number.isFinite(Q) ? Q : 1)));
  return alphas.map((k) => {
    let acc = 0; // q·k mod 10¹⁵
    let whole = 0; // ⌊q·k / 10¹⁵⌋
    let count = 0;
    const out: number[] = [];
    let ci = 0;
    for (let q = 1; q <= n; q++) {
      acc += k;
      if (acc >= S15) {
        acc -= S15;
        whole++;
      }
      const f = acc / S15;
      const dist = Math.min(f, 1 - f);
      if (dist < psi(q)) {
        const p = f < 0.5 ? whole : whole + 1;
        if (!reduced || gcdNum(p, q) === 1) count++;
      }
      while (ci < checkpoints.length && checkpoints[ci] <= q) {
        out.push(count);
        ci++;
      }
    }
    while (out.length < checkpoints.length) out.push(count);
    return out;
  });
}

/** Σ_{q ≤ Q} 2ψ(q): the expected number of solutions for a random α. */
export function expectedCount(psi: (q: number) => number, Q: number): number {
  let s = 0;
  const n = Math.max(1, Math.min(1_000_000, Math.floor(Q)));
  for (let q = 1; q <= n; q++) s += 2 * Math.min(psi(q), 0.5);
  return s;
}

/**
 * A stream of random continued fractions, one per call, for sampling in chunks between frames.
 * Same numbers as sampleContinuedFractions with the same seed and digits.
 */
export function createSampler(seed: number, digits = 80): () => MetricSample {
  const rand = seededRandom(seed);
  const d = Math.max(20, Math.min(2000, Math.floor(Number.isFinite(digits) ? digits : 80)));
  return () => sampleOne(randomReal(rand, d));
}

/** The partial quotients a₁, a₂, … and log qₙ of a number given as an interval (a₀ dropped). */
export function sampleOne(x: Interval): MetricSample {
  const cf = cfOfInterval(x).slice(1);
  const terms: number[] = [];
  const logQ: number[] = [];
  let qPrev = 0;
  let q = 1;
  let shift = 0;
  for (const t of cf) {
    const a = Number(t);
    terms.push(a);
    [qPrev, q] = [q, a * q + qPrev];
    if (q > 1e200) {
      q /= 1e200;
      qPrev /= 1e200;
      shift += 200 * Math.LN10;
    }
    logQ.push(Math.log(q) + shift);
  }
  return { terms, logQ };
}

/** Σ_{q ≤ Q} 2ψ(q)·φ(q)/q: the expected number of reduced solutions p/q, as in Duffin–Schaeffer. */
export function expectedReducedCount(psi: (q: number) => number, Q: number): number {
  const n = Math.max(1, Math.min(1_000_000, Math.floor(Number.isFinite(Q) ? Q : 1)));
  const phi = totients(n);
  let s = 0;
  for (let q = 1; q <= n; q++) s += 2 * Math.min(psi(q), 0.5) * (phi[q] / q);
  return s;
}

/** Running geometric mean of a list of partial quotients, after each term. */
export function runningGeometricMean(terms: readonly number[]): number[] {
  const out: number[] = [];
  let s = 0;
  terms.forEach((a, i) => {
    s += Math.log(a);
    out.push(Math.exp(s / (i + 1)));
  });
  return out;
}

/**
 * The expected count Σ_{q ≤ x} 2ψ(q) (times φ(q)/q when `reduced`) at each checkpoint x, in one
 * pass. Checkpoints must be increasing; they are capped at 10⁶.
 */
export function expectedCurve(psi: (q: number) => number, checkpoints: readonly number[], reduced = false): number[] {
  const cps = checkpoints.map((c) => Math.max(1, Math.min(1_000_000, Math.floor(Number.isFinite(c) ? c : 1))));
  const n = cps.length ? Math.max(...cps) : 1;
  const phi = reduced ? totients(n) : null;
  const out: number[] = [];
  let s = 0;
  let ci = 0;
  for (let q = 1; q <= n && ci < cps.length; q++) {
    s += 2 * Math.min(psi(q), 0.5) * (phi ? phi[q] / q : 1);
    while (ci < cps.length && cps[ci] <= q) {
      out.push(s);
      ci++;
    }
  }
  while (out.length < cps.length) out.push(s);
  return out;
}

/** About `count` checkpoints spaced evenly in log q from 10 to Q. */
export function logCheckpoints(Q: number, count = 24): number[] {
  const n = Math.max(10, Math.min(1_000_000, Math.floor(Number.isFinite(Q) ? Q : 10)));
  const k = Math.max(2, Math.min(200, Math.floor(count)));
  const out: number[] = [];
  for (let i = 0; i < k; i++) {
    const c = Math.round(10 ** (1 + ((Math.log10(n) - 1) * i) / (k - 1)));
    if (!out.length || c > out[out.length - 1]) out.push(c);
  }
  out[out.length - 1] = n;
  return out;
}
