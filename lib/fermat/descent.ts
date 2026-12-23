/**
 * Fermat's infinite descent.
 *
 * 1. x⁴ + y⁴ = z². A solution (X, Y, Z) of X² + Y² = Z² with X = x² and Y = y² leads to a smaller one.
 *    There are no solutions to descend from, so the demo climbs instead: from any coprime e, f of
 *    opposite parity it builds a tower in which every condition of a solution holds exactly except one,
 *    that the bottom sum e⁴ + f⁴ is a square. `stepDown` is then Fermat's own machine: it is handed only
 *    the top numbers and extracts square roots until it meets the condition that fails.
 * 2. The right triangle whose area is a square: area = mn(m − n)(m + n), four coprime factors.
 * 3. Descent that ends well: from x² + 1 = kp down to p = a² + b².
 */
import { ONE, TWO, ZERO, abs, gcdNumber, modPow } from '@/lib/abc/bigint';
import { iroot } from './root';

const FOUR = BigInt(4);

export function squareRoot(n: bigint): bigint | null {
  if (n < ZERO) return null;
  const r = iroot(n, 2);
  return r * r === n ? r : null;
}

/** X² + Y² = S. S is the square of Z exactly when Z is not null. X is odd, Y even. */
export interface Rung {
  X: bigint;
  Y: bigint;
  S: bigint;
  Z: bigint | null;
}

function rung(X: bigint, Y: bigint): Rung {
  const S = X * X + Y * Y;
  return { X, Y, S, Z: squareRoot(S) };
}

/** Whether e, f can start a tower: positive, coprime, opposite parity. */
export function isTowerBase(e: number, f: number): boolean {
  return Number.isInteger(e) && Number.isInteger(f) && e > 0 && f > 0 && gcdNumber(e, f) === 1 && (e + f) % 2 === 1;
}

/** Rungs from the bottom up. Bottom: X = e², Y = f² (odd one first). */
export function buildTower(e: number, f: number, height: number): Rung[] {
  if (!isTowerBase(e, f)) throw new RangeError('e and f must be coprime with opposite parity');
  const [o, v] = e % 2 === 1 ? [BigInt(e), BigInt(f)] : [BigInt(f), BigInt(e)];
  const out = [rung(o * o, v * v)];
  for (let k = 0; k < height; k++) {
    const { X, Y, S } = out[out.length - 1];
    const x = X * X - Y * Y;
    out.push(rung(x * x, FOUR * X * Y * S));
  }
  return out;
}

export interface DescentStep {
  /** X² + Y² = Z² split as X = a² − b², Y = 2ab, Z = a² + b². */
  a: bigint;
  b: bigint;
  /** x² + b² = a² split as x = c² − d², b = 2cd, a = c² + d². */
  x: bigint;
  c: bigint;
  d: bigint;
  /** The smaller rung X' = c, Y' = d, S' = a. */
  next: Rung;
}

/** One step of Fermat's descent, using nothing but the rung it is given. Null when the rung is not a solution of X² + Y² = Z² with X a square. */
export function stepDown(r: Rung): DescentStep | null {
  if (r.Z === null) return null;
  const x = squareRoot(r.X);
  const a = squareRoot((r.Z + r.X) / TWO);
  const b = squareRoot((r.Z - r.X) / TWO);
  if (x === null || a === null || b === null) return null;
  const p = squareRoot((a + x) / TWO);
  const q = squareRoot((a - x) / TWO);
  if (p === null || q === null) return null;
  const [c, d] = p % TWO === ONE ? [p, q] : [q, p];
  return { a, b, x, c, d, next: rung(c, d) };
}

// --- right triangles with square area ------------------------------------------------------------

export interface TriangleFactors {
  m: number;
  n: number;
  legs: [number, number];
  hypotenuse: number;
  area: number;
  /** m, n, m − n, m + n: pairwise coprime when the triangle is primitive. */
  factors: { name: string; value: number; square: boolean }[];
  squares: number;
}

export function isSquare(n: number): boolean {
  const r = Math.round(Math.sqrt(n));
  return n >= 0 && r * r === n;
}

export function triangleFactors(m: number, n: number): TriangleFactors | null {
  if (!(m > n && n > 0) || gcdNumber(m, n) !== 1 || (m - n) % 2 === 0) return null;
  const factors = [
    { name: 'm', value: m },
    { name: 'n', value: n },
    { name: 'm − n', value: m - n },
    { name: 'm + n', value: m + n },
  ].map((f) => ({ ...f, square: isSquare(f.value) }));
  return {
    m,
    n,
    legs: [m * m - n * n, 2 * m * n],
    hypotenuse: m * m + n * n,
    area: m * n * (m - n) * (m + n),
    factors,
    squares: factors.filter((f) => f.square).length,
  };
}

// --- descent to a sum of two squares -------------------------------------------------------------

export interface SquareDescentStep {
  x: bigint;
  y: bigint;
  /** x² + y² = k·p. */
  k: bigint;
}

/** Fermat's descent for a prime p ≡ 1 (mod 4): from x² + 1 = kp down to k = 1. Null for other p. */
export function twoSquaresDescent(p: bigint): SquareDescentStep[] | null {
  if (p % FOUR !== ONE) return null;
  let root: bigint | null = null;
  for (let g = 2; g < 200 && root === null; g++) {
    const r = modPow(BigInt(g), (p - ONE) / FOUR, p);
    if ((r * r + ONE) % p === ZERO) root = r;
  }
  if (root === null) return null;
  let x = root * TWO > p ? p - root : root;
  let y = ONE;
  let k = (x * x + ONE) / p;
  const steps = [{ x, y, k }];
  const centred = (v: bigint, m: bigint) => {
    const r = ((v % m) + m) % m;
    return r * TWO > m ? r - m : r;
  };
  while (k > ONE) {
    const a = centred(x, k);
    const b = centred(y, k);
    const nx = abs((x * a + y * b) / k);
    const ny = abs((x * b - y * a) / k);
    x = nx;
    y = ny;
    k = (x * x + y * y) / p;
    steps.push({ x, y, k });
  }
  return steps;
}

