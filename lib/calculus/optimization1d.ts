/**
 * One-variable optimisation: the open box folded from a
 * sheet, the lifeguard’s fastest route (Snell’s law from T′(x) = 0), and the
 * points promised by the mean value theorem.
 */

import { zerosOf } from './graphShape';
import type { Fn1 } from './numeric';

// ---------------------------------------------------------------- the box

/** Volume of the open box folded from a W × H sheet with x × x squares cut from the corners. */
export function boxVolume(W: number, H: number, x: number): number {
  return x * (W - 2 * x) * (H - 2 * x);
}

/** V′(x) = 12x² − 4(W + H)x + WH. */
export function boxVolumeSlope(W: number, H: number, x: number): number {
  return 12 * x * x - 4 * (W + H) * x + W * H;
}

/**
 * The cut that maximises the volume: the smaller root of V′(x) = 0,
 * x* = [(W + H) − √(W² − WH + H²)] / 6, which always lies in (0, min(W, H)/2).
 */
export function bestBoxCut(W: number, H: number): { x: number; volume: number } {
  const x = (W + H - Math.sqrt(W * W - W * H + H * H)) / 6;
  return { x, volume: boxVolume(W, H, x) };
}

// ---------------------------------------------------------------- the lifeguard

/**
 * The beach: the shoreline is the x-axis, sand below (y < 0), water above
 * (y > 0). The lifeguard runs at v1 from (gx, gy) to the entry point (x, 0),
 * then swims at v2 to the swimmer at (sx, sy).
 */
export interface Beach {
  gx: number;
  gy: number;
  sx: number;
  sy: number;
  v1: number;
  v2: number;
}

/** Total time T(x) through the entry point (x, 0). */
export function rescueTime(b: Beach, x: number): number {
  return Math.hypot(x - b.gx, b.gy) / b.v1 + Math.hypot(b.sx - x, b.sy) / b.v2;
}

/**
 * The angles of the run and the swim, measured from the normal to the
 * shoreline, signed so that both are positive when the path heads the same
 * way along the shore. T′(x) = sin θ₁ / v₁ − sin θ₂ / v₂.
 */
export function pathAngles(b: Beach, x: number): { theta1: number; theta2: number; slope: number } {
  const theta1 = Math.atan2(x - b.gx, Math.abs(b.gy));
  const theta2 = Math.atan2(b.sx - x, Math.abs(b.sy));
  return { theta1, theta2, slope: Math.sin(theta1) / b.v1 - Math.sin(theta2) / b.v2 };
}

/**
 * The entry point minimising T. T is convex (a sum of convex functions), and
 * T′ goes from negative to positive between the lifeguard’s and the swimmer’s
 * x, so bisection on T′ finds the unique minimum.
 */
export function bestEntry(b: Beach): number {
  let lo = Math.min(b.gx, b.sx);
  let hi = Math.max(b.gx, b.sx);
  if (hi - lo < 1e-12) return lo;
  for (let i = 0; i < 80; i++) {
    const m = (lo + hi) / 2;
    if (pathAngles(b, m).slope < 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/**
 * Where a rescuer entering the water at (x, 0) is after `t` seconds: running
 * at v1 to the shore, then swimming at v2. Stops at the swimmer.
 */
export function positionOnRoute(b: Beach, x: number, t: number): [number, number] {
  const run = Math.hypot(x - b.gx, b.gy);
  const tRun = run / b.v1;
  if (t <= tRun) {
    const u = run > 0 ? (t * b.v1) / run : 1;
    return [b.gx + u * (x - b.gx), b.gy + u * -b.gy];
  }
  const swim = Math.hypot(b.sx - x, b.sy);
  const u = swim > 0 ? Math.min(1, ((t - tRun) * b.v2) / swim) : 1;
  return [x + u * (b.sx - x), u * b.sy];
}

// ---------------------------------------------------------------- mean value theorem

/**
 * Every c in (a, b) where f′(c) equals the secant slope m = (f(b) − f(a))/(b − a),
 * found as zeros (crossing or touching) of f′ − m. Points where f′ jumps
 * across m without equalling it (a corner) are not returned.
 */
export function meanValuePoints(f: Fn1, df: Fn1, a: number, b: number): { slope: number; points: number[] } {
  const slope = (f(b) - f(a)) / (b - a);
  const g = (x: number) => df(x) - slope;
  const span = b - a;
  const inset = span * 1e-6;
  const points = zerosOf(g, a + inset, b - inset, 800)
    .map((z) => z.x)
    .filter((c) => {
      const d = g(c);
      return Number.isFinite(d) && Math.abs(d) < 1e-6 * (1 + Math.abs(slope));
    });
  return { slope, points };
}
