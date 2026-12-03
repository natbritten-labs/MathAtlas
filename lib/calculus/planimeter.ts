/**
 * The polar planimeter (Jakob Amsler, 1854). A pole arm of length a turns
 * about a fixed pole O; at its end, the elbow E, a tracer arm of length b is
 * hinged, and its far end T is the tracer the operator steers round a
 * shape. A measuring wheel sits on the tracer arm at distance c from the
 * elbow, with its axle along the arm, so it rolls only by the component of
 * its motion perpendicular to the arm and slides along it.
 *
 * Green’s theorem in kinematic form: as the arm (length b, unit direction u,
 * normal n) moves, it sweeps area at the rate b (n · v_mid). With the wheel
 * at W = E + c u, n · dW = n · dE + c dθ, so
 *
 *   area(T) − area(E) = b · roll + b (b/2 − c) Δθ.
 *
 * With the pole outside the shape the elbow just rocks back and forth
 * (area(E) = 0) and the arm returns to its starting angle (Δθ = 0): the
 * enclosed area is exactly b × roll. With the pole inside, both go once
 * round and a constant π(a² + b² − 2bc), the “zero circle”, is added.
 */

export type Pt = [number, number];

export interface Planimeter {
  pole: Pt;
  /** pole arm length |OE| */
  a: number;
  /** tracer arm length |ET| */
  b: number;
  /** wheel position along the tracer arm, measured from the elbow */
  c: number;
}

/** The nearest point to T that the tracer can reach: |T − O| must lie in [|a − b|, a + b]. */
export function clampReach(p: Planimeter, T: Pt, margin = 1e-3): Pt {
  const dx = T[0] - p.pole[0];
  const dy = T[1] - p.pole[1];
  const d = Math.hypot(dx, dy);
  const lo = Math.abs(p.a - p.b) + margin;
  const hi = p.a + p.b - margin;
  if (d >= lo && d <= hi) return T;
  const r = Math.min(hi, Math.max(lo, d));
  if (d < 1e-12) return [p.pole[0] + r, p.pole[1]];
  return [p.pole[0] + (dx / d) * r, p.pole[1] + (dy / d) * r];
}

/**
 * The elbow for tracer position T: an intersection of the circles |E − O| = a
 * and |E − T| = b. Of the two, returns the one nearer `prev` (to keep the
 * mechanism continuous), or the one to the left of O → T when `prev` is not
 * given. Null if T is out of reach.
 */
export function elbow(p: Planimeter, T: Pt, prev?: Pt): Pt | null {
  const [ox, oy] = p.pole;
  const dx = T[0] - ox;
  const dy = T[1] - oy;
  const d = Math.hypot(dx, dy);
  if (d > p.a + p.b + 1e-12 || d < Math.abs(p.a - p.b) - 1e-12 || d < 1e-12) return null;
  // distance from O along OT to the chord, and half the chord
  const along = (p.a * p.a - p.b * p.b + d * d) / (2 * d);
  const half = Math.sqrt(Math.max(0, p.a * p.a - along * along));
  const ux = dx / d;
  const uy = dy / d;
  const mx = ox + along * ux;
  const my = oy + along * uy;
  const left: Pt = [mx - half * uy, my + half * ux];
  const right: Pt = [mx + half * uy, my - half * ux];
  if (!prev) return left;
  const dl = Math.hypot(left[0] - prev[0], left[1] - prev[1]);
  const dr = Math.hypot(right[0] - prev[0], right[1] - prev[1]);
  return dl <= dr ? left : right;
}

export interface PlanimeterState {
  T: Pt;
  E: Pt;
  /** total roll of the wheel rim (a length), positive one way */
  roll: number;
  /** the angles of the tracer arm and of the pole arm, unwrapped, and their starting values */
  theta: number;
  phi: number;
  theta0: number;
  phi0: number;
  /** the running Green’s area ½ ∫ (x dy − y dx) of the tracer’s path */
  green: number;
}

const angleOf = (from: Pt, to: Pt) => Math.atan2(to[1] - from[1], to[0] - from[0]);
const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));

/** The state with the tracer at T and all counters at zero. */
export function startPlanimeter(p: Planimeter, T: Pt): PlanimeterState | null {
  const E = elbow(p, T);
  if (!E) return null;
  const theta = angleOf(E, T);
  const phi = angleOf(p.pole, E);
  return { T, E, roll: 0, theta, phi, theta0: theta, phi0: phi, green: 0 };
}

/**
 * Move the tracer from s.T to T in a straight line, in sub-steps no longer
 * than `maxStep`, updating the elbow, the wheel’s roll, both arm angles and
 * the Green’s-formula sum. Returns the new state (or the old one if T is out
 * of reach).
 */
export function movePlanimeter(p: Planimeter, s: PlanimeterState, T: Pt, maxStep = 0.01): PlanimeterState {
  const dist = Math.hypot(T[0] - s.T[0], T[1] - s.T[1]);
  const steps = Math.max(1, Math.ceil(dist / maxStep));
  let { E, roll, theta, phi, green } = s;
  let Tc: Pt = s.T;
  for (let k = 1; k <= steps; k++) {
    const Tn: Pt = [s.T[0] + ((T[0] - s.T[0]) * k) / steps, s.T[1] + ((T[1] - s.T[1]) * k) / steps];
    const En = elbow(p, Tn, E);
    if (!En) break;
    const th0 = angleOf(E, Tc);
    const th1 = angleOf(En, Tn);
    const dth = wrap(th1 - th0);
    // wheel positions and the arm normal at the midpoint of the step
    const W0: Pt = [E[0] + p.c * Math.cos(th0), E[1] + p.c * Math.sin(th0)];
    const W1: Pt = [En[0] + p.c * Math.cos(th1), En[1] + p.c * Math.sin(th1)];
    const thm = th0 + dth / 2;
    const nx = -Math.sin(thm);
    const ny = Math.cos(thm);
    roll += nx * (W1[0] - W0[0]) + ny * (W1[1] - W0[1]);
    theta += dth;
    phi += wrap(angleOf(p.pole, En) - angleOf(p.pole, E));
    green += (Tc[0] * Tn[1] - Tn[0] * Tc[1]) / 2;
    E = En;
    Tc = Tn;
  }
  return { ...s, T: Tc, E, roll, theta, phi, green };
}

/**
 * The area the planimeter reports: b × roll, plus the zero-circle
 * correction when the arms have turned (the pole inside the shape):
 * b (b/2 − c) Δθ + a² Δφ / 2.
 */
export function planimeterArea(p: Planimeter, s: PlanimeterState): number {
  return p.b * s.roll + p.b * (p.b / 2 - p.c) * (s.theta - s.theta0) + (p.a * p.a * (s.phi - s.phi0)) / 2;
}

/** Trace a closed polygon (counterclockwise for positive area) from its first vertex and back. */
export function traceLoop(p: Planimeter, loop: readonly Pt[], maxStep = 0.01): PlanimeterState | null {
  let s = startPlanimeter(p, loop[0]);
  if (!s) return null;
  for (let i = 1; i <= loop.length; i++) s = movePlanimeter(p, s, loop[i % loop.length], maxStep);
  return s;
}
