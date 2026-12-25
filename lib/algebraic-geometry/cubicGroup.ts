/** Adding points on y² = x³ + ax + b: with real numbers, with exact fractions, and modulo a prime. A null point is the one at infinity. */
import { q, qadd, qdiv, qmul, qneg, qsub, qzero, type Q } from './rational';
import { realRootsOf } from './numeric';

export type Point = readonly [number, number] | null;
export const discriminant = (a: number, b: number) => -16 * (4 * a ** 3 + 27 * b * b);
/** Null for a singular curve. */
export const jInvariant = (a: number, b: number) => {
  const d = 4 * a ** 3 + 27 * b * b;
  return d === 0 ? null : (1728 * 4 * a ** 3) / d;
};
export const rootsOf = (a: number, b: number) => realRootsOf([b, a, 0, 1]);
export const negate = (p: Point): Point => p && [p[0], -p[1]];

/** Slope of the line through two points, or of the tangent. Null for an upright line. */
export function slope(a: number, p: Point, r: Point, near = 1e-7): number | null {
  if (!p || !r) return null;
  if (Math.hypot(p[0] - r[0], p[1] - r[1]) < near) return Math.abs(p[1]) < near ? null : (3 * p[0] ** 2 + a) / (2 * p[1]);
  return Math.abs(p[0] - r[0]) < near * 1e-2 ? null : (r[1] - p[1]) / (r[0] - p[0]);
}
/** The third place where the line meets the curve. */
export function third(a: number, p: Point, r: Point): Point {
  if (!p) return negate(r);
  if (!r) return negate(p);
  const m = slope(a, p, r);
  if (m === null) return null;
  const x = m * m - p[0] - r[0];
  return [x, p[1] + m * (x - p[0])];
}
export const addPoints = (a: number, p: Point, r: Point): Point => (!p ? r : !r ? p : negate(third(a, p, r)));

/** The point of the curve nearest to (x, y), looking along the curve near x. */
export function nearest(a: number, b: number, x: number, y: number): [number, number] {
  let best: [number, number, number] = [Infinity, 0, 0];
  const look = (u: number) => {
    const v = u ** 3 + a * u + b;
    if (v < 0) return;
    const w = Math.sqrt(v) * (y < 0 ? -1 : 1);
    const d = (u - x) ** 2 + (w - y) ** 2;
    if (d < best[0]) best = [d, u, w];
  };
  for (const r of rootsOf(a, b)) look(r);
  let [lo, hi] = [x - 4, x + 4];
  for (const r of rootsOf(a, b)) if (r > hi) hi = r + 1;
  for (let pass = 0; pass < 6; pass++) {
    const step = (hi - lo) / 80;
    for (let i = 0; i <= 80; i++) look(lo + i * step);
    [lo, hi] = [best[1] - step, best[1] + step];
  }
  return [best[1], best[2]];
}

export type QPoint = { x: Q; y: Q } | null;
export function qAddPoints(a: Q, p: QPoint, r: QPoint): QPoint {
  if (!p) return r;
  if (!r) return p;
  let m: Q;
  if (qzero(qsub(p.x, r.x))) {
    if (qzero(qadd(p.y, r.y))) return null;
    m = qdiv(qadd(qmul(q(3), qmul(p.x, p.x)), a), qmul(q(2), p.y));
  } else m = qdiv(qsub(r.y, p.y), qsub(r.x, p.x));
  const x = qsub(qsub(qmul(m, m), p.x), r.x);
  return { x, y: qneg(qadd(p.y, qmul(m, qsub(x, p.x)))) };
}

const mod = (v: number, p: number) => ((v % p) + p) % p;
export function inverse(v: number, p: number): number {
  let [a, b, x, y] = [mod(v, p), p, 1, 0];
  while (b) {
    const k = Math.floor(a / b);
    [a, b, x, y] = [b, a - k * b, y, x - k * y];
  }
  return mod(x, p);
}
/** Slope and height of the line y = mx + c through two points modulo p, or null for an upright one. */
export function lineMod(a: number, p: number, P: Point, R: Point): { m: number; c: number } | null {
  if (!P || !R) return null;
  let m: number;
  if (P[0] === R[0]) {
    if (mod(P[1] + R[1], p) === 0) return null;
    m = mod(mod(3 * P[0] * P[0] + a, p) * inverse(2 * P[1], p), p);
  } else m = mod(mod(R[1] - P[1], p) * inverse(R[0] - P[0], p), p);
  return { m, c: mod(P[1] - m * P[0], p) };
}
export function addMod(a: number, p: number, P: Point, R: Point): Point {
  if (!P) return R;
  if (!R) return P;
  const l = lineMod(a, p, P, R);
  if (!l) return null;
  const x = mod(l.m * l.m - P[0] - R[0], p);
  return [x, mod(-(l.m * x + l.c), p)];
}
export function pointsMod(a: number, b: number, p: number): [number, number][] {
  const out: [number, number][] = [];
  for (let x = 0; x < p; x++) for (let y = 0; y < p; y++) if (mod(y * y - (((x * x) % p) * x + a * x + b), p) === 0) out.push([x, y]);
  return out;
}
export const smoothMod = (a: number, b: number, p: number) => p > 3 && mod(4 * a ** 3 + 27 * b * b, p) !== 0;
/** P, 2P, 3P, … up to and including the point at infinity. */
export function multiplesMod(a: number, p: number, P: Point): Point[] {
  const out: Point[] = [P];
  while (out[out.length - 1] && out.length <= 4 * p + 8) out.push(addMod(a, p, out[out.length - 1], P));
  return out;
}
