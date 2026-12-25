/**
 * A quadratic sieve small enough to watch. For x just above √n, the value x² − n is much smaller than n.
 * Values that break into small primes alone are multiplied together until every exponent is even. The
 * product is then a square, so X² ≡ Y² (mod n), and gcd(X − Y, n) often splits n.
 */
import { gcdB, isPrimeB, modB } from './big';
import { sieveOfEratosthenes } from './primes';

const PRIMES = sieveOfEratosthenes(300);

export interface Relation { x: number; value: number; /** Exponent of each prime of the base. */ powers: number[] }
export interface SmallSieve {
  n: number;
  /** The first x, the least whole number whose square is above n. */
  first: number;
  /** x² − n for x = first, first + 1, … */
  values: number[];
  /** The primes for which n is a square, with the remainders of x that make p divide x² − n. */
  base: { p: number; roots: number[] }[];
  /** left[k][i] is what remains of values[i] once the first k primes have been divided out. */
  left: number[][];
  relations: Relation[];
}

/** The most digits the page accepts. */
export const SIEVE_DIGITS = 9;
/** Rows wanted beyond the number of primes. Each extra row gives another combination to try. */
const SPARE = 4;

/** The sieve with a given number of primes, over as few values as give enough relations, or null. */
function attempt(n: number, primes: number, longest: number): SmallSieve | null {
  const base: SmallSieve['base'] = [];
  for (const p of PRIMES) {
    const roots = Array.from({ length: p }, (_, r) => r).filter((r) => (r * r - n) % p === 0);
    if (roots.length) base.push({ p, roots });
    if (base.length === primes) break;
  }
  const first = Math.floor(Math.sqrt(n)) + 1;
  const relations: Relation[] = [];
  let reach = 0;
  while (reach < longest && relations.length < base.length + SPARE) {
    const x = first + reach++;
    let rest = x * x - n;
    const powers = base.map(({ p }) => { let e = 0; while (rest % p === 0) { rest /= p; e++; } return e; });
    if (rest === 1) relations.push({ x, value: x * x - n, powers });
  }
  if (relations.length < base.length + SPARE) return null;
  const values = Array.from({ length: reach }, (_, i) => (first + i) ** 2 - n);
  const left = [values];
  for (const { p, roots } of base) {
    const next = left[left.length - 1].slice();
    // The sieve: p divides every p-th value from each root, and no others.
    for (const r of roots) for (let i = (((r - first) % p) + p) % p; i < reach; i += p) while (next[i] % p === 0) next[i] /= p;
    left.push(next);
  }
  return { n, first, values, base, left, relations };
}

/** Sets the sieve up for an odd composite n, choosing the smallest base that leads to a factor. */
export function smallSieve(n: number): SmallSieve | { error: string } {
  if (!Number.isSafeInteger(n) || n < 1000 || String(n).length > SIEVE_DIGITS) return { error: `use a number of 4 to ${SIEVE_DIGITS} digits` };
  if (isPrimeB(BigInt(n))) return { error: 'that is prime, so there is nothing to find' };
  const small = [2, 3, 5, 7, 11, 13].find((p) => n % p === 0);
  if (small) return { error: `${small} divides that, which trial division finds at once` };
  for (let k = 2; ; k++) {
    const root = Math.round(n ** (1 / k));
    if (root < 17) break;
    if (root ** k === n) return { error: `that is ${root} to the power ${k}, which a root finds at once` };
  }
  for (const [room, most] of [[24, 14], [60, 18], [200, 20]]) {
    for (let primes = 4; primes <= most; primes++) {
      const s = attempt(n, primes, room * primes);
      if (s && combinations(s).some((rows) => combine(s, rows).factor)) return s;
    }
  }
  return { error: 'too few of its values break up for this small sieve' };
}

/**
 * Independent choices of relations whose product has only even exponents, shortest first, found by
 * elimination on the parities.
 */
export function combinations({ relations }: SmallSieve): number[][] {
  const rows = relations.map((r, i) => ({ odd: r.powers.map((e) => e % 2), mask: new Set([i]) }));
  const pivots: typeof rows = [];
  const out: number[][] = [];
  for (const row of rows) {
    for (const p of pivots) {
      if (!row.odd[p.odd.indexOf(1)]) continue;
      row.odd = row.odd.map((v, k) => v ^ p.odd[k]);
      for (const i of p.mask) if (!row.mask.delete(i)) row.mask.add(i);
    }
    if (row.odd.includes(1)) pivots.push(row);
    else out.push([...row.mask].sort((a, b) => a - b));
  }
  return out.sort((a, b) => a.length - b.length || a[0] - b[0]);
}

export interface Combination {
  /** Exponents of the product of the chosen values. */
  powers: number[];
  square: boolean;
  /** The product of the x and the square root of the product of the values, both mod n. Only for a square. */
  X: number;
  Y: number;
  /** A proper factor of n, or null. */
  factor: number | null;
}

/** Multiply the chosen relations together. */
export function combine({ n, base, relations }: SmallSieve, chosen: readonly number[]): Combination {
  const powers = base.map((_, k) => chosen.reduce((s, i) => s + relations[i].powers[k], 0));
  const square = chosen.length > 0 && powers.every((e) => e % 2 === 0);
  if (!square) return { powers, square, X: 0, Y: 0, factor: null };
  const N = BigInt(n);
  const X = chosen.reduce((s, i) => modB(s * BigInt(relations[i].x), N), BigInt(1));
  const Y = powers.reduce((s, e, k) => modB(s * BigInt(base[k].p) ** BigInt(e / 2), N), BigInt(1));
  const g = Number(gcdB(X - Y, N));
  return { powers, square, X: Number(X), Y: Number(Y), factor: g > 1 && g < n ? g : null };
}
