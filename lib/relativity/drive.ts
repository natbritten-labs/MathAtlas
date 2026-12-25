/** Driving on a surface F(x, y, z) = 0 at speed 1. With the wheel straight, the car follows a geodesic. */
export type V3 = readonly [number, number, number];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
export const unit = (a: V3): V3 => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
/** A surface of revolution about z, given by F(ρ, z) and its first and second derivatives. */
export interface Round {
  id: 'ball' | 'ring' | 'throat';
  F: (p: V3) => number;
  grad: (p: V3) => V3;
  /** v·(∇∇F)·v */
  bend: (p: V3, v: V3) => number;
  /** Radius and height at distance `u` along the profile; u runs over [from, to]. */
  profile: (u: number) => [number, number];
  range: readonly [number, number];
  /** Where the dashed circle is, as a value of u. */
  circle: number;
}
const TUBE = 0.62;
export const ROUND: readonly Round[] = [
  {
    id: 'ball', F: (p) => dot(p, p) - 1, grad: (p) => [2 * p[0], 2 * p[1], 2 * p[2]], bend: (_, v) => 2 * dot(v, v),
    profile: (u) => [Math.cos(u), Math.sin(u)], range: [-Math.PI / 2, Math.PI / 2], circle: 0.75,
  },
  {
    // (√(x² + y²) − 1)² + z² = TUBE²
    id: 'ring', F: (p) => (Math.hypot(p[0], p[1]) - 1) ** 2 + p[2] ** 2 - TUBE ** 2,
    grad: (p) => {
      const r = Math.hypot(p[0], p[1]);
      return [(2 * p[0] * (r - 1)) / r, (2 * p[1] * (r - 1)) / r, 2 * p[2]];
    },
    bend: (p, v) => {
      const r = Math.hypot(p[0], p[1]);
      const out = (p[0] * v[0] + p[1] * v[1]) / r;
      const round = (p[0] * v[1] - p[1] * v[0]) / r;
      return 2 * (out * out + v[2] * v[2] + ((r - 1) / r) * round * round);
    },
    profile: (u) => [1 + TUBE * Math.cos(u / TUBE), TUBE * Math.sin(u / TUBE)], range: [-Math.PI * TUBE, Math.PI * TUBE], circle: 0.5,
  },
  {
    // x² + y² − z² = ¼: two funnels joined by a throat.
    id: 'throat', F: (p) => p[0] ** 2 + p[1] ** 2 - p[2] ** 2 - 0.25, grad: (p) => [2 * p[0], 2 * p[1], -2 * p[2]], bend: (_, v) => 2 * (v[0] ** 2 + v[1] ** 2 - v[2] ** 2),
    profile: (u) => [Math.sqrt(0.25 + u * u), u], range: [-1.25, 1.25], circle: 0.45,
  },
];
export const normal = (s: Round, p: V3) => unit(s.grad(p));
/** Move a point back onto the surface. */
export function settle(s: Round, p: V3): V3 {
  let q = p;
  for (let i = 0; i < 3; i++) {
    const g = s.grad(q);
    q = add(q, g, -s.F(q) / dot(g, g));
  }
  return q;
}
export interface Car {
  p: V3;
  v: V3;
}
/** Drive a distance ds with the wheel turned so that the path bends to the left by `steer` radians per unit of length. */
export function drive(s: Round, c: Car, ds: number, steer: number): Car {
  const acc = (p: V3, v: V3): V3 => {
    const g = s.grad(p);
    const n = unit(g);
    return add([0, 0, 0].map((_, i) => (-s.bend(p, v) / Math.hypot(...g)) * n[i]) as unknown as V3, cross(n, v), steer);
  };
  const a1 = acc(c.p, c.v);
  const pm = add(add(c.p, c.v, ds / 2), a1, (ds * ds) / 8);
  const a2 = acc(pm, add(c.v, a1, ds / 2));
  const pe = add(add(c.p, c.v, ds), a2, (ds * ds) / 2);
  const a4 = acc(pe, add(c.v, a2, ds));
  const p = settle(s, c.p.map((x, i) => x + ds * c.v[i] + ((ds * ds) / 6) * (a1[i] + 2 * a2[i])) as unknown as V3);
  const v = c.v.map((x, i) => x + (ds / 6) * (a1[i] + 4 * a2[i] + a4[i])) as unknown as V3;
  const n = normal(s, p);
  return { p, v: unit(add(v, n, -dot(v, n))) };
}
/** The wheels on the left and right of the car, a distance `half` from its middle line. */
export function wheels(s: Round, c: Car, half: number): [V3, V3] {
  const side = cross(normal(s, c.p), c.v);
  return [settle(s, add(c.p, side, half)), settle(s, add(c.p, side, -half))];
}
/** A car on the dashed circle, heading along it, turned by `aim` radians to the left. */
export function startCar(s: Round, aim: number): Car {
  const [r, z] = s.profile(s.circle);
  const p: V3 = [r, 0, z];
  const along: V3 = [0, 1, 0];
  const left = cross(normal(s, p), along);
  return { p, v: unit(add([0, Math.cos(aim), 0], left, Math.sin(aim))) };
}
/** The steering that keeps a car on the dashed circle: ρ′/ρ, the rate at which circles grow across it. */
export function circleSteer(s: Round): number {
  const h = 1e-4;
  const [r0, z0] = s.profile(s.circle - h);
  const [r1, z1] = s.profile(s.circle + h);
  const grow = (r1 - r0) / Math.hypot(r1 - r0, z1 - z0);
  return -grow / s.profile(s.circle)[0];
}
