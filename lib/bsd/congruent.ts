/**
 * Congruent numbers and the curves y² = x³ − n²x.
 *
 * A whole number n is congruent when it is the area of a right triangle whose
 * three sides are rational. Such triangles correspond exactly to the rational
 * points (x, y) with y ≠ 0 on
 *
 *   E_n :  y² = x³ − n²x = x(x − n)(x + n),
 *
 * by (x, y) = (nb/(c − a), 2n²/(c − a)), with inverse a = (x² − n²)/y,
 * b = 2nx/y, c = (x² + n²)/y. The only rational points with y = 0 are the
 * three points of order 2, and E_n has no other torsion, so n is congruent
 * exactly when E_n has rank at least 1.
 *
 * Tunnell (1983) turned this into counting solutions of ternary quadratic
 * forms: if n is congruent the counts A and B satisfy A = 2B. Via Waldspurger,
 * A = 2B is equivalent to L(E_n, 1) = 0, so if A ≠ 2B then L(E_n, 1) ≠ 0 and
 * Coates–Wiles (1977) give rank 0: n is not congruent, unconditionally. The
 * converse (A = 2B ⇒ congruent) follows from the weak Birch and Swinnerton-Dyer
 * conjecture for E_n, and is not proved in general.
 */

import { curve, type Curve, type RPoint } from './curve';
import { abs, add, div, isZero, mul, q, sign, sqrtExact, sub, type Q } from './rational';
import { coefficientsNeeded, lCoefficients } from './formula';
import type { LData } from '@/lib/langlands/lfunction';

/** A right triangle with legs a, b and hypotenuse c. */
export interface Triangle {
  a: Q;
  b: Q;
  c: Q;
}

/** The congruent number curve y² = x³ − n²x. */
export function congruentCurve(n: number): Curve {
  return curve(0, 0, 0, -n * n, 0);
}

/** The point of E_n made from a right triangle with legs a, b, hypotenuse c and area n. */
export function triangleToPoint(a: Q, b: Q, c: Q, n: number): RPoint {
  const N = q(n);
  const d = sub(c, a);
  if (isZero(d)) return null;
  return { x: div(mul(N, b), d), y: div(q(2 * n * n), d) };
}

/**
 * The triangle of a point of E_n with y ≠ 0, or null for the point at infinity
 * and the points of order 2. The formulas give signed sides; the triangle has
 * their absolute values, and `signs` records the signs the formulas gave
 * (a point with x < 0 or y < 0 gives negative ones).
 */
export function pointToTriangle(P: RPoint, n: number): (Triangle & { signs: [number, number, number] }) | null {
  if (P === null || isZero(P.y)) return null;
  const x2 = mul(P.x, P.x);
  const n2 = q(n * n);
  const a = div(sub(x2, n2), P.y);
  const b = div(mul(q(2 * n), P.x), P.y);
  const c = div(add(x2, n2), P.y);
  const absQ = (v: Q): Q => ({ num: abs(v.num), den: v.den });
  return { a: absQ(a), b: absQ(b), c: absQ(c), signs: [sign(a), sign(b), sign(c)] };
}

/**
 * The x-coordinate of twice the point made from a triangle with hypotenuse c:
 * x(2P) = c²/4. (For the 3–4–5 triangle, 2·(12, 36) = (25/4, −35/8).)
 */
export function doubledPointX(c: Q): Q {
  return div(mul(c, c), q(4));
}

/** Area ab/2, exactly. */
export function triangleArea(T: Triangle): Q {
  return div(mul(T.a, T.b), q(2));
}

/** Whether a² + b² = c² exactly. */
export function isRightTriangle(T: Triangle): boolean {
  return isZero(sub(add(mul(T.a, T.a), mul(T.b, T.b)), mul(T.c, T.c)));
}

/** Every side multiplied by k, so the area is multiplied by k². */
export function scaleTriangle(T: Triangle, k: Q): Triangle {
  return { a: mul(T.a, k), b: mul(T.b, k), c: mul(T.c, k) };
}

/** n = core · k² with core squarefree. Congruence depends only on the core. */
export function squarefreePart(n: number): { core: number; k: number } {
  let core = n;
  let k = 1;
  for (let p = 2; p * p <= core; p++) {
    while (core % (p * p) === 0) {
      core /= p * p;
      k *= p;
    }
  }
  return { core, k };
}

export function isSquarefree(n: number): boolean {
  return n >= 1 && squarefreePart(n).k === 1;
}

/** Squarefree divisors of m (m ≥ 1), both signs. */
function signedSquarefreeDivisors(m: number): number[] {
  const primes: number[] = [];
  let rest = m;
  for (let p = 2; p * p <= rest; p++) {
    if (rest % p === 0) {
      primes.push(p);
      while (rest % p === 0) rest /= p;
    }
  }
  if (rest > 1) primes.push(rest);
  let divisors = [1];
  for (const p of primes) divisors = divisors.concat(divisors.map((d) => d * p));
  return divisors.concat(divisors.map((d) => -d));
}

