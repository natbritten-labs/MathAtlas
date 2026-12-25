/** Multiplying round a clock: orbits, orders, primitive roots, repeating decimals and necklaces. */
import { gcd } from './divisibility';
import { primeFactorization } from './primes';

/** Every cycle of x → g·x on the residues that share no factor with m, starting with the one through 1. Null if g shares a factor with m. */
export function multiplierCycles(g: number, m: number): number[][] | null {
  if (m < 2 || gcd(g, m) !== 1) return null;
  const seen = new Uint8Array(m);
  const cycles: number[][] = [];
  for (let s = 1; s < m; s++) {
    if (seen[s] || gcd(s, m) !== 1) continue;
    const cycle: number[] = [];
    for (let x = s; !seen[x]; x = (x * g) % m) {
      seen[x] = 1;
      cycle.push(x);
    }
    cycles.push(cycle);
  }
  return cycles;
}

/** The least k ≥ 1 with g^k ≡ 1 mod m, or 0 when there is none. m below 2^26. */
export function orderOf(g: number, m: number): number {
  if (m === 1) return 1;
  if (gcd(g, m) !== 1) return 0;
  let k = 1;
  for (let x = g % m; x !== 1; x = (x * g) % m) k++;
  return k;
}

const powMod = (g: number, e: number, m: number) => {
  let r = 1 % m;
  for (let b = g % m; e > 0; e = Math.floor(e / 2), b = (b * b) % m) if (e % 2) r = (r * b) % m;
  return r;
};

/** Whether g generates every nonzero residue modulo the prime p (p below 2^26). */
export function isPrimitiveRoot(g: number, p: number): boolean {
  if (g % p === 0) return false;
  return primeFactorization(p - 1).factors.every(({ prime }) => powMod(g, (p - 1) / prime, p) !== 1);
}

/** 1/n written in a base: digits before the repeat, then the block that repeats (empty when it ends). */
export function expansionOfReciprocal(n: number, base: number): { lead: number[]; cycle: number[]; remainders: number[] } {
  const at = new Map<number, number>();
  const digits: number[] = [];
  const remainders: number[] = [];
  let r = 1 % n;
  while (r && !at.has(r)) {
    at.set(r, digits.length);
    remainders.push(r);
    digits.push(Math.floor((r * base) / n));
    r = (r * base) % n;
  }
  const start = r ? at.get(r)! : digits.length;
  return { lead: digits.slice(0, start), cycle: digits.slice(start), remainders };
}

/** Repeated squaring: for each binary digit of e from the top, the running power. */
export function squaringLadder(base: bigint, e: bigint, m: bigint): { bit: number; exponent: bigint; value: bigint }[] {
  let [value, exponent] = [BigInt(1) % m, BigInt(0)];
  return [...e.toString(2)].map((ch) => {
    const bit = Number(ch);
    value = (value * value) % m;
    exponent *= BigInt(2);
    if (bit) {
      value = (value * (((base % m) + m) % m)) % m;
      exponent += BigInt(1);
    }
    return { bit, exponent, value };
  });
}

/** All strings of n beads in c colours, grouped into classes that rotate into each other. */
export function necklaces(n: number, c: number): number[][][] {
  const total = c ** n;
  const seen = new Uint8Array(total);
  const classes: number[][][] = [];
  for (let code = 0; code < total; code++) {
    if (seen[code]) continue;
    const group: number[][] = [];
    for (let v = code; !seen[v]; v = Math.floor(v / c) + (v % c) * c ** (n - 1)) {
      seen[v] = 1;
      group.push(Array.from({ length: n }, (_, i) => Math.floor(v / c ** (n - 1 - i)) % c));
    }
    classes.push(group);
  }
  return classes;
}

/**
 * The share of primes p for which `base` is a primitive root, by Hooley's 1967 formula (proved there
 * from the Riemann hypothesis for certain number fields). Artin's constant, 0.3739558…, times a correction.
 */
export function artinShare(base: number): number {
  const parts = primeFactorization(base).factors;
  const h = parts.reduce((g, f) => gcd(g, f.exponent), 0);
  if (h % 2 === 0) return 0;
  const odd = parts.filter((f) => f.exponent % 2).map((f) => f.prime);
  const free = odd.reduce((a, b) => a * b, 1);
  let share = 0.3739558136192022880547;
  for (const { prime: q } of primeFactorization(h).factors) share *= (1 - 1 / (q - 1)) / (1 - 1 / (q * (q - 1)));
  if (free % 4 === 1) share *= 1 - (odd.length % 2 ? -1 : 1) * odd.reduce((v, q) => v / (h % q === 0 ? q - 2 : q * q - q - 1), 1);
  return share;
}
