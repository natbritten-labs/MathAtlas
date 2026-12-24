/**
 * Sieving for Goldbach.
 *
 * Fix an even N and look at the numbers N − p, one for each prime p < N. If one of them is prime,
 * N is a sum of two primes. A sieve removes those with a small prime factor. What it cannot do is
 * tell whether a survivor has an odd or an even number of prime factors (Selberg's parity barrier).
 */
import { factorNumber, primesUpTo } from '@/lib/abc/factor';
import { omegaTable } from '@/lib/twin-primes/omega';
import { primeTable } from './partitions';
import { TWIN_PRIME_CONSTANT } from './series';

export interface Partner {
  p: number;
  m: number;
  /** Prime factors of m = N − p, with repeats. */
  omega: number;
}

/** N − p for every odd prime p < N − 1 not dividing N. */
export function partners(N: number, omega = omegaTable(N)): Partner[] {
  const table = primeTable(N);
  const out: Partner[] = [];
  for (let p = 3; p < N - 1; p += 2) if (table[p] && N % p !== 0) out.push({ p, m: N - p, omega: omega[N - p] });
  return out;
}

export interface SumSieveStep {
  z: number;
  /** m in [1, N − 1] with neither m nor N − m divisible by a prime ≤ z. */
  left: number;
  /** N · ∏_{q ≤ z} (1 − ν(q)/q), where ν(q) = 1 if q | N and 2 otherwise. */
  predicted: number;
}

/** Sieve both numbers of the pair (m, N − m) by the primes up to z, one prime at a time. */
export function sieveTheSum(N: number, zMax = Math.floor(Math.sqrt(N))): { steps: SumSieveStep[]; survivors: Uint8Array } {
  const open = new Uint8Array(N).fill(1);
  open[0] = 0;
  let predicted = N - 1;
  let left = N - 1;
  const steps: SumSieveStep[] = [{ z: 1, left, predicted }];
  for (const q of primesUpTo(zMax)) {
    for (const start of [0, N % q]) {
      for (let m = start; m < N; m += q) {
        left -= open[m];
        open[m] = 0;
      }
    }
    predicted *= 1 - (N % q === 0 ? 1 : 2) / q;
    steps.push({ z: q, left, predicted });
  }
  return { steps, survivors: open };
}

export interface ParityRow {
  d: number;
  /** Partners with an even or an odd number of prime factors that d divides. */
  even: number;
  odd: number;
}

/** How often each d divides N − p, for the partners with even Ω and with odd Ω. All a sieve gets to see. */
export function parityRows(list: readonly Partner[], ds: readonly number[]): ParityRow[] {
  return ds.map((d) => {
    let even = 0;
    let odd = 0;
    for (const { m, omega } of list) {
      if (m % d) continue;
      if (omega % 2) odd++;
      else even++;
    }
    return { d, even, odd };
  });
}

/**
 * Guess whether m has an even or odd number of prime factors, knowing only its prime factors ≤ z.
 * For each value of (known factors, size class of what is left) the best fixed guess is learnt from the sample itself,
 * so the score is an upper limit on what any rule using that knowledge can achieve there.
 */
export function bestGuessScore(from: number, count: number, z: number): { right: number; settled: number } {
  const primes = primesUpTo(Math.floor(z));
  const seen = new Map<string, [number, number]>();
  let settled = 0;
  for (let m = from; m < from + count; m++) {
    let rest = m;
    let known = 0;
    for (const p of primes) {
      while (rest % p === 0) {
        rest /= p;
        known++;
      }
      if (rest === 1) break;
    }
    // What is left has all its prime factors above z, so it has at most log(rest)/log(z) of them.
    const most = rest === 1 ? 0 : Math.floor(Math.log(rest) / Math.log(Math.max(2, z + 1)) + 1e-9);
    const extra = rest === 1 ? 0 : factorNumber(rest).reduce((s, [, e]) => s + e, 0);
    if (most <= 1) settled++;
    const key = `${known % 2}|${most}`;
    const cell = seen.get(key) ?? [0, 0];
    cell[(known + extra) % 2]++;
    seen.set(key, cell);
  }
  let right = 0;
  for (const [a, b] of seen.values()) right += Math.max(a, b);
  return { right: right / count, settled: settled / count };
}

/* ------------------------------------------------------------------ Chen */

export type PartnerKind = 'prime' | 'two' | 'more';
export const kindOf = (omega: number): PartnerKind => (omega === 1 ? 'prime' : omega === 2 ? 'two' : 'more');

/** Primes p < N by the kind of N − p. */
export function chenCount(list: readonly Partner[]): Record<PartnerKind, number> {
  const out = { prime: 0, two: 0, more: 0 };
  for (const x of list) out[kindOf(x.omega)]++;
  return out;
}

/** Chen's lower bound: 0.67 · N/(log N)² · ∏(p − 1)/(p − 2) · C₂, for large even N (Chen 1973). */
export function chenBound(N: number): number {
  const boost = factorNumber(N).reduce((s, [p]) => (p === 2 ? s : (s * (p - 1)) / (p - 2)), 1);
  return (0.67 * TWIN_PRIME_CONSTANT * boost * N) / Math.log(N) ** 2;
}

export interface Weighted {
  p: number;
  m: number;
  factors: number[];
  /** Penalties: ½ for each prime factor in [z, y), counted with repeats, and ½ if m is a product of three primes shaped p₁ < y ≤ p₂ ≤ p₃. */
  middle: number;
  triple: boolean;
  weight: number;
}

/**
 * Chen's weights. Start from the partners with no prime factor below z = N^(1/10) and give each
 *     w = 1 − ½ #{prime factors in [N^(1/10), N^(1/3))} − ½ [m = p₁p₂p₃ with z ≤ p₁ < y ≤ p₂ ≤ p₃].
 * Chen counts distinct factors here and shows that repeated ones are rare. At the sizes of a demo
 * they are not rare, so repeats are charged in full. The weight can only drop, and a positive one
 * then forces m to have at most two prime factors, with no exceptions.
 */
export function chenWeights(N: number, list = partners(N)): { z: number; y: number; items: Weighted[]; total: number; discarded: number } {
  const z = N ** 0.1;
  const y = Math.cbrt(N);
  const items: Weighted[] = [];
  let total = 0;
  let discarded = 0;
  for (const { p, m } of list) {
    const pairs = factorNumber(m);
    if (m === 1 || pairs[0][0] < z) {
      discarded++;
      continue;
    }
    const factors = pairs.flatMap(([q, e]) => Array<number>(e).fill(q));
    const middle = factors.filter((q) => q < y).length;
    const triple = factors.length === 3 && factors[0] < y && factors[1] >= y;
    const weight = 1 - middle / 2 - (triple ? 0.5 : 0);
    total += weight;
    items.push({ p, m, factors, middle, triple, weight });
  }
  return { z, y, items, total, discarded };
}

/** m with at most a prime factors and N − m with at most b, both free of primes ≤ z: the shape “a + b”. */
export function smallestShape(N: number, a: number, b: number, omega: Uint8Array): [number, number] | null {
  for (let m = 2; m <= N - 2; m++) if (omega[m] <= a && omega[N - m] <= b) return [m, N - m];
  return null;
}
