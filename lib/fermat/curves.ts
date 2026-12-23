/**
 * Rational points on xⁿ + yⁿ = D. Genus 0 (n = 2): sweep a line and get all of them. Genus 1 (n = 3):
 * tangents make new points from old. Genus 2 or more (n ≥ 4): Faltings (1983) proved there are only
 * finitely many, without saying which.
 */
import { ONE, TWO, ZERO, abs, gcd, gcdNumber } from '@/lib/abc/bigint';
import { iroot } from './root';

export interface RationalPoint {
  /** The point (u/w, v/w) in lowest terms, w > 0. */
  u: bigint;
  v: bigint;
  w: bigint;
}

function reduced(u: bigint, v: bigint, w: bigint): RationalPoint {
  const g = gcd(gcd(abs(u), abs(v)), abs(w)) || ONE;
  const s = w < ZERO ? -ONE : ONE;
  return { u: (s * u) / g, v: (s * v) / g, w: (s * w) / g };
}

/** Where the line through (−1, 0) of slope s/t meets the unit circle again. */
export function circlePoint(s: number, t: number): RationalPoint {
  const [S, T] = [BigInt(s), BigInt(t)];
  return reduced(T * T - S * S, TWO * S * T, T * T + S * S);
}

/** Whether uⁿ + vⁿ = D·wⁿ. */
export function onFermatCurve({ u, v, w }: RationalPoint, n: number, D: number): boolean {
  const e = BigInt(n);
  return u ** e + v ** e === BigInt(D) * w ** e;
}

/** Every rational point of xⁿ + yⁿ = D with x, y ≥ 0 and denominator at most H, by exact search. */
export function searchPoints(n: number, D: number, H: number): RationalPoint[] {
  const out: RationalPoint[] = [];
  const e = BigInt(n);
  const top = D ** (1 / n);
  for (let w = 1; w <= H; w++) {
    const target = BigInt(D) * BigInt(w) ** e;
    for (let u = 0; u <= top * w + 1e-9; u++) {
      const y = Math.max(0, D - (u / w) ** n) ** (1 / n) * w;
      const v = Math.round(y);
      if (Math.abs(y - v) > 1e-6 * w && v !== 0) continue;
      if (gcdNumber(gcdNumber(u, v), w) !== 1) continue;
      if (BigInt(u) ** e + BigInt(v) ** e === target) out.push({ u: BigInt(u), v: BigInt(v), w: BigInt(w) });
    }
  }
  return out;
}

/** The tangent to x³ + y³ = D at (x, y) meets the curve again here. Null when it only meets it at infinity (x = y). */
export function tangentPoint({ u, v, w }: RationalPoint): RationalPoint | null {
  const [a, b] = [u ** BigInt(3), v ** BigInt(3)];
  if (a === b) return null;
  return reduced(u * (a + TWO * b), -v * (TWO * a + b), w * (a - b));
}

/** A starting point and its successive tangent points, stopping at `count` or when a tangent escapes to infinity. */
export function tangentChain(start: RationalPoint, count: number): RationalPoint[] {
  const out = [start];
  while (out.length < count) {
    const next = tangentPoint(out[out.length - 1]);
    if (!next || out.some((p) => p.u === next.u && p.v === next.v && p.w === next.w)) break;
    out.push(next);
  }
  return out;
}

export type Trichotomy = 'none or infinitely many' | 'finitely or infinitely many' | 'finitely many';

/** What the genus says about the rational points of a smooth plane curve of degree n. */
export function trichotomy(n: number): { genus: number; verdict: Trichotomy } {
  const genus = ((n - 1) * (n - 2)) / 2;
  return { genus, verdict: genus === 0 ? 'none or infinitely many' : genus === 1 ? 'finitely or infinitely many' : 'finitely many' };
}

/** Decimal value of a point, safe for coordinates with hundreds of digits. */
export function toDecimal({ u, v, w }: RationalPoint): [number, number] {
  const scale = BigInt(10) ** BigInt(12);
  return [Number((u * scale) / w) / 1e12, Number((v * scale) / w) / 1e12];
}

/** The whole numbers a sampled D takes in the demo have a point with small whole coordinates, from which the search starts. */
export function smallestWholePoint(n: number, D: number): RationalPoint | null {
  const e = BigInt(n);
  for (let u = 0; BigInt(u) ** e <= BigInt(D); u++) {
    const rest = BigInt(D) - BigInt(u) ** e;
    const v = iroot(rest, n);
    if (v ** e === rest) return { u: BigInt(u), v, w: ONE };
  }
  return null;
}
