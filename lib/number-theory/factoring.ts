/** Pollard's rho drawn as a ρ, and a small quadratic sieve whose steps can be watched. */
import { gcdB, isqrtB, modB, sqrtModB } from './big';
import { sieveOfEratosthenes } from './primes';

const ONE = BigInt(1);

export interface RhoPath {
  /** x₀, x₁, … modulo the hidden prime, up to the first repeat. */
  points: number[];
  /** Index at which the loop is joined, and its length. */
  tail: number;
  loop: number;
}

/** The path of x → x² + c modulo a prime p: what rho walks on without knowing p. */
export function rhoPath(p: number, c: number, x0 = 2): RhoPath {
  const at = new Map<number, number>();
  const points: number[] = [];
  let x = x0 % p;
  while (!at.has(x)) {
    at.set(x, points.length);
    points.push(x);
    x = Number(modB(BigInt(x) * BigInt(x) + BigInt(c), BigInt(p)));
  }
  const tail = at.get(x)!;
  return { points, tail, loop: points.length - tail };
}

export interface RhoStep { i: number; slow: bigint; fast: bigint; g: bigint }

/** Floyd's tortoise and hare on n itself, until gcd(slow − fast, n) is more than 1. */
export function rhoRun(n: bigint, c: number, x0 = 2, limit = 20_000): { steps: RhoStep[]; factor: bigint | null; capped: boolean } {
  const f = (x: bigint) => modB(x * x + BigInt(c), n);
  let slow = BigInt(x0) % n;
  let fast = slow;
  const steps: RhoStep[] = [];
  for (let i = 1; i <= limit; i++) {
    slow = f(slow);
    fast = f(f(fast));
    const g = gcdB(slow - fast, n);
    steps.push({ i, slow, fast, g });
    if (g !== ONE) return { steps, factor: g === n ? null : g, capped: false };
  }
  return { steps, factor: null, capped: true };
}

/* ------------------------------------------------------------- Quadratic sieve */

export interface Relation { x: bigint; /** x² − n, which may be negative. */ value: bigint; /** Exponent of −1, then of each prime of the base. */ exponents: number[] }

export interface Sieve {
  n: bigint;
  base: number[];
  /** Whether n turned out to be divisible by a prime of the base, or a perfect square: no sieve needed. */
  easy: bigint | null;
  /** How far each side of √n has been searched. */
  searched: number;
  relations: Relation[];
}

const smoothBound = (n: bigint): number => {
  const ln = n.toString().length * Math.LN10;
  return Math.max(48, Math.round(Math.exp(0.5 * Math.sqrt(ln * Math.log(ln))) * 1.4));
};

export function startSieve(n: bigint): Sieve {
  const base: number[] = [];
  let easy: bigint | null = null;
  const root = isqrtB(n);
  if (root * root === n) easy = root;
  const bound = smoothBound(n);
  for (const p of sieveOfEratosthenes(2000)) {
    // Small numbers still need a dozen primes, or too few squares would qualify.
    if (p > bound && base.length >= 12) break;
    if (n % BigInt(p) === BigInt(0)) easy ??= BigInt(p) === n ? null : BigInt(p);
    else if (p === 2 || sqrtModB(n, BigInt(p)) !== null) base.push(p);
  }
  return { n, base, easy, searched: 0, relations: [] };
}

/** Relations wanted before looking for a combination: a few more than the columns of the table. */
export const relationsWanted = (s: Sieve): number => s.base.length + 6;

/** Search the next `span` numbers on each side of √n, by sieving with logarithms and then dividing. */
export function sieveMore(s: Sieve, span = 4000): Sieve {
  const root = isqrtB(s.n);
  const relations = [...s.relations];
  const want = relationsWanted(s);
  for (const side of [1, -1]) {
    const from = root + (side === 1 ? BigInt(s.searched + 1) : -BigInt(s.searched + span));
    const logs = new Float64Array(span);
    for (const p of s.base) {
      const P = BigInt(p);
      const r = sqrtModB(s.n, P)!;
      for (const q of new Set([Number(r), Number(modB(-r, P))])) {
        for (let i = Number(modB(BigInt(q) - from, P)); i < span; i += p) logs[i] += Math.log(p);
      }
    }
    for (let i = 0; i < span; i++) {
      const x = from + BigInt(i);
      const value = x * x - s.n;
      const size = Math.log(Math.abs(Number(value)) || 1);
      // Prime powers are not sieved, so allow a gap and let the division decide.
      if (logs[i] < size - Math.max(8, 0.45 * size)) continue;
      const exponents = [value < 0 ? 1 : 0];
      let rest = value < 0 ? -value : value;
      if (!rest) continue;
      for (const p of s.base) {
        let e = 0;
        while (rest % BigInt(p) === BigInt(0)) {
          rest /= BigInt(p);
          e++;
        }
        exponents.push(e);
      }
      if (rest === ONE && relations.length < want) relations.push({ x, value, exponents });
    }
  }
  return { ...s, relations, searched: s.searched + span };
}

export interface Combination { used: number[]; x: bigint; y: bigint; factor: bigint }

/** Sets of relations whose product is a square on both sides, by elimination modulo 2. */
export function combinations(s: Sieve): { useless: number; found: Combination | null } {
  const width = s.base.length + 1;
  const rows = s.relations.map((r, i) => ({ bits: r.exponents.map((e) => e & 1), used: new Set([i]) }));
  let done = 0;
  for (let col = 0; col < width; col++) {
    const pivot = rows.findIndex((r, i) => i >= done && r.bits[col]);
    if (pivot < 0) continue;
    [rows[done], rows[pivot]] = [rows[pivot], rows[done]];
    for (let i = done + 1; i < rows.length; i++) {
      if (!rows[i].bits[col]) continue;
      for (let k = 0; k < width; k++) rows[i].bits[k] ^= rows[done].bits[k];
      for (const u of rows[done].used) if (!rows[i].used.delete(u)) rows[i].used.add(u);
    }
    done++;
  }
  let useless = 0;
  for (const row of rows.slice(done)) {
    const used = [...row.used].sort((a, b) => a - b);
    const x = used.reduce((v, i) => (v * s.relations[i].x) % s.n, ONE);
    let y = ONE;
    s.base.forEach((p, k) => {
      const e = used.reduce((v, i) => v + s.relations[i].exponents[k + 1], 0) / 2;
      y = (y * modB(BigInt(p) ** BigInt(e), s.n)) % s.n;
    });
    const factor = gcdB(x - y, s.n);
    if (factor !== ONE && factor !== s.n) return { useless, found: { used, x, y, factor } };
    useless++;
  }
  return { useless, found: null };
}
