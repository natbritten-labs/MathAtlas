/** Primes near very large numbers, and the deserts between them. */
import { isPrimeB } from './big';
import { sieveOfEratosthenes } from './primes';

const SMALL = sieveOfEratosthenes(2000);

/** Which of the numbers from, from + 1, …, from + length − 1 are prime. Sieves by small primes first, then tests what is left. */
export function primesFrom(from: bigint, length: number): boolean[] {
  const open = new Array<boolean>(length).fill(true);
  for (const p of SMALL) {
    const first = (p - Number(from % BigInt(p))) % p;
    for (let i = first; i < length; i += p) if (from + BigInt(i) !== BigInt(p)) open[i] = false;
  }
  return open.map((o, i) => o && isPrimeB(from + BigInt(i)));
}

/** Natural logarithm of a positive whole number of any size. */
export function lnB(n: bigint): number {
  const s = n.toString();
  return Math.log(Number(s.slice(0, 15))) + Math.max(0, s.length - 15) * Math.LN10;
}

/** The next prime after n. */
export function primeAfter(n: bigint): bigint {
  for (let from = n + BigInt(1); ; from += BigInt(400)) {
    const i = primesFrom(from, 400).indexOf(true);
    if (i >= 0) return from + BigInt(i);
  }
}

export const factorialB = (n: number): bigint => { let v = BigInt(1); for (let k = 2; k <= n; k++) v *= BigInt(k); return v; };

/**
 * Record gaps: no longer run of composites starts lower. From Tomás Oliveira e Silva’s and Thomas Nicely’s
 * tables, https://sweet.ua.pt/tos/gaps.html. The tests check that each really is a gap between primes.
 */
export const RECORD_GAPS: readonly { from: bigint; gap: number }[] = ([[113, 14], [1327, 34], [31397, 72], [370261, 112], [2010733, 148], [20831323, 210], ['1693182318746371', 1132], ['1425172824437699411', 1476]] as const).map(([from, gap]) => ({ from: BigInt(from), gap }));

/** How often each prime up to 2n divides the middle binomial coefficient C(2n, n) (Legendre’s count). */
export function middleBinomial(n: number, primes: readonly number[]): { p: number; e: number }[] {
  const out: { p: number; e: number }[] = [];
  for (const p of primes) {
    if (p > 2 * n) break;
    let e = 0;
    for (let q = p; q <= 2 * n; q *= p) e += Math.floor((2 * n) / q) - 2 * Math.floor(n / q);
    if (e) out.push({ p, e });
  }
  return out;
}
