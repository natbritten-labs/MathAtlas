/**
 * Pólya's question of 1919: among the whole numbers from 1 to x, do at least half have an odd
 * number of prime factors (counted with repeats) for every x ≥ 2? In symbols,
 * L(x) = Σ_{n ≤ x} λ(n) ≤ 0. It holds without exception until x = 906,150,257 (Tanaka, 1980).
 * Haselgrove proved in 1958 that it must fail somewhere; Lehman found a first case in 1960.
 *
 * L is computed exactly, two ways: by sieving, and by the identity Σ_{d ≤ x} L(x/d) = ⌊√x⌋,
 * which reaches 9 × 10⁸ in a fraction of a second.
 */
import { primesUpTo } from '@/lib/abc/factor';

/** The first x at which Pólya's inequality fails. */
export const FIRST_FAILURE = 906_150_257;

/** L(0..N) by a smallest-prime-factor sieve. */
export function liouvilleSums(N: number): Int32Array {
  const lambda = new Int8Array(N + 1);
  const primes: number[] = [];
  const out = new Int32Array(N + 1);
  if (N >= 1) lambda[1] = 1;
  // Linear sieve: 0 means not yet reached, so i is prime.
  for (let i = 2; i <= N; i++) {
    if (!lambda[i]) {
      lambda[i] = -1;
      primes.push(i);
    }
    for (const p of primes) {
      if (p * i > N) break;
      lambda[p * i] = -lambda[i] as -1 | 1;
      if (i % p === 0) break;
    }
  }
  for (let i = 1; i <= N; i++) out[i] = out[i - 1] + lambda[i];
  return out;
}

/** L(x) for one large x. */
export function liouvilleSum(x: number): number {
  const cut = Math.max(1000, Math.ceil(x ** (2 / 3)));
  const small = liouvilleSums(Math.min(x, cut));
  if (x <= cut) return small[x];
  const big = new Map<number, number>();
  const get = (v: number) => (v <= cut ? small[v] : big.get(v)!);
  // Every value needed has the form ⌊x/k⌋; fill them in increasing order.
  for (let k = Math.floor(x / cut); k >= 1; k--) {
    const v = Math.floor(x / k);
    if (v <= cut) continue;
    let s = Math.floor(Math.sqrt(v));
    for (let d = 2; d <= v; ) {
      const q = Math.floor(v / d);
      const last = Math.floor(v / q);
      s -= (last - d + 1) * get(q);
      d = last + 1;
    }
    big.set(v, s);
  }
  return big.get(x)!;
}

/** L(x) for lo ≤ x < lo + length, given nothing but lo. */
export function liouvilleWindow(lo: number, length: number): Int32Array {
  const hi = lo + length - 1;
  const rest = new Float64Array(length);
  const odd = new Uint8Array(length);
  for (let i = 0; i < length; i++) rest[i] = lo + i;
  for (const p of primesUpTo(Math.floor(Math.sqrt(hi)))) {
    for (let m = Math.ceil(lo / p) * p; m <= hi; m += p) {
      const i = m - lo;
      while (rest[i] % p === 0) {
        rest[i] /= p;
        odd[i] ^= 1;
      }
    }
  }
  const out = new Int32Array(length);
  let s = lo > 1 ? liouvilleSum(lo - 1) : 0;
  for (let i = 0; i < length; i++) {
    if (rest[i] > 1) odd[i] ^= 1;
    s += odd[i] ? -1 : 1;
    out[i] = s;
  }
  return out;
}
