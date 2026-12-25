/** Logarithms of positive fractions: which are combinations of the others, and the web of possible relations. */
import { primesOf } from './algebraic';
import { kernel, type Rat, rat, rowReduce } from './rational';

export interface LogTable {
  primes: bigint[];
  /** exponents[i][k]: the power of primes[k] in number i. */
  exponents: number[][];
  rank: number;
  /** Positions of numbers whose logarithms are new, scanning from the start. */
  fresh: number[];
  /** Whole-number exponents m with Π number^m = 1, one list for each number that is not new. */
  relations: bigint[][];
}

export function logTable(numbers: readonly Rat[]): LogTable {
  const powers = numbers.map((r) => {
    const m = new Map<bigint, number>();
    for (const [p, k] of primesOf(r.n)) m.set(p, k);
    for (const [p, k] of primesOf(r.d)) m.set(p, (m.get(p) ?? 0) - k);
    return m;
  });
  const primes = [...new Set(powers.flatMap((m) => [...m.keys()]))].sort((a, b) => (a < b ? -1 : 1));
  const exponents = powers.map((m) => primes.map((p) => m.get(p) ?? 0));
  const byPrime = primes.map((_, k) => exponents.map((e) => rat(e[k])));
  const { pivots } = primes.length ? rowReduce(byPrime) : { pivots: [] as number[] };
  return { primes, exponents, rank: pivots.length, fresh: pivots, relations: kernel(byPrime, numbers.length) };
}

/** "12/5", "7" or "0.6" as a positive fraction, or a reason why not. */
export function readFraction(text: string): Rat | string {
  const m = /^\s*(\d{1,9})(?:\s*\/\s*(\d{1,9})|\.(\d{1,6}))?\s*$/.exec(text);
  if (!m) return 'Type a positive whole number or a fraction like 9/8';
  if (m[2] && !Number(m[2])) return 'The bottom of a fraction cannot be 0';
  const r = m[3] ? rat(BigInt(m[1] + m[3]), BigInt(10 ** m[3].length)) : rat(BigInt(m[1]), BigInt(m[2] ?? 1));
  return r.n > BigInt(0) ? r : 'The number must be larger than 0';
}

/* ------------------------------------------------------------ the web of relations */

/** Lines a + b·u + c·v = 0 with whole coefficients up to `size`, each once, that enter the window round (u, v). */
export function linesNear(u: number, v: number, half: number, size: number): { a: number; b: number; c: number; offset: number }[] {
  const out: { a: number; b: number; c: number; offset: number }[] = [];
  for (let b = 0; b <= size; b++) {
    for (let c = b ? -size : 1; c <= size; c++) {
      const mid = -(b * u + c * v);
      const slack = (Math.abs(b) + Math.abs(c)) * half;
      for (let a = Math.max(-size, Math.ceil(mid - slack)); a <= Math.min(size, Math.floor(mid + slack)); a++) {
        if (gcd3(a, b, c) !== 1) continue;
        out.push({ a, b, c, offset: Math.abs(a - mid) / Math.hypot(b, c) });
      }
    }
  }
  return out;
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const gcd3 = (a: number, b: number, c: number) => gcd(gcd(a, b), c);

export type Conic = readonly [x2: number, xy: number, xz: number, y2: number, yz: number, z2: number];
/** Curves q(1, u, v) = 0 for quadratic q in log 2, log 3, log 5 with whole coefficients up to `size`, near a point. */
export function conicsNear(u: number, v: number, half: number, size: number): { q: Conic; offset: number }[] {
  const out: { q: Conic; offset: number }[] = [];
  const S = 2 * size + 1;
  const total = S ** 5;
  for (let k = 0; k < total; k++) {
    let r = k;
    const d = (): number => {
      const x = (r % S) - size;
      r = Math.floor(r / S);
      return x;
    };
    const [xy, xz, y2, yz, z2] = [d(), d(), d(), d(), d()];
    const at = xy * u + xz * v + y2 * u * u + yz * u * v + z2 * v * v;
    const x2 = -Math.round(at);
    if (Math.abs(x2) > size) continue;
    // Keep one of q and −q, and skip those that are a common multiple.
    const first = [z2, yz, y2, xz, xy].find((c) => c !== 0);
    if (first === undefined || first < 0 || [x2, xy, xz, y2, yz, z2].reduce(gcd, 0) !== 1) continue;
    const slope = Math.hypot(xy + 2 * y2 * u + yz * v, xz + yz * u + 2 * z2 * v);
    if (slope < 1e-9) continue;
    const offset = Math.abs(at + x2) / slope;
    if (offset <= half * 1.6) out.push({ q: [x2, xy, xz, y2, yz, z2], offset });
  }
  return out;
}
export const conicAt = ([a, b, c, d, e, f]: Conic, u: number, v: number): number => a + b * u + c * v + d * u * u + e * u * v + f * v * v;
