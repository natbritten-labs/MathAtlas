/**
 * Elliptic curves over the rationals and their rational points, exactly.
 *
 * A curve is a Weierstrass equation
 *   y² + a₁xy + a₃y = x³ + a₂x² + a₄x + a₆
 * with whole-number coefficients (the `Curve` type of the Langlands module, so
 * its point counts and L-series can be used directly). Points are pairs of
 * exact fractions; `null` is the point at infinity O, the identity of the
 * group. The chord-and-tangent law below is the textbook one (Silverman, The
 * Arithmetic of Elliptic Curves, III.2.3) and works for any such equation.
 *
 * Also here: the same law in floating point for drawing, the real locus for
 * plotting, and whether a point reduces to a smooth point modulo a prime.
 */

import type { Curve } from '@/lib/langlands/elliptic';
import { add, div, eq, isZero, mul, neg, q, sub, toNumber, valuationQ, type Q } from './rational';

export type { Curve };
export { curve } from '@/lib/langlands/elliptic';

/** A rational point, or null for the point at infinity. */
export type RPoint = { x: Q; y: Q } | null;

/** A point with float coordinates, or null for the point at infinity. */
export type FPoint = { x: number; y: number } | null;

const qa = (E: Curve) => ({
  a1: q(E.a1),
  a2: q(E.a2),
  a3: q(E.a3),
  a4: q(E.a4),
  a6: q(E.a6),
});

/** The point (x, y) from whole numbers or fractions given as [num, den]. */
export function rpoint(x: number | [number, number], y: number | [number, number]): RPoint {
  const f = (v: number | [number, number]) => (typeof v === 'number' ? q(v) : q(v[0], v[1]));
  return { x: f(x), y: f(y) };
}

/** Whether a rational point satisfies the equation exactly. */
export function onCurve(E: Curve, P: RPoint): boolean {
  if (P === null) return true;
  const { a1, a2, a3, a4, a6 } = qa(E);
  const { x, y } = P;
  const lhs = add(add(mul(y, y), mul(mul(a1, x), y)), mul(a3, y));
  const x2 = mul(x, x);
  const rhs = add(add(add(mul(x2, x), mul(a2, x2)), mul(a4, x)), a6);
  return eq(lhs, rhs);
}

export function negate(E: Curve, P: RPoint): RPoint {
  if (P === null) return null;
  const { a1, a3 } = qa(E);
  return { x: P.x, y: sub(sub(neg(P.y), mul(a1, P.x)), a3) };
}

export function samePoint(P: RPoint, Q2: RPoint): boolean {
  if (P === null || Q2 === null) return P === Q2;
  return eq(P.x, Q2.x) && eq(P.y, Q2.y);
}

/** P + Q by chords and tangents. */
export function addPoints(E: Curve, P: RPoint, Q2: RPoint): RPoint {
  if (P === null) return Q2;
  if (Q2 === null) return P;
  const { a1, a2, a3, a4, a6 } = qa(E);
  let lambda: Q;
  let nu: Q;
  if (eq(P.x, Q2.x)) {
    // Vertical line: P = −Q.
    const sumY = add(add(add(P.y, Q2.y), mul(a1, Q2.x)), a3);
    if (isZero(sumY)) return null;
    // Tangent at P (here P = Q).
    const x = P.x;
    const x2 = mul(x, x);
    const num = sub(add(add(mul(q(3), x2), mul(mul(q(2), a2), x)), a4), mul(a1, P.y));
    const den = add(add(mul(q(2), P.y), mul(a1, x)), a3);
    lambda = div(num, den);
    const numNu = sub(add(add(neg(mul(x2, x)), mul(a4, x)), mul(q(2), a6)), mul(a3, P.y));
    nu = div(numNu, den);
  } else {
    lambda = div(sub(Q2.y, P.y), sub(Q2.x, P.x));
    nu = div(sub(mul(P.y, Q2.x), mul(Q2.y, P.x)), sub(Q2.x, P.x));
  }
  const x3 = sub(sub(sub(add(mul(lambda, lambda), mul(a1, lambda)), a2), P.x), Q2.x);
  const y3 = sub(sub(neg(mul(add(lambda, a1), x3)), nu), a3);
  return { x: x3, y: y3 };
}

export function doublePoint(E: Curve, P: RPoint): RPoint {
  return addPoints(E, P, P);
}

/** n·P for any whole number n (negative allowed), by double-and-add. */
export function multiply(E: Curve, n: number, P: RPoint): RPoint {
  if (n < 0) return multiply(E, -n, negate(E, P));
  let result: RPoint = null;
  let base = P;
  let k = n;
  while (k > 0) {
    if (k & 1) result = addPoints(E, result, base);
    k = Math.floor(k / 2);
    if (k > 0) base = doublePoint(E, base);
  }
  return result;
}

