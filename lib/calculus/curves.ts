/**
 * Differential geometry of curves: derivatives of a parametrised curve by
 * high-order finite differences, the Frenet frame, curvature and torsion of
 * space curves, and signed curvature, centres of curvature and arc length
 * for plane curves.
 */

import { type Vec3, cross, dot, norm, normalize, scale, add } from './vectors';

export type SpaceCurveFn = (t: number) => Vec3;
export type PlaneCurveFn = (t: number) => [number, number];

/**
 * r′, r″ and r‴ at t by central differences on five points. The first two are
 * fourth-order accurate, the third second-order; with h ≈ 10⁻² the error is
 * far below what a readout shows, and rounding stays harmless.
 */
export function curveDerivatives(r: SpaceCurveFn, t: number, h = 1e-2): { d1: Vec3; d2: Vec3; d3: Vec3 } {
  const m2 = r(t - 2 * h);
  const m1 = r(t - h);
  const p0 = r(t);
  const p1 = r(t + h);
  const p2 = r(t + 2 * h);
  const d1: Vec3 = [0, 0, 0];
  const d2: Vec3 = [0, 0, 0];
  const d3: Vec3 = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    d1[i] = (-p2[i] + 8 * p1[i] - 8 * m1[i] + m2[i]) / (12 * h);
    d2[i] = (-p2[i] + 16 * p1[i] - 30 * p0[i] + 16 * m1[i] - m2[i]) / (12 * h * h);
    d3[i] = (p2[i] - 2 * p1[i] + 2 * m1[i] - m2[i]) / (2 * h * h * h);
  }
  return { d1, d2, d3 };
}

export interface FrenetData {
  point: Vec3;
  /** |r′| */
  speed: number;
  /** κ = |r′ × r″| / |r′|³ */
  curvature: number;
  /** τ = (r′ × r″) · r‴ / |r′ × r″|² */
  torsion: number;
  T: Vec3;
  /** undefined (zero) where κ = 0 */
  N: Vec3;
  B: Vec3;
}

/**
 * The Frenet frame at r(t). T = r′/|r′|, B = (r′ × r″)/|r′ × r″|, N = B × T,
 * so (T, N, B) is right-handed and N points towards the inside of the bend.
 */
export function frenet(r: SpaceCurveFn, t: number, h = 1e-2): FrenetData {
  const { d1, d2, d3 } = curveDerivatives(r, t, h);
  const speed = norm(d1);
  const c = cross(d1, d2);
  const cn = norm(c);
  const T = normalize(d1);
  const flat = cn < 1e-9 * Math.max(1, speed ** 3);
  const B: Vec3 = flat ? [0, 0, 0] : scale(c, 1 / cn);
  const N: Vec3 = flat ? [0, 0, 0] : cross(B, T);
  return {
    point: r(t),
    speed,
    curvature: speed > 1e-12 ? cn / speed ** 3 : 0,
    torsion: flat ? 0 : dot(c, d3) / (cn * cn),
    T,
    N,
    B,
  };
}

/** The centre of the osculating circle, r + N/κ (undefined when κ = 0). */
export function centreOfCurvature(f: FrenetData): Vec3 | null {
  if (f.curvature < 1e-9) return null;
  return add(f.point, scale(f.N, 1 / f.curvature));
}

// ---------------------------------------------------------------- plane curves

export interface PlaneCurvature {
  point: [number, number];
  /** unit tangent */
  T: [number, number];
  /** unit normal, T turned a quarter-turn anticlockwise */
  N: [number, number];
  speed: number;
  /** signed curvature (x′y″ − y′x″)/|r′|³, positive when bending to the left */
  kappa: number;
}

/** Signed curvature and frame of a plane curve at t. */
export function planeCurvature(r: PlaneCurveFn, t: number, h = 1e-3): PlaneCurvature {
  const m2 = r(t - 2 * h);
  const m1 = r(t - h);
  const p0 = r(t);
  const p1 = r(t + h);
  const p2 = r(t + 2 * h);
  const dx = (-p2[0] + 8 * p1[0] - 8 * m1[0] + m2[0]) / (12 * h);
  const dy = (-p2[1] + 8 * p1[1] - 8 * m1[1] + m2[1]) / (12 * h);
  const ddx = (-p2[0] + 16 * p1[0] - 30 * p0[0] + 16 * m1[0] - m2[0]) / (12 * h * h);
  const ddy = (-p2[1] + 16 * p1[1] - 30 * p0[1] + 16 * m1[1] - m2[1]) / (12 * h * h);
  const speed = Math.hypot(dx, dy);
  const T: [number, number] = speed > 1e-12 ? [dx / speed, dy / speed] : [1, 0];
  return {
    point: p0,
    T,
    N: [-T[1], T[0]],
    speed,
    kappa: speed > 1e-12 ? (dx * ddy - dy * ddx) / speed ** 3 : 0,
  };
}

/** The centre of curvature r + N/κ of a plane curve (the point on its evolute), or null where κ = 0. */
export function planeCentre(c: PlaneCurvature): [number, number] | null {
  if (Math.abs(c.kappa) < 1e-9) return null;
  return [c.point[0] + c.N[0] / c.kappa, c.point[1] + c.N[1] / c.kappa];
}

/**
 * A table for moving along a plane curve at constant speed: `n + 1` parameter
 * values and the cumulative arc length at each (summed chord lengths, which
 * fall short of the true length by O(1/n²) for smooth curves).
 */
export function arcLengthTable(r: PlaneCurveFn, t0: number, t1: number, n = 2000): { t: Float64Array; s: Float64Array } {
  const t = new Float64Array(n + 1);
  const s = new Float64Array(n + 1);
  let prev = r(t0);
  t[0] = t0;
  for (let i = 1; i <= n; i++) {
    t[i] = t0 + ((t1 - t0) * i) / n;
    const p = r(t[i]);
    s[i] = s[i - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1]);
    prev = p;
  }
  return { t, s };
}

/** Invert an arc-length table: the parameter at arc length `s` (linear interpolation). */
export function parameterAtLength(table: { t: Float64Array; s: Float64Array }, s: number): number {
  const { t, s: S } = table;
  const n = S.length - 1;
  if (s <= 0) return t[0];
  if (s >= S[n]) return t[n];
  let lo = 0;
  let hi = n;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (S[mid] <= s) lo = mid;
    else hi = mid;
  }
  const f = S[hi] > S[lo] ? (s - S[lo]) / (S[hi] - S[lo]) : 0;
  return t[lo] + f * (t[hi] - t[lo]);
}
