/**
 * A world with random “primes”: every odd number m ≥ 3 is chosen independently with probability
 * 2/log m (at most 1), as often as the real primes among the odd numbers. Even numbers that are not a sum of two
 * chosen numbers are the failures of that world.
 *
 * With μ expected pairs, the chance that n has none is about e^−μ, so the number of failures past
 * N is about Σ e^−μ(n), which converges very fast.
 */
import { mulberry32 } from '@/lib/twin-primes/constant';

export const chance = (m: number): number => (m < 3 || m % 2 === 0 ? 0 : Math.min(1, 2 / Math.log(m)));

/** One random world up to N, as a table like primeTable. */
export function randomWorld(N: number, seed: number, keep = 1): Uint8Array {
  const rng = mulberry32(seed);
  const out = new Uint8Array(N + 1);
  for (let m = 3; m <= N; m += 2) out[m] = rng() < chance(m) * keep ? 1 : 0;
  return out;
}

/** Even n from 6 to N with no pair in the table. */
export function failures(table: Uint8Array, N = table.length - 1): number[] {
  const out: number[] = [];
  next: for (let n = 6; n <= N; n += 2) {
    for (let p = 3; 2 * p <= n; p += 2) if (table[p] && table[n - p]) continue next;
    out.push(n);
  }
  return out;
}

/** The exact chance that the even number n fails in a random world, keeping each “prime” with chance `keep`. */
export function failureChance(n: number, keep = 1): number {
  let logs = 0;
  for (let p = 3; 2 * p < n; p += 2) logs += Math.log1p(-chance(p) * chance(n - p) * keep * keep);
  let out = Math.exp(logs);
  if ((n / 2) % 2 === 1) out *= 1 - chance(n / 2) * keep;
  return out;
}

/** log₁₀ of the expected number of failing even numbers above N, by integrating e^−μ with μ = 2·n/(2·log² n). */
export function logExpectedFailures(N: number): number {
  // Random odd numbers: μ(n) ≈ Σ_{odd p < n/2} 4/(log p log(n−p)) ≈ n/log² n. Near N the sum is geometric in n/2.
  const L = Math.log(N);
  const mu = N / (L * L);
  const slope = (1 - 2 / L) / (L * L);
  return (-mu - Math.log(-Math.expm1(-2 * slope))) / Math.LN10;
}