/** Σ nᵢ Pᵢ. */
export function combination(E: Curve, coefficients: readonly number[], points: readonly RPoint[]): RPoint {
  let sum: RPoint = null;
  coefficients.forEach((n, i) => {
    if (n !== 0) sum = addPoints(E, sum, multiply(E, n, points[i]));
  });
  return sum;
}

/** The order of P if it is at most `limit`, otherwise 0 (infinite order, or larger than the limit). */
export function orderOf(E: Curve, P: RPoint, limit = 12): number {
  let R = P;
  for (let n = 1; n <= limit; n++) {
    if (R === null) return n;
    R = addPoints(E, R, P);
  }
  return 0;
}

export function toFloat(P: RPoint): FPoint {
  return P === null ? null : { x: toNumber(P.x), y: toNumber(P.y) };
}

// ---------------------------------------------------------------------------
// Invariants, exactly (the curves can have large coefficients)
// ---------------------------------------------------------------------------

export interface Invariants {
  b2: number;
  b4: number;
  b6: number;
  b8: number;
  c4: number;
  c6: number;
  /** The discriminant, exact (it can pass 2⁵³). */
  discriminant: bigint;
}

export function invariants(E: Curve): Invariants {
  const B = (n: number) => BigInt(n);
  const [a1, a2, a3, a4, a6] = [E.a1, E.a2, E.a3, E.a4, E.a6].map(B);
  const b2 = a1 * a1 + B(4) * a2;
  const b4 = B(2) * a4 + a1 * a3;
  const b6 = a3 * a3 + B(4) * a6;
  const b8 = a1 * a1 * a6 + B(4) * a2 * a6 - a1 * a3 * a4 + a2 * a3 * a3 - a4 * a4;
  const c4 = b2 * b2 - B(24) * b4;
  const c6 = -b2 * b2 * b2 + B(36) * b2 * b4 - B(216) * b6;
  const disc = -b2 * b2 * b8 - B(8) * b4 * b4 * b4 - B(27) * b6 * b6 + B(9) * b2 * b4 * b6;
  return {
    b2: Number(b2),
    b4: Number(b4),
    b6: Number(b6),
    b8: Number(b8),
    c4: Number(c4),
    c6: Number(c6),
    discriminant: disc,
  };
}

/** The cubic 4x³ + b₂x² + 2b₄x + b₆ = (2y + a₁x + a₃)², whose real roots shape the real curve. */
export function twoTorsionCubic(E: Curve): [number, number, number, number] {
  const { b2, b4, b6 } = invariants(E);
  return [4, b2, 2 * b4, b6];
}

/** Real roots of 4x³ + b₂x² + 2b₄x + b₆, in increasing order (one or three of them). */
export function realRoots(E: Curve): number[] {
  const [a, b, c, d] = twoTorsionCubic(E);
  return cubicRealRoots(a, b, c, d);
}

/** Real roots of ax³ + bx² + cx + d (a ≠ 0), increasing, polished by Newton's method. */
export function cubicRealRoots(a: number, b: number, c: number, d: number): number[] {
  const B = b / a;
  const C = c / a;
  const D = d / a;
  // Depressed cubic t³ + pt + r with x = t − B/3.
  const p = C - (B * B) / 3;
  const r = (2 * B * B * B) / 27 - (B * C) / 3 + D;
  const shift = -B / 3;
  let roots: number[];
  const disc = (r * r) / 4 + (p * p * p) / 27;
  if (Math.abs(p) < 1e-300 && Math.abs(r) < 1e-300) roots = [shift];
  else if (disc > 0) {
    const s = Math.sqrt(disc);
    roots = [Math.cbrt(-r / 2 + s) + Math.cbrt(-r / 2 - s) + shift];
  } else {
    const m = 2 * Math.sqrt(-p / 3);
    const theta = Math.acos(Math.max(-1, Math.min(1, (3 * r) / (p * m))) ) / 3;
    roots = [0, 1, 2].map((k) => m * Math.cos(theta - (2 * Math.PI * k) / 3) + shift);
  }
  const f = (x: number) => ((a * x + b) * x + c) * x + d;
  const fp = (x: number) => (3 * a * x + 2 * b) * x + c;
  return roots
    .map((x0) => {
      let x = x0;
      for (let i = 0; i < 6; i++) {
        const g = fp(x);
        if (g === 0) break;
        const nx = x - f(x) / g;
        if (!Number.isFinite(nx)) break;
        x = nx;
      }
      return x;
    })
    .sort((u, v) => u - v);
}

/** The y-values above x on the real curve (zero, one or two of them), from the quadratic in y. */
export function yValues(E: Curve, x: number): number[] {
  const b = E.a1 * x + E.a3;
  const c = -(x * x * x + E.a2 * x * x + E.a4 * x + E.a6);
  const disc = b * b - 4 * c;
  if (disc < 0) return [];
  if (disc === 0) return [-b / 2];
  const s = Math.sqrt(disc);
  return [(-b - s) / 2, (-b + s) / 2];
}

