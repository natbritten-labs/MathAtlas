/**
 * The rational points of finite order, found exactly.
 *
 * Nagell (1935) and Lutz (1937): on y² = x³ + Ax + B with whole-number A, B,
 * a point of finite order has whole-number coordinates (on a general equation
 * only up to factors of 2 and 3, which is why the search runs on this form), and either y = 0 or
 * y² divides 4A³ + 27B². So the torsion points are among finitely many
 * candidates, and each candidate is checked by adding it to itself: Mazur
 * (1977) proved the order is at most 12, so twelve additions decide.
 *
 * Any curve is moved to such an equation by X = 36x + 3b₂, Y = 108(2y + a₁x + a₃),
 * which gives Y² = X³ − 27c₄X − 54c₆, and the points found are moved back.
 * Reduction gives an independent bound: for a prime p of good reduction
 * (p odd), the torsion maps one-to-one into E(𝔽_p), so its size divides
 * #E(𝔽_p).
 */

import { addPoints, badPrimes, cubicRealRoots, onCurve, orderOf, type Curve, type RPoint } from './curve';
import { q, valuation } from './rational';
import { countPoints } from '@/lib/langlands/elliptic';

export interface TorsionPoint {
  point: RPoint;
  order: number;
}

function integerRootsNear(A: bigint, B: bigint, ySquared: bigint): bigint[] {
  // Real roots of X³ + AX + (B − y²) in floating point, then the nearest integers tested exactly.
  const roots = cubicRealRoots(1, 0, Number(A), Number(B - ySquared));
  const found = new Set<string>();
  const out: bigint[] = [];
  for (const r of roots) {
    if (!Number.isFinite(r)) continue;
    const base = Math.round(r);
    for (let d = -2; d <= 2; d++) {
      const X = BigInt(base + d);
      if (X * X * X + A * X + B === ySquared && !found.has(X.toString())) {
        found.add(X.toString());
        out.push(X);
      }
    }
  }
  return out;
}

/** c₄ and c₆ exactly (they pass 2⁵³ for curves with large coefficients). */
function exactC4C6(E: Curve): { b2: bigint; c4: bigint; c6: bigint } {
  const [a1, a2, a3, a4, a6] = [E.a1, E.a2, E.a3, E.a4, E.a6].map((n) => BigInt(n));
  const b2 = a1 * a1 + BigInt(4) * a2;
  const b4 = BigInt(2) * a4 + a1 * a3;
  const b6 = a3 * a3 + BigInt(4) * a6;
  return { b2, c4: b2 * b2 - BigInt(24) * b4, c6: -b2 * b2 * b2 + BigInt(36) * b2 * b4 - BigInt(216) * b6 };
}

/** All rational torsion points, O first, then by order. */
export function torsionPoints(E: Curve): TorsionPoint[] {
  const { b2, c4, c6 } = exactC4C6(E);
  const A = BigInt(-27) * c4;
  const B = BigInt(-54) * c6;
  // 4A³ + 27B² = −2¹²·3¹²·Δ·… : its primes are 2, 3 and those of Δ.
  const D = BigInt(4) * A * A * A + BigInt(27) * B * B;
  const absD = D < BigInt(0) ? -D : D;
  const primes = Array.from(new Set([2, 3, ...badPrimes(E)]));
  // Every y with y² | D.
  let ys: bigint[] = [BigInt(1)];
  for (const p of primes) {
    const v = valuation(absD, p);
    const next: bigint[] = [];
    for (const y of ys) {
      let f = BigInt(1);
      for (let k = 0; 2 * k <= v; k++) {
        next.push(y * f);
        f *= BigInt(p);
      }
    }
    ys = next;
  }
  const candidates: [bigint, bigint][] = [];
  for (const X of integerRootsNear(A, B, BigInt(0))) candidates.push([X, BigInt(0)]);
  for (const y of ys) {
    for (const X of integerRootsNear(A, B, y * y)) {
      candidates.push([X, y], [X, -y]);
    }
  }
  const points: TorsionPoint[] = [{ point: null, order: 1 }];
  const seen = new Set<string>();
  for (const [X, Y] of candidates) {
    // x = (X − 3b₂)/36, y = (Y/108 − a₁x − a₃)/2.
    const x = q(X - BigInt(3) * b2, 36);
    const yy = q(Y * BigInt(1), 108);
    const y = q(
      (yy.num * x.den - BigInt(E.a1) * x.num * yy.den - BigInt(E.a3) * x.den * yy.den),
      BigInt(2) * x.den * yy.den,
    );
    const P: RPoint = { x, y };
    if (!onCurve(E, P)) continue;
    const key = `${x.num}/${x.den},${y.num}/${y.den}`;
    if (seen.has(key)) continue;
    const order = orderOf(E, P, 12);
    if (order > 1) {
      seen.add(key);
      points.push({ point: P, order });
    }
  }
  return points.sort((a, b) => a.order - b.order);
}

/** The torsion group as invariant factors: [] trivial, [n] cyclic, [2, 2m] otherwise. */
export function torsionStructure(points: readonly TorsionPoint[]): number[] {
  const n = points.length;
  if (n === 1) return [];
  const twoTorsion = points.filter((t) => t.order === 2).length;
  if (twoTorsion === 3) return [2, n / 2];
  return [n];
}

/** gcd of #E(𝔽_p) over odd primes of good reduction up to `limit`: a multiple of the torsion order. */
export function torsionBoundFromReduction(E: Curve, limit = 60): number {
  const bad = new Set(badPrimes(E));
  let g = 0;
  for (let p = 3; p <= limit; p += 2) {
    let prime = true;
    for (let d = 3; d * d <= p; d += 2) if (p % d === 0) prime = false;
    if (!prime || bad.has(p)) continue;
    const n = countPoints(E, p);
    let a = g;
    let b = n;
    while (b) [a, b] = [b, a % b];
    g = a;
  }
  return g;
}

/** Sums of torsion points, checked to stay in the list (a group). */
export function isClosedUnderAddition(E: Curve, points: readonly TorsionPoint[]): boolean {
  const key = (P: RPoint) => (P === null ? 'O' : `${P.x.num}/${P.x.den},${P.y.num}/${P.y.den}`);
  const keys = new Set(points.map((t) => key(t.point)));
  return points.every((s) => points.every((t) => keys.has(key(addPoints(E, s.point, t.point)))));
}
