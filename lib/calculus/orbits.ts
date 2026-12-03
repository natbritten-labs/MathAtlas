/**
 * Kepler orbits solved exactly. A planet on an ellipse with semi-major axis
 * a and eccentricity e about a sun of strength GM at the focus (the origin).
 * Time enters through Kepler’s equation M = E − e sin E, solved by Newton’s
 * method, so positions at any time are exact to rounding: no integrator
 * drift can fake (or spoil) the equal-areas law.
 */

export interface KeplerOrbit {
  a: number;
  e: number;
  GM: number;
}

export interface OrbitState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  /** eccentric anomaly */
  E: number;
}

/** The period 2π √(a³/GM) — Kepler’s third law. */
export function orbitalPeriod({ a, GM }: KeplerOrbit): number {
  return 2 * Math.PI * Math.sqrt((a * a * a) / GM);
}

/** The semi-minor axis b = a √(1 − e²). */
export function semiMinor({ a, e }: KeplerOrbit): number {
  return a * Math.sqrt(1 - e * e);
}

/** The angular momentum per unit mass h = |r × v| = √(GM a (1 − e²)), constant along the orbit. */
export function angularMomentum({ a, e, GM }: KeplerOrbit): number {
  return Math.sqrt(GM * a * (1 - e * e));
}

/** Solve Kepler’s equation E − e sin E = M for E. */
export function eccentricAnomaly(M: number, e: number): number {
  const m = ((M % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  let E = e < 0.8 ? m : Math.PI;
  for (let i = 0; i < 50; i++) {
    const step = (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
    E -= step;
    if (Math.abs(step) < 1e-14) break;
  }
  // restore the whole turns so E increases with time
  return E + (M - m);
}

/**
 * Position, velocity and acceleration at time t, with the planet at
 * perihelion (on the +x axis) at t = 0 and moving anticlockwise.
 */
export function orbitState(orbit: KeplerOrbit, t: number): OrbitState {
  const { a, e, GM } = orbit;
  const b = semiMinor(orbit);
  const n = Math.sqrt(GM / (a * a * a));
  const E = eccentricAnomaly(n * t, e);
  const cosE = Math.cos(E);
  const sinE = Math.sin(E);
  const x = a * (cosE - e);
  const y = b * sinE;
  const Edot = n / (1 - e * cosE);
  const r = Math.hypot(x, y);
  const k = -GM / (r * r * r);
  return { x, y, vx: -a * sinE * Edot, vy: b * cosE * Edot, ax: k * x, ay: k * y, E };
}

/** Curvature of the ellipse at eccentric anomaly E: ab / (a² sin²E + b² cos²E)^(3/2). */
export function ellipseCurvature(orbit: KeplerOrbit, E: number): number {
  const { a } = orbit;
  const b = semiMinor(orbit);
  const s = Math.sin(E);
  const c = Math.cos(E);
  return (a * b) / Math.pow(a * a * s * s + b * b * c * c, 1.5);
}

/**
 * The area swept by the line from the sun to the planet between times t0 and
 * t1, measured directly as a polygon fan (the shoelace formula on `n` chords),
 * not from the law it is meant to illustrate.
 */
export function sweptArea(orbit: KeplerOrbit, t0: number, t1: number, n = 200): number {
  let area = 0;
  let prev = orbitState(orbit, t0);
  for (let i = 1; i <= n; i++) {
    const p = orbitState(orbit, t0 + ((t1 - t0) * i) / n);
    area += (prev.x * p.y - p.x * prev.y) / 2;
    prev = p;
  }
  return area;
}
