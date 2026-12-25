/** Sums of two and four squares, the points on and inside a circle, and the windmill proof. */
import { absB, isPrimeB, isqrtB, sqrtModB } from './big';
import { gcdG, type G } from './gaussian';
import { primeFactorization } from './primes';

/** Every whole-number point on the circle x² + y² = n, anticlockwise from the right. */
export function pointsOnCircle(n: number): G[] {
  const out: G[] = [];
  for (let x = -Math.floor(Math.sqrt(n)); x * x <= n; x++) {
    const y = Math.round(Math.sqrt(n - x * x));
    if (x * x + y * y === n) out.push(...(y ? [[x, y], [x, -y]] as G[] : [[x, 0]] as G[]));
  }
  const turn = ([x, y]: G) => (Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI);
  return out.sort((a, b) => turn(a) - turn(b));
}

/** Jacobi's count of those points for n ≥ 1: four times (divisors 1 mod 4, less divisors 3 mod 4). */
export function r2(n: number): number {
  return 4 * primeFactorization(n).factors.reduce((v, { prime, exponent }) => (prime === 2 ? v : prime % 4 === 1 ? v * (exponent + 1) : exponent % 2 ? 0 : v), 1);
}

/** Primes 3 mod 4 that divide n to an odd power: the reason n is not a sum of two squares. */
export const blockers = (n: number): number[] => primeFactorization(n).factors.filter((f) => f.prime % 4 === 3 && f.exponent % 2).map((f) => f.prime);

/** Whole-number points with x² + y² ≤ n. */
export function pointsInside(n: number): number {
  const top = Math.floor(Math.sqrt(n));
  let count = 0;
  for (let x = -top; x <= top; x++) count += 2 * Math.floor(Math.sqrt(n - x * x)) + 1;
  return count;
}

/** Every way to write n as a² + b² + c² + d² with a ≥ b ≥ c ≥ d ≥ 0. */
export function fourSquares(n: number): number[][] {
  const out: number[][] = [];
  for (let a = Math.floor(Math.sqrt(n)); a >= 0 && 4 * a * a >= n; a--) {
    for (let b = Math.min(a, Math.floor(Math.sqrt(n - a * a))); b >= 0 && 3 * b * b >= n - a * a; b--) {
      const rest = n - a * a - b * b;
      for (let c = Math.min(b, Math.floor(Math.sqrt(rest))); c >= 0 && 2 * c * c >= rest; c--) {
        const d = Math.round(Math.sqrt(rest - c * c));
        if (d * d === rest - c * c) out.push([a, b, c, d]);
      }
    }
  }
  return out;
}

/** The number of ordered, signed ways a list of squares can be written. */
export function arrangements(parts: readonly number[]): number {
  const copies = new Map<number, number>();
  parts.forEach((p) => copies.set(p, (copies.get(p) ?? 0) + 1));
  const factorial = (k: number): number => (k < 2 ? 1 : k * factorial(k - 1));
  return [...copies].reduce((v, [p, k]) => (v / factorial(k)) * (p ? 2 ** k : 1), factorial(parts.length));
}

/** Jacobi's four-square count: eight times the sum of the divisors of n that 4 does not divide. */
export function r4(n: number): number {
  let sum = 0;
  for (let d = 1; d <= n; d++) if (n % d === 0 && d % 4) sum += d;
  return 8 * sum;
}

/** p = a² + b² for a prime p ≡ 1 mod 4 of any size: a square root of −1, then Euclid until the remainders drop below √p. */
export function twoSquaresB(p: bigint): [bigint, bigint] {
  if (p === BigInt(2)) return [BigInt(1), BigInt(1)];
  let [a, b] = [p, sqrtModB(BigInt(-1), p)!];
  const root = isqrtB(p);
  while (b > root) [a, b] = [b, a % b];
  return [b, isqrtB(p - b * b)];
}

/**
 * Four squares for a number of any size, after Rabin and Shallit (1986): take away two squares until
 * what is left is a prime that is 1 mod 4. Returns null if no such prime turns up in the tries allowed.
 */
export function fourSquaresB(n: bigint, tries = 4000): [bigint, bigint, bigint, bigint] | null {
  const four = BigInt(4);
  if (n > 0 && n % four === BigInt(0)) return (fourSquaresB(n / four, tries)?.map((v) => v * BigInt(2)) as [bigint, bigint, bigint, bigint] | undefined) ?? null;
  if (n < BigInt(100_000)) {
    const [a, b, c, d] = fourSquares(Number(n))[0].map(BigInt);
    return [a, b, c, d];
  }
  const root = isqrtB(n);
  for (let i = 0; i < tries; i++) {
    const a = root - BigInt(i);
    const left = n - a * a;
    const start = isqrtB(left);
    for (let j = 0; j < 60; j++) {
      const b = start - BigInt(j);
      if (b < 0) break;
      const p = left - b * b;
      if (p > BigInt(1) && p % four === BigInt(1) && isPrimeB(p)) {
        const [c, d] = twoSquaresB(p);
        return [a, b, absB(c), absB(d)].sort((x, y) => (x < y ? 1 : x > y ? -1 : 0)) as [bigint, bigint, bigint, bigint];
      }
    }
  }
  return null;
}

/* ------------------------------------------------------------- Windmills */

/** x² + 4yz = p: a square of side x with four y × z rectangles turning round it. */
export type Windmill = readonly [x: number, y: number, z: number];

export function windmills(p: number): Windmill[] {
  const out: Windmill[] = [];
  for (let x = 1; x * x < p; x += 2) {
    const m = (p - x * x) / 4;
    if (!Number.isInteger(m)) continue;
    for (let y = 1; y <= m; y++) if (m % y === 0) out.push([x, y, m / y]);
  }
  return out;
}

/** Zagier's step: the same outline, cut the other way. It is its own inverse. */
export function zagier([x, y, z]: Windmill): Windmill {
  if (x < y - z) return [x + 2 * z, z, y - x - z];
  if (x < 2 * y) return [2 * y - x, y, x - y + z];
  return [x - 2 * y, x - y + z, y];
}

/** Turning each rectangle over. */
export const flipMill = ([x, y, z]: Windmill): Windmill => [x, z, y];

/** From the one windmill Zagier's step leaves alone, alternate the two moves until a flip changes nothing: then p = x² + (2y)². */
export function windmillWalk(p: number): Windmill[] {
  let mill: Windmill = [1, 1, (p - 1) / 4];
  const path = [mill];
  while (mill[1] !== mill[2] && path.length < 100_000) {
    mill = flipMill(mill);
    path.push(mill);
    if (mill[1] === mill[2]) break;
    mill = zagier(mill);
    path.push(mill);
  }
  return path;
}

/** Two squares from a Gaussian factorisation, as a check on the other methods. */
export function twoSquaresByGcd(p: number): G {
  const root = Number(sqrtModB(BigInt(-1), BigInt(p)));
  const [a, b] = gcdG([p, 0], [root, 1]);
  const [x, y] = [Math.abs(a), Math.abs(b)];
  return x > y ? [x, y] : [y, x];
}
