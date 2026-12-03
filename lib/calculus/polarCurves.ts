/**
 * Parametric and polar curves. Roulettes (the path of a pen fixed to a wheel
 * rolling along a line, around a circle or inside one) with their exact
 * velocities, arc lengths and areas; and polar curves r = f(θ) with the slope
 * dy/dx, the sector sums ½∑r²Δθ and the area ½∫r² dθ they approach.
 */

import { integrate, type Fn1 } from './numeric';

/**
 * Adaptive Simpson on many short pieces. Integrands here are periodic, and a
 * single Simpson panel over a whole period can sample only cusps (speed 0)
 * and wrongly decide it has converged.
 */
function integratePieces(f: Fn1, a: number, b: number, pieces = 48): number {
  let s = 0;
  const h = (b - a) / pieces;
  for (let i = 0; i < pieces; i++) s += integrate(f, a + i * h, a + (i + 1) * h, 1e-12);
  return s;
}

// ------------------------------------------------------------------ roulettes

export type RollMode = 'line' | 'epi' | 'hypo';

export interface Roulette {
  mode: RollMode;
  /** radius of the fixed circle (ignored on the line) */
  R: number;
  /** radius of the rolling wheel */
  r: number;
  /** distance of the pen from the wheel’s centre (d = r: on the rim) */
  d: number;
}

export interface RouletteState {
  centre: [number, number];
  pen: [number, number];
  velocity: [number, number];
  /** angle of the pen as seen from the wheel’s centre, for drawing spokes */
  spin: number;
}

/**
 * Position and velocity at parameter t, the angle the wheel’s centre has
 * turned through about the origin (or, on the line, the angle the wheel
 * itself has turned, so the centre is at (rt, r)).
 *   line:  (rt − d sin t, r − d cos t)
 *   epi:   ((R + r)cos t − d cos(ωt), (R + r)sin t − d sin(ωt)),  ω = (R + r)/r
 *   hypo:  ((R − r)cos t + d cos(ωt), (R − r)sin t − d sin(ωt)),  ω = (R − r)/r
 */
export function roulette({ mode, R, r, d }: Roulette, t: number): RouletteState {
  if (mode === 'line') {
    return {
      centre: [r * t, r],
      pen: [r * t - d * Math.sin(t), r - d * Math.cos(t)],
      velocity: [r - d * Math.cos(t), d * Math.sin(t)],
      spin: -Math.PI / 2 - t,
    };
  }
  if (mode === 'epi') {
    const A = R + r;
    const w = A / r;
    return {
      centre: [A * Math.cos(t), A * Math.sin(t)],
      pen: [A * Math.cos(t) - d * Math.cos(w * t), A * Math.sin(t) - d * Math.sin(w * t)],
      velocity: [-A * Math.sin(t) + d * w * Math.sin(w * t), A * Math.cos(t) - d * w * Math.cos(w * t)],
      spin: w * t + Math.PI,
    };
  }
  const A = R - r;
  const w = A / r;
  return {
    centre: [A * Math.cos(t), A * Math.sin(t)],
    pen: [A * Math.cos(t) + d * Math.cos(w * t), A * Math.sin(t) - d * Math.sin(w * t)],
    velocity: [-A * Math.sin(t) - d * w * Math.sin(w * t), A * Math.cos(t) - d * w * Math.cos(w * t)],
    spin: -w * t,
  };
}

/** The parameter span of one arch: from one touch of the pen to the next. */
export function archSpan(c: Roulette): number {
  return c.mode === 'line' ? 2 * Math.PI : (2 * Math.PI * c.r) / c.R;
}

/** Arc length over [t₀, t₁], integrating the speed |r′(t)|. */
export function rouletteLength(c: Roulette, t0: number, t1: number): number {
  return integratePieces((t) => Math.hypot(...roulette(c, t).velocity), t0, t1);
}

/**
 * Exact length of one arch when the pen is on the rim: 8r for the cycloid,
 * 8r(R + r)/R for an epicycloid, 8r(R − r)/R for a hypocycloid. (With the pen
 * off the rim the length is an elliptic integral: no elementary formula.)
 */
export function archLengthExact(c: Roulette): number | null {
  if (Math.abs(c.d - c.r) > 1e-12) return null;
  if (c.mode === 'line') return 8 * c.r;
  return c.mode === 'epi' ? (8 * c.r * (c.R + c.r)) / c.R : (8 * c.r * (c.R - c.r)) / c.R;
}

/** ∫ y dx under one arch of a trochoid: ∫₀^2π (r − d cos t)² dt = π(2r² + d²); 3πr² for the cycloid. */
export function archAreaExact(c: Roulette): number {
  return Math.PI * (2 * c.r * c.r + c.d * c.d);
}

/** ∫ y x′ dt over one arch, numerically: the area between one arch and the line. */
export function archArea(c: Roulette): number {
  return integratePieces((t) => {
    const s = roulette(c, t);
    return s.pen[1] * s.velocity[0];
  }, 0, 2 * Math.PI);
}

/**
 * Signed area ½∮(x dy − y dx) of the closed curve traced as the wheel goes
 * once round (R/r a whole number): π((R + r)² + d²(R + r)/r) outside,
 * π((R − r)² − d²(R − r)/r) inside. Loops are counted with their winding.
 */
export function closedAreaExact(c: Roulette): number {
  if (c.mode === 'epi') return Math.PI * ((c.R + c.r) ** 2 + (c.d * c.d * (c.R + c.r)) / c.r);
  return Math.PI * ((c.R - c.r) ** 2 - (c.d * c.d * (c.R - c.r)) / c.r);
}

export function closedArea(c: Roulette): number {
  return 0.5 * integratePieces((t) => {
    const s = roulette(c, t);
    return s.pen[0] * s.velocity[1] - s.pen[1] * s.velocity[0];
  }, 0, 2 * Math.PI);
}

// -------------------------------------------------------------- polar curves

/** (x, y) for the polar point (r, θ); negative r lands on the opposite ray. */
export function polarToXY(r: number, theta: number): [number, number] {
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

/**
 * Slope of the polar curve r = f(θ): with x = r cos θ and y = r sin θ,
 * dy/dx = (r′ sin θ + r cos θ)/(r′ cos θ − r sin θ).
 */
export function polarSlope(r: number, dr: number, theta: number): number {
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  return (dr * s + r * c) / (dr * c - r * s);
}

/** ½∑ r(θᵢ*)² Δθ over n equal wedges of [θ₁, θ₂], sampled at their middles. */
export function sectorSum(f: Fn1, t1: number, t2: number, n: number): number {
  const h = (t2 - t1) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const r = f(t1 + (i + 0.5) * h);
    if (Number.isFinite(r)) s += r * r;
  }
  return 0.5 * s * h;
}

/** ½∫ r² dθ over [θ₁, θ₂] (points where r is undefined contribute nothing). */
export function polarArea(f: Fn1, t1: number, t2: number): number {
  return 0.5 * integratePieces((t) => {
    const r = f(t);
    return Number.isFinite(r) ? r * r : 0;
  }, t1, t2, 32);
}