/**
 * The real curve as polylines for plotting up to x = xMax: the egg (when there are three real roots) and
 * the unbounded branch, each traced as lower half then upper half. Points are
 * spaced more densely near the roots, where the curve turns vertical.
 */
export function realLocus(
  E: Curve,
  xMax: number,
  samples = 400,
): { x: number; y: number }[][] {
  const roots = realRoots(E);
  const pieces: { x: number; y: number }[][] = [];
  const trace = (from: number, to: number, closed: boolean) => {
    if (to <= from) return;
    const lower: { x: number; y: number }[] = [];
    const upper: { x: number; y: number }[] = [];
    for (let i = 0; i <= samples; i++) {
      // Cosine-like spacing that clusters points at both ends.
      const s = i / samples;
      const u = closed ? (1 - Math.cos(Math.PI * s)) / 2 : s * s;
      const x = from + (to - from) * u;
      const ys = yValues(E, x);
      if (ys.length === 0) continue;
      lower.push({ x, y: ys[0] });
      upper.push({ x, y: ys[ys.length - 1] });
    }
    if (closed) pieces.push([...lower, ...upper.reverse(), lower[0]]);
    else pieces.push([...lower.reverse(), ...upper]);
  };
  if (roots.length === 3) {
    const [e1, e2, e3] = roots;
    trace(e1, e2, true);
    trace(e3, Math.max(e3, xMax), false);
  } else {
    trace(roots[0], Math.max(roots[0], xMax), false);
  }
  return pieces;
}

// ---------------------------------------------------------------------------
// The same group law in floating point, for points dragged on a picture
// ---------------------------------------------------------------------------

export function addFloat(E: Curve, P: FPoint, Q2: FPoint, tolerance = 1e-9): FPoint {
  if (P === null) return Q2;
  if (Q2 === null) return P;
  const { a1, a2, a3, a4, a6 } = E;
  let lambda: number;
  let nu: number;
  const scaleX = Math.max(1, Math.abs(P.x), Math.abs(Q2.x));
  if (Math.abs(P.x - Q2.x) < tolerance * scaleX) {
    const sumY = P.y + Q2.y + a1 * Q2.x + a3;
    if (Math.abs(sumY) < tolerance * Math.max(1, Math.abs(P.y))) return null;
    const den = 2 * P.y + a1 * P.x + a3;
    lambda = (3 * P.x * P.x + 2 * a2 * P.x + a4 - a1 * P.y) / den;
    nu = (-P.x * P.x * P.x + a4 * P.x + 2 * a6 - a3 * P.y) / den;
  } else {
    lambda = (Q2.y - P.y) / (Q2.x - P.x);
    nu = (P.y * Q2.x - Q2.y * P.x) / (Q2.x - P.x);
  }
  const x3 = lambda * lambda + a1 * lambda - a2 - P.x - Q2.x;
  const y3 = -(lambda + a1) * x3 - nu - a3;
  if (!Number.isFinite(x3) || !Number.isFinite(y3)) return null;
  return { x: x3, y: y3 };
}

// ---------------------------------------------------------------------------
// Reduction modulo a prime
// ---------------------------------------------------------------------------

/**
 * Whether P reduces to a smooth point of the curve modulo p (or to O). On a
 * minimal equation these points form the subgroup E⁰(ℚ_p), of index c_p (the
 * Tamagawa number) in E(ℚ_p). A point fails only when p divides both partial
 * derivatives of the equation at P.
 */
export function reducesSmoothly(E: Curve, P: RPoint, p: number): boolean {
  if (P === null) return true;
  if (valuationQ(P.x, p) < 0) return true; // reduces to O
  const { a1, a2, a3, a4 } = qa(E);
  const fy = add(add(mul(q(2), P.y), mul(a1, P.x)), a3);
  const fx = sub(add(add(mul(q(3), mul(P.x, P.x)), mul(mul(q(2), a2), P.x)), a4), mul(a1, P.y));
  const vy = isZero(fy) ? Infinity : valuationQ(fy, p);
  const vx = isZero(fx) ? Infinity : valuationQ(fx, p);
  return !(vy > 0 && vx > 0);
}

/** Primes dividing the discriminant (|Δ| is factored by trial division; fine for the curves used here). */
export function badPrimes(E: Curve): number[] {
  let n = invariants(E).discriminant;
  if (n < BigInt(0)) n = -n;
  const primes: number[] = [];
  let p = 2;
  const ZERO = BigInt(0);
  while (BigInt(p) * BigInt(p) <= n) {
    const P = BigInt(p);
    if (n % P === ZERO) {
      primes.push(p);
      while (n % P === ZERO) n /= P;
    }
    p += p === 2 ? 1 : 2;
    if (p > 2_000_000) throw new Error('Discriminant too large to factor here');
  }
  if (n > BigInt(1)) primes.push(Number(n));
  return primes;
}

