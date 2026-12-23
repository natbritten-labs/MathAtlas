/** Möbius maps z ↦ (az + b)/(cz + d), circles and lines, and the sphere they act on. */
import { abs, add, cx, div, mul, ONE, scale, sqrt, sub, type Complex } from './arithmetic';

export interface Mobius {
  a: Complex;
  b: Complex;
  c: Complex;
  d: Complex;
}

/** A value, or infinity: the map is defined on both. */
export type Point = Complex | 'infinity';

export function applyMobius(m: Mobius, z: Point): Point {
  const top = z === 'infinity' ? m.a : add(mul(m.a, z), m.b);
  const bottom = z === 'infinity' ? m.c : add(mul(m.c, z), m.d);
  return abs(bottom) <= 1e-14 * abs(top) ? 'infinity' : div(top, bottom);
}

/** First n, then m. */
export const compose = (m: Mobius, n: Mobius): Mobius => ({
  a: add(mul(m.a, n.a), mul(m.b, n.c)),
  b: add(mul(m.a, n.b), mul(m.b, n.d)),
  c: add(mul(m.c, n.a), mul(m.d, n.c)),
  d: add(mul(m.c, n.b), mul(m.d, n.d)),
});
export const determinant = (m: Mobius) => sub(mul(m.a, m.d), mul(m.b, m.c));
export const inverseMobius = (m: Mobius): Mobius => ({ a: m.d, b: scale(m.b, -1), c: scale(m.c, -1), d: m.a });

/** The map taking p, q, r to 0, 1, ∞: the cross-ratio (z − p)(q − r)/((z − r)(q − p)). */
const toStandard = (p: Complex, q: Complex, r: Complex): Mobius => {
  const s = sub(q, r);
  const t = sub(q, p);
  return { a: s, b: scale(mul(p, s), -1), c: t, d: scale(mul(r, t), -1) };
};

/** The one Möbius map that sends three distinct points to three distinct points. Null if two coincide. */
export function throughThree(from: readonly [Complex, Complex, Complex], to: readonly [Complex, Complex, Complex]): Mobius | null {
  const distinct = (p: readonly Complex[]) => abs(sub(p[0], p[1])) > 1e-9 && abs(sub(p[1], p[2])) > 1e-9 && abs(sub(p[0], p[2])) > 1e-9;
  if (!distinct(from) || !distinct(to)) return null;
  return compose(inverseMobius(toStandard(...to)), toStandard(...from));
}

export function crossRatio(z: Complex, p: Complex, q: Complex, r: Complex): Point {
  return applyMobius(toStandard(p, q, r), z);
}

/** The point whose cross-ratio with p, q, r is x: real x runs round their circle. */
export function withCrossRatio(x: Complex, p: Complex, q: Complex, r: Complex): Point {
  return applyMobius(inverseMobius(toStandard(p, q, r)), x);
}

export type MobiusKind = 'identity' | 'parabolic' | 'elliptic' | 'hyperbolic' | 'loxodromic';

/** Fixed points and the multiplier λ: around the fixed points the map is w ↦ λw. */
export function anatomy(m: Mobius): { kind: MobiusKind; fixed: Point[]; multiplier: Complex } {
  const det = sqrt(determinant(m));
  const [a, b, c, d] = [m.a, m.b, m.c, m.d].map((v) => div(v, det));
  const t = add(a, d);
  const disc = sub(mul(t, t), cx(4));
  const size = abs(a) + abs(b) + abs(c) + abs(d);
  if (abs(b) + abs(c) + abs(sub(a, d)) < 1e-10 * size) return { kind: 'identity', fixed: [], multiplier: ONE };
  const root = sqrt(disc);
  const l = scale(add(t, root), 0.5);
  const multiplier = mul(l, l);
  const fixed: Point[] = abs(c) < 1e-12 * size
    ? [abs(sub(d, a)) < 1e-12 * size ? 'infinity' : div(b, sub(d, a)), 'infinity']
    : [div(add(sub(a, d), root), scale(c, 2)), div(sub(sub(a, d), root), scale(c, 2))];
  if (abs(disc) < 1e-9) return { kind: 'parabolic', fixed: [fixed[0]], multiplier: ONE };
  const r = abs(multiplier);
  const kind = Math.abs(r - 1) < 1e-9 ? 'elliptic' : Math.abs(multiplier.im) < 1e-9 * r && multiplier.re > 0 ? 'hyperbolic' : 'loxodromic';
  return { kind, fixed, multiplier };
}

export interface Circle {
  centre: Complex;
  radius: number;
}
export interface Line {
  through: Complex;
  direction: Complex;
}

/** The circle through three points, or the line if they are in line. */
export function circleThrough(p: Complex, q: Complex, r: Complex): Circle | Line {
  const b = sub(q, p);
  const c = sub(r, p);
  const d = 2 * (b.re * c.im - b.im * c.re);
  if (Math.abs(d) < 1e-9 * (abs(b) + abs(c)) ** 2) return { through: p, direction: scale(b, 1 / (abs(b) || 1)) };
  const b2 = b.re * b.re + b.im * b.im;
  const c2 = c.re * c.re + c.im * c.im;
  const u = cx((c.im * b2 - b.im * c2) / d, (b.re * c2 - c.re * b2) / d);
  return { centre: add(p, u), radius: abs(u) };
}

/** Stereographic projection from the north pole of the unit sphere to the plane through its equator. */
export function toSphere(z: Point): [number, number, number] {
  if (z === 'infinity') return [0, 0, 1];
  const s = z.re * z.re + z.im * z.im;
  if (!Number.isFinite(s)) return [0, 0, 1];
  return [(2 * z.re) / (s + 1), (2 * z.im) / (s + 1), (s - 1) / (s + 1)];
}
export function fromSphere([x, y, h]: readonly [number, number, number]): Point {
  return h > 1 - 1e-15 ? 'infinity' : cx(x / (1 - h), y / (1 - h));
}

/** The Möbius map that turns the sphere about the unit axis by an angle. */
export function rotation([x, y, h]: readonly [number, number, number], angle: number): Mobius {
  const c = Math.cos(angle / 2);
  const s = Math.sin(angle / 2);
  return { a: cx(c, s * h), b: cx(-s * y, s * x), c: cx(s * y, s * x), d: cx(c, -s * h) };
}
