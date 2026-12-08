/**
 * Prime constellations and the Hardy–Littlewood k-tuple conjecture.
 *
 * For an admissible tuple H = {h₁ = 0, …, h_k}, Hardy and Littlewood (1923) conjectured that the
 * number of n ≤ x with every n + hᵢ prime is asymptotic to
 *
 *     𝔖(H) ∫₂ˣ dt / (log t)^k,     𝔖(H) = ∏_p (1 − ν_p(H)/p) / (1 − 1/p)^k,
 *
 * where ν_p(H) is the number of residue classes mod p that H occupies. For twins 𝔖 = 2C₂.
 * This file counts constellations live (by their smallest member) and computes 𝔖 and the integral.
 */
import { primesUpTo } from '@/lib/abc/factor';
import { createPrimeStream, runPrimeStreamFor, streamProgress, MAX_SIEVE_LIMIT, type PrimeStream } from './sieve';

export interface Pattern {
  id: string;
  name: string;
  offsets: readonly number[];
}

export const PATTERNS: readonly Pattern[] = [
  { id: 'twin', name: 'twins (p, p + 2)', offsets: [0, 2] },
  { id: 'cousin', name: 'cousins (p, p + 4)', offsets: [0, 4] },
  { id: 'sexy', name: 'sexy pairs (p, p + 6)', offsets: [0, 6] },
  { id: 'triplet-a', name: 'triplets (p, p + 2, p + 6)', offsets: [0, 2, 6] },
  { id: 'triplet-b', name: 'triplets (p, p + 4, p + 6)', offsets: [0, 4, 6] },
  { id: 'quadruplet', name: 'quadruplets (p, p + 2, p + 6, p + 8)', offsets: [0, 2, 6, 8] },
];

/** The largest offset in any pattern: a prime’s patterns are settled once the sieve is this far past it. */
const REACH = 8;

/** The singular series 𝔖(H), as a product over the primes up to `limit` with an estimate of the tail. */
export function singularSeries(offsets: readonly number[], limit = 1_000_000): number {
  const H = [...new Set(offsets)];
  const k = H.length;
  let logS = 0;
  const primes = primesUpTo(Math.max(2, Math.floor(limit)));
  for (const p of primes) {
    const used = new Set(H.map((h) => ((h % p) + p) % p)).size;
    if (used >= p) return 0;
    logS += Math.log1p(-used / p) - k * Math.log1p(-1 / p);
  }
  // For p beyond every difference, the factor is 1 − C(k,2)/p² + O(1/p³), and
  // Σ_{p>P} 1/p² ≈ ∫_P^∞ dt/(t² log t) = E₁(log P) ≈ (1/(P L))(1 − 1/L + 2/L² − 6/L³), L = log P.
  const P = primes[primes.length - 1];
  const L = Math.log(P);
  logS -= (((k * (k - 1)) / 2) / (P * L)) * (1 - 1 / L + 2 / (L * L) - 6 / (L * L * L));
  return Math.exp(logS);
}

/** ∫₂ˣ dt / (log t)^k by Simpson’s rule in u = log t. */
export function logIntegral(x: number, k: number, steps = 2000): number {
  if (!(x > 2)) return 0;
  const a = Math.log(2);
  const b = Math.log(x);
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (b - a) / n;
  let s = 0;
  for (let i = 0; i <= n; i++) {
    const u = a + i * h;
    const f = Math.exp(u) / u ** k;
    s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * f;
  }
  return (s * h) / 3;
}

/** The Hardy–Littlewood prediction for constellations with smallest member ≤ x. */
export function constellationPrediction(offsets: readonly number[], x: number, series = singularSeries(offsets)): number {
  return series * logIntegral(x, new Set(offsets).size);
}

export interface ConstellationSnapshot {
  x: number;
  /** counts[i]: constellations of PATTERNS[i] with smallest member ≤ x. */
  counts: number[];
}

export interface ConstellationScan {
  stream: PrimeStream;
  limit: number;
  checkpoints: number[];
  nextCheckpoint: number;
  snapshots: ConstellationSnapshot[];
  counts: number[];
  /** Primes not yet settled (all within REACH of the newest). */
  window: number[];
  /** The largest smallest-member found for each pattern so far, for display. */
  latest: number[];
}

export function createConstellationScan(checkpoints: readonly number[]): ConstellationScan {
  const cps = [...new Set(checkpoints.map((x) => Math.floor(x)))].filter((x) => x >= 2 && x <= MAX_SIEVE_LIMIT).sort((a, b) => a - b);
  const limit = cps.length ? cps[cps.length - 1] : 2;
  return {
    stream: createPrimeStream(limit + REACH),
    limit,
    checkpoints: cps,
    nextCheckpoint: 0,
    snapshots: [],
    counts: PATTERNS.map(() => 0),
    window: [],
    latest: PATTERNS.map(() => 0),
  };
}

/** Settle the oldest prime in the window: all primes up to p + REACH are known. */
function settle(s: ConstellationScan, p: number) {
  while (s.nextCheckpoint < s.checkpoints.length && s.checkpoints[s.nextCheckpoint] < p) {
    s.snapshots.push({ x: s.checkpoints[s.nextCheckpoint], counts: s.counts.slice() });
    s.nextCheckpoint++;
  }
  if (p > s.limit) return;
  const w = s.window;
  PATTERNS.forEach((pat, i) => {
    for (const h of pat.offsets) if (h > 0 && !w.includes(p + h)) return;
    s.counts[i]++;
    s.latest[i] = p;
  });
}

function flushSnapshots(s: ConstellationScan) {
  while (s.nextCheckpoint < s.checkpoints.length) {
    s.snapshots.push({ x: s.checkpoints[s.nextCheckpoint], counts: s.counts.slice() });
    s.nextCheckpoint++;
  }
}

/** Scan for up to `budgetMs`; true while there is more to do. */
export function runConstellationScanFor(s: ConstellationScan, budgetMs: number): boolean {
  const more = runPrimeStreamFor(s.stream, budgetMs, (q) => {
    s.window.push(q);
    while (s.window.length && s.window[0] < q - REACH) {
      settle(s, s.window[0]);
      s.window.shift();
    }
  });
  if (!more) {
    while (s.window.length) {
      settle(s, s.window[0]);
      s.window.shift();
    }
    flushSnapshots(s);
  }
  return more;
}

export function constellationProgress(s: ConstellationScan): number {
  return streamProgress(s.stream);
}

/** Run to completion (tests). */
export function scanConstellations(checkpoints: readonly number[]): ConstellationScan {
  const s = createConstellationScan(checkpoints);
  while (runConstellationScanFor(s, 1e9));
  return s;
}
