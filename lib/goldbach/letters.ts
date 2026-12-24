/**
 * What Goldbach and Euler wrote, and which numbers each version covers.
 *
 * Goldbach to Euler, 7 June 1742; Euler to Goldbach, 30 June 1742 (Fuss, Correspondance
 * mathématique et physique, 1843, vol. 1; Euler, Opera Omnia IV A 4). Goldbach counted 1 as prime.
 */
import { primeTable } from './partitions';

export type Version = 'text' | 'margin' | 'euler' | 'modern-two' | 'modern-three';

/** The fewest primes (with 1 allowed or not) adding to each n ≤ N; 0 if impossible. Index 0 is 0. */
export function fewestPrimes(N: number, one: boolean): Uint8Array {
  const table = primeTable(N);
  if (one && N >= 1) table[1] = 1;
  const parts: number[] = [];
  for (let i = 1; i <= N; i++) if (table[i]) parts.push(i);
  const out = new Uint8Array(N + 1);
  for (let n = 1; n <= N; n++) {
    if (table[n]) {
      out[n] = 1;
      continue;
    }
    let best = 0;
    for (const p of parts) {
      if (p >= n) break;
      const rest = out[n - p];
      if (rest && (!best || rest + 1 < best)) best = rest + 1;
      if (best === 2) break;
    }
    out[n] = best;
  }
  return out;
}

/** Can n be written with exactly k primes (1 allowed or not)? Returns such a list, or null. */
export function exactlyK(n: number, k: number, one: boolean, table = primeTable(Math.max(2, n))): number[] | null {
  const prime = (m: number) => (m === 1 ? one : m >= 2 && table[m] === 1);
  const go = (rest: number, left: number, top: number): number[] | null => {
    if (left === 1) return rest <= top && prime(rest) ? [rest] : null;
    for (let p = Math.min(top, rest - (left - 1)); p * left >= rest && p >= 1; p--) {
      if (!prime(p)) continue;
      const tail = go(rest - p, left - 1, p);
      if (tail) return [p, ...tail];
    }
    return null;
  };
  return n < 1 ? null : go(n, k, n);
}
