import type { Vec } from '@/lib/polytopes/vec';

/**
 * Maps from the sphere in four dimensions to the ordinary ball: (z₁, z₂) goes to the quotient z₁^p : z₂^q, a point of
 * the plane with one point added. For p = q = 1 this is Hopf's map of 1931. The Hopf invariant is pq, the linking
 * number of what lies over any two ordinary points.
 */
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** The curves over a point of the ball, given by its height (−1 … 1, north where z₂ = 0) and its angle, in four dimensions. */
export function over(p: number, q: number, height: number, angle: number, steps = 160): number[][][] {
  const goal = Math.tan(Math.PI / 4 + 0.5 * Math.asin(Math.max(-1, Math.min(1, height))));
  // |z₁|^p / |z₂|^q rises from 0 to infinity with |z₁|, so halving finds the place.
  let [lo, hi] = [0, Math.PI / 2];
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    if (Math.sin(m) ** p < goal * Math.cos(m) ** q) lo = m;
    else hi = m;
  }
  const [r1, r2] = [Math.sin(lo), Math.cos(lo)];
  const d = gcd(p, q);
  return Array.from({ length: d }, (_, j) => Array.from({ length: steps }, (_, i) => {
    const t = (2 * Math.PI * i) / steps;
    const a = angle / p + (2 * Math.PI * j) / p + (q / d) * t;
    const b = (p / d) * t;
    return [r1 * Math.cos(a), r1 * Math.sin(a), r2 * Math.cos(b), r2 * Math.sin(b)];
  }));
}
/** The map itself. */
export function hopfMap(p: number, q: number, z: Vec): { height: number; angle: number } {
  const [m1, m2] = [Math.hypot(z[0], z[1]) ** p, Math.hypot(z[2], z[3]) ** q];
  const height = Math.sin(2 * (Math.atan2(m1, m2) - Math.PI / 4));
  return { height, angle: p * Math.atan2(z[1], z[0]) - q * Math.atan2(z[3], z[2]) };
}
/** The view from the last pole: straight lines from it, on to ordinary space. Far points are held at a distance. */
export function flatten(z: Vec, limit = 40): number[] {
  const k = 1 / Math.max(1 / limit, 1 - z[3]);
  return [z[0] * k, z[1] * k, z[2] * k];
}

/**
 * The linking number of two closed curves in space: looked at from a skew direction, the crossings where the first runs
 * over the second, counted with sign.
 */
export function linking(a: readonly Vec[], b: readonly Vec[]): number {
  const [s, t] = [0.3712, 0.1873];
  const view = (p: Vec) => [p[0] + s * p[2], p[1] + t * p[2], p[2]];
  const [A, B] = [a.map(view), b.map(view)];
  let sum = 0;
  for (let i = 0; i < A.length; i++) {
    const [p, p1] = [A[i], A[(i + 1) % A.length]];
    const [dx, dy] = [p1[0] - p[0], p1[1] - p[1]];
    for (let j = 0; j < B.length; j++) {
      const [q, q1] = [B[j], B[(j + 1) % B.length]];
      const [ex, ey] = [q1[0] - q[0], q1[1] - q[1]];
      const det = dx * ey - dy * ex;
      if (!det) continue;
      const [fx, fy] = [q[0] - p[0], q[1] - p[1]];
      const u = (fx * ey - fy * ex) / det;
      const v = (fx * dy - fy * dx) / det;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
      if (p[2] + u * (p1[2] - p[2]) > q[2] + v * (q1[2] - q[2])) sum += Math.sign(det);
    }
  }
  return sum;
}

/** A round loop in space with a ribbon that makes `twists` full turns about it, right-handed for a positive number. */
export interface Ribbon {
  at: number[];
  /** Direction perpendicular to the plane of the loop. */
  axis: number[];
  r: number;
  twists: number;
}
export function ribbonEdge(b: Ribbon, width: number, steps = 96): number[][] {
  const n = b.axis;
  const e = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const u0 = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]];
  const l = Math.hypot(...u0);
  const u = u0.map((v) => v / l);
  const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  return Array.from({ length: steps }, (_, i) => {
    const t = (2 * Math.PI * i) / steps;
    const out = u.map((v, k) => Math.cos(t) * v + Math.sin(t) * w[k]);
    const f = -b.twists * t;
    return b.at.map((v, k) => v + b.r * out[k] + width * (Math.cos(f) * out[k] + Math.sin(f) * n[k]));
  });
}
/** The number that Pontryagin's construction gives a set of ribbons: every ribbon's edge linked with every middle line. */
export function framing(list: readonly Ribbon[]): number {
  const middle = list.map((b) => ribbonEdge(b, 0));
  const edge = list.map((b) => ribbonEdge(b, 0.04));
  return middle.reduce((s, m) => s + edge.reduce((t, e) => t + linking(m, e), 0), 0);
}
