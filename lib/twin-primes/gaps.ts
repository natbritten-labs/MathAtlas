/**
 * Gaps between consecutive primes: jumping champions, maximal gaps against Cramér's model, and
 * the model itself.
 *
 * A jumping champion for x is a most common gap between consecutive primes up to x. Odlyzko,
 * Rubinstein and Wolf (“Jumping champions”, Experimental Mathematics 8, 1999) gave evidence that the
 * champion is 6 from 947 to about 1.74 × 10^35, then 30, then 210 from about 10^425: the primorials.
 * Cramér (1936) modelled the primes as random, each n > 2 “prime” with probability 1/log n; the model
 * predicts maximal gaps near (log p)² but gets small gaps wrong, because it ignores divisibility.
 */
import { createPrimeStream, runPrimeStreamFor, type PrimeStream } from './sieve';

export interface ChampionRecord {
  /** The prime at which the set of champions changed (gaps counted with upper end ≤ x). */
  x: number;
  champions: number[];
}

export interface GapScan {
  stream: PrimeStream;
  limit: number;
  prev: number;
  counts: number[];
  /** Every change in the set of jumping champions, in order. */
  history: ChampionRecord[];
  best: number;
}

export function createGapScan(limit: number): GapScan {
  const L = Math.max(3, Math.floor(limit));
  return { stream: createPrimeStream(L), limit: L, prev: 0, counts: [], history: [], best: 0 };
}

function championsOf(counts: number[], best: number): number[] {
  const out: number[] = [];
  counts.forEach((c, g) => c === best && c > 0 && out.push(g));
  return out;
}

function visitGap(s: GapScan, q: number) {
  if (s.prev > 0) {
    const g = q - s.prev;
    while (s.counts.length <= g) s.counts.push(0);
    const c = ++s.counts[g];
    if (c >= s.best) {
      const last = s.history[s.history.length - 1];
      if (c > s.best) {
        s.best = c;
        // A new outright leader, unless it was already the sole champion.
        if (!last || last.champions.length !== 1 || last.champions[0] !== g) s.history.push({ x: q, champions: [g] });
      } else {
        // A tie: the champion set grows.
        s.history.push({ x: q, champions: championsOf(s.counts, s.best) });
      }
    }
  }
  s.prev = q;
}

export function runGapScanFor(s: GapScan, budgetMs: number): boolean {
  return runPrimeStreamFor(s.stream, budgetMs, (q) => visitGap(s, q));
}

export function scanGaps(limit: number): GapScan {
  const s = createGapScan(limit);
  while (runGapScanFor(s, 1e9));
  return s;
}

/** The current jumping champions. */
export function currentChampions(s: GapScan): number[] {
  return championsOf(s.counts, s.best);
}

/** The first x from which 6 has been the sole champion ever since (within the scan). */
export function sixReignStart(s: GapScan): number | null {
  for (let i = s.history.length - 1; i >= 0; i--) {
    const h = s.history[i];
    if (h.champions.length === 1 && h.champions[0] === 6) {
      // Make sure no later entry dethroned it.
      if (s.history.slice(i + 1).every((r) => r.champions.length === 1 && r.champions[0] === 6)) return h.x;
    }
  }
  return null;
}

/** Natural log of a decimal integer string (for primes beyond 2^53). */
export function lnDecimal(p: string): number {
  const digits = p.replace(/^0+/, '');
  if (digits.length <= 15) return Math.log(Number(digits));
  return Math.log(Number(digits.slice(0, 15))) + (digits.length - 15) * Math.LN10;
}

export interface GapMeasures {
  /** g / log p: how many average gaps long the gap is. */
  merit: number;
  /** g / (log p)²: Cramér's conjecture says this stays bounded. */
  csg: number;
}

export function gapMeasures(p: string, gap: number): GapMeasures {
  const L = lnDecimal(p);
  return { merit: gap / L, csg: gap / (L * L) };
}

/** Granville's 2e^−γ ≈ 1.1229: his refinement of Cramér suggests the ratio g/(log p)² exceeds this infinitely often. */
export const GRANVILLE_CONSTANT = 2 * Math.exp(-0.5772156649015329);

/** A small seeded random generator (mulberry32), so the model gives the same primes for the same seed. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ModelStats {
  N: number;
  count: number;
  /** Pairs n, n + 2 both chosen. */
  twins: number;
  /** Consecutive chosen numbers one apart, impossible among real primes after 3. */
  oddGaps: number;
  maxGap: number;
  maxGapAt: number;
  /** counts[g] for g ≤ 40. */
  gapCounts: number[];
}

/**
 * Cramér's random model up to N: 2 is in, and each n ≥ 3 is chosen with probability 1/log n.
 * The "Granville" variant keeps only odd n, with probability 2/log n, a first step towards honesty.
 */
export function cramerModel(Nin: number, seed: number, oddOnly = false): ModelStats {
  const N = Math.max(10, Math.min(20_000_000, Math.floor(Nin)));
  const rand = mulberry32(seed);
  let prev = 2;
  let count = 1;
  let twins = 0;
  let oddGaps = 0;
  let maxGap = 0;
  let maxGapAt = 2;
  const gapCounts = new Array(41).fill(0);
  let prev2 = -10;
  for (let n = 3; n <= N; n++) {
    if (oddOnly && n % 2 === 0) continue;
    const prob = oddOnly ? 2 / Math.log(n) : 1 / Math.log(n);
    if (rand() < prob) {
      const g = n - prev;
      if (g <= 40) gapCounts[g]++;
      if (g % 2 === 1 && prev > 2) oddGaps++;
      if (g > maxGap) {
        maxGap = g;
        maxGapAt = prev;
      }
      if (n - 2 === prev || n - 2 === prev2) twins++;
      prev2 = prev;
      prev = n;
      count++;
    }
  }
  return { N, count, twins, oddGaps, maxGap, maxGapAt, gapCounts };
}
