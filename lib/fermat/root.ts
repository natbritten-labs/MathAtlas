import { ONE, ZERO } from '@/lib/abc/bigint';

/**
 * ⌊n^(1/k)⌋ exactly, for whole n ≥ 0 of any size. Newton's method started from a power of two that is
 * certainly above the root, so it falls straight to the answer however many digits the root has.
 */
export function iroot(n: bigint, k: number): bigint {
  if (n < ZERO || !Number.isInteger(k) || k < 1) throw new RangeError('iroot needs n ≥ 0 and k ≥ 1');
  if (n === ZERO || k === 1) return n;
  const K = BigInt(k);
  let x = ONE << BigInt(Math.floor((n.toString(2).length - 1) / k) + 1);
  for (;;) {
    const y = ((K - ONE) * x + n / x ** (K - ONE)) / K;
    if (y >= x) return x;
    x = y;
  }
}