function gcdNum(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

// Quadratic residue tables: a square is a square modulo every M, which rejects almost every candidate cheaply.
const FILTER_MODULI = [64, 63, 65, 11, 17, 19];
const RESIDUES = FILTER_MODULI.map((M) => {
  const t = new Uint8Array(M);
  for (let i = 0; i < M; i++) t[(i * i) % M] = 1;
  return t;
});
const modM = (v: number, M: number) => ((v % M) + M) % M;

export interface FoundTriangle {
  /** The point found, with y > 0. It has infinite order, since y ≠ 0. */
  point: { x: Q; y: Q };
  triangle: Triangle & { signs: [number, number, number] };
  /** Naive height of x = u/v²: max(|u|, v²). */
  size: number;
}

/**
 * Search for a rational point of E_n with y ≠ 0, and hence a triangle of area n.
 *
 * A point has x = u/v², and because x, x − n, x + n multiply to a square, the
 * squarefree part d of u divides 2n (the 2-descent). So the search runs over
 * x = d·a²/b² for the signed squarefree divisors d of 2n and 1 ≤ a, b ≤ heightLimit,
 * keeping only x in (−n, 0) or (n, ∞), where x³ − n²x > 0, and checking exactly
 * (with a cheap residue filter first) that x³ − n²x is a rational square. It
 * returns the point of smallest naive height found, or null.
 *
 * A null result means no point of this size exists; it says nothing about
 * larger ones. n must be a positive whole number (not necessarily squarefree).
 */
export function searchTriangle(n: number, heightLimit = 80): FoundTriangle | null {
  if (!Number.isInteger(n) || n < 1 || heightLimit < 1) return null;
  let best: { u: number; v: number; d: number; a: number; size: number } | null = null;
  for (const d of signedSquarefreeDivisors(2 * n)) {
    for (let b = 1; b <= heightLimit; b++) {
      const nb2 = n * b * b;
      for (let a = 1; a <= heightLimit; a++) {
        const u = d * a * a;
        // y² > 0 needs −n < x < 0 or x > n.
        if (d > 0 ? u <= nb2 : -u >= nb2) continue;
        const size = Math.max(Math.abs(u), b * b);
        if (best && size >= best.size) continue;
        if (gcdNum(a, b) !== 1) continue;
        const m1 = u - nb2;
        const m2 = u + nb2;
        let ok = true;
        for (let i = 0; i < FILTER_MODULI.length; i++) {
          const M = FILTER_MODULI[i];
          if (!RESIDUES[i][(modM(d, M) * modM(m1, M) * modM(m2, M)) % M]) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
        if (sqrtExact(BigInt(d) * BigInt(m1) * BigInt(m2)) === null) continue;
        best = { u, v: b, d, a, size };
      }
    }
  }
  if (!best) return null;
  const { u, v, d, a } = best;
  // y = a·√(d·m1·m2)/v³, from y² = u(u² − n²v⁴)/v⁶ with u = d·a².
  const m1 = BigInt(u) - BigInt(n) * BigInt(v * v);
  const m2 = BigInt(u) + BigInt(n) * BigInt(v * v);
  const root = sqrtExact(BigInt(d) * m1 * m2) as bigint;
  const point = { x: q(u, v * v), y: q(BigInt(a) * root, BigInt(v) * BigInt(v) * BigInt(v)) };
  const triangle = pointToTriangle(point, n);
  if (!triangle) return null;
  return { point, triangle, size: best.size };
}

/** Number of (x, y, z) ∈ ℤ³ with p·x² + y² + r·z² = m. */
function countForm(p: number, r: number, m: number): number {
  if (m < 0) return 0;
  let count = 0;
  for (let x = -Math.floor(Math.sqrt(m / p)); p * x * x <= m; x++) {
    const restX = m - p * x * x;
    for (let z = -Math.floor(Math.sqrt(restX / r)); r * z * z <= restX; z++) {
      const rest = restX - r * z * z;
      const y = Math.round(Math.sqrt(rest));
      if (y * y === rest) count += y === 0 ? 1 : 2;
    }
  }
  return count;
}

/**
 * Tunnell's counts for squarefree n. n odd: A = #{2x² + y² + 8z² = n},
 * B = #{2x² + y² + 32z² = n}; n even: A = #{4x² + y² + 8z² = n/2},
 * B = #{4x² + y² + 32z² = n/2}. If n is congruent then A = 2B; if A ≠ 2B, n is
 * proved not congruent. Null if n is not squarefree.
 */
export function tunnellCounts(n: number): { A: number; B: number } | null {
  if (!isSquarefree(n)) return null;
  if (n % 2 === 1) return { A: countForm(2, 8, n), B: countForm(2, 32, n) };
  return { A: countForm(4, 8, n / 2), B: countForm(4, 32, n / 2) };
}

/**
 * Tunnell's verdict on any n ≥ 1, from its squarefree part: 'not-congruent'
 * (A ≠ 2B: proved) or 'predicted' (A = 2B: congruent if the weak Birch and
 * Swinnerton-Dyer conjecture holds for E_n; proved whenever a triangle is found).
 */
export function tunnellVerdict(n: number): 'not-congruent' | 'predicted' {
  const counts = tunnellCounts(squarefreePart(n).core) as { A: number; B: number };
  return counts.A === 2 * counts.B ? 'predicted' : 'not-congruent';
}

/** The sign of the functional equation of E_n, n squarefree: +1 for n ≡ 1, 2, 3 mod 8, −1 for n ≡ 5, 6, 7. */
export function rootNumberOfCongruentCurve(n: number): 1 | -1 {
  const r = n % 8;
  return r === 5 || r === 6 || r === 7 ? -1 : 1;
}

/** The conductor of E_n for squarefree n: 32n² for n odd, 16n² for n even. */
export function congruentConductor(n: number): number {
  return (n % 2 === 1 ? 32 : 16) * n * n;
}

/** L-series data for E_n (n squarefree), its coefficients counted from points modulo primes. */
export function congruentLData(n: number): LData {
  const conductor = congruentConductor(n);
  return {
    conductor,
    rootNumber: rootNumberOfCongruentCurve(n),
    coefficients: lCoefficients(congruentCurve(n), coefficientsNeeded(conductor)),
  };
}
