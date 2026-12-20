/**
 * Inside the horizon of a Schwarzschild black hole, in units G = c = M = 1.
 *
 * Ingoing Eddington–Finkelstein time t̃ = v − r, with v = t + r*, keeps the metric regular at r = 2:
 *   ds² = −(1 − 2/r) dt̃² + (4/r) dt̃ dr + (1 + 2/r) dr².
 * Radial light rays have dt̃/dr = −1 (ingoing) or (r + 2)/(r − 2) (outgoing).
 *
 * Kruskal–Szekeres null coordinates U = T − X, V = T + X satisfy UV = (1 − r/2) e^{r/2}: the horizon
 * is U = 0 or V = 0 and the singularity is UV = 1. Radial light rays are lines of constant U or V.
 */

import { GL, f } from './schwarzschild';

/** Slope dt̃/dr of the outgoing light ray in ingoing Eddington–Finkelstein coordinates. */
export function outgoingSlope(r: number): number {
  return (r + 2) / (r - 2);
}

/**
 * Unit directions (dr, dt̃) of the two edges of the future light cone at r: the ingoing edge
 * (−1, 1)/√2 and the outgoing edge along (r − 2, r + 2). Inside the horizon both point to smaller r.
 */
export function coneEdges(r: number): { ingoing: [number, number]; outgoing: [number, number] } {
  const s = Math.SQRT1_2;
  const n = Math.hypot(r - 2, r + 2);
  return { ingoing: [-s, s], outgoing: [(r - 2) / n, (r + 2) / n] };
}

/** t̃ along the ingoing light ray from (r0, t0). */
export function ingoingRay(r0: number, t0: number, r: number): number {
  return t0 - (r - r0);
}

/**
 * t̃ along the outgoing light ray from (r0, t0): t̃ = t0 + (r − r0) + 4 ln|(r − 2)/(r0 − 2)|.
 * The ray stays on one side of r = 2; returns NaN for r on the other side or for r0 = 2.
 */
export function outgoingRay(r0: number, t0: number, r: number): number {
  const a = r0 - 2;
  const b = r - 2;
  if (a === 0 || a * b <= 0) return NaN;
  return t0 + (r - r0) + 4 * Math.log(b / a);
}

/** UV at radius r: (1 − r/2) e^{r/2}. Equal to 1 at the singularity, 0 on the horizon. */
export function kruskalProduct(r: number): number {
  return (1 - r / 2) * Math.exp(r / 2);
}

/** The radius at which UV = p, for p ≤ 1 (solved by bisection on the decreasing product). */
export function radiusFromProduct(p: number): number {
  if (p >= 1) return 0;
  let lo = 0;
  let hi = 2;
  // Outside the horizon (p < 0) the radius can be large.
  while (kruskalProduct(hi) > p) hi *= 2;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (kruskalProduct(mid) > p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export interface KruskalPoint {
  U: number;
  V: number;
  r: number;
  tau: number;
}

/**
 * Radial fall from rest at R > 2 in Kruskal coordinates, parametrised by the cycloid angle η.
 * With q = √(R/2 − 1) and B(η) = 2q(η + (R/4)(η + sin η)),
 *   U = (sin(η/2) − q cos(η/2)) e^{(r − B)/4},   V = (sin(η/2) + q cos(η/2)) e^{(r + B)/4},
 * which is smooth through the horizon (U = 0). The overall boost is fixed so the horizon is
 * crossed at U = 0, V = 1, the same place for every R.
 */
export function kruskalPoint(R: number, eta: number): KruskalPoint {
  const q = Math.sqrt(R / 2 - 1);
  const B = (e: number) => 2 * q * (e + (R / 4) * (e + Math.sin(e)));
  const etaH = 2 * Math.atan(q);
  const vH = Math.log((2 * q) / Math.sqrt(1 + q * q)) + (2 + B(etaH)) / 4;
  const r = (R / 2) * (1 + Math.cos(eta));
  const s = Math.sin(eta / 2);
  const c = Math.cos(eta / 2);
  const U = (s - q * c) * Math.exp((r - B(eta)) / 4 + vH);
  const V = (s + q * c) * Math.exp((r + B(eta)) / 4 - vH);
  return { U, V, r, tau: Math.sqrt(R ** 3 / 8) * (eta + Math.sin(eta)) };
}

/** The whole fall from rest at R, sampled evenly in η. */
export function kruskalFall(R: number, samples = 400): KruskalPoint[] {
  return Array.from({ length: samples + 1 }, (_, i) => kruskalPoint(R, (Math.PI * i) / samples));
}

/** Penrose compactification: (x, y) = (ṽ − ũ, ṽ + ũ) with ũ = arctan U, ṽ = arctan V. */
export function penrose(U: number, V: number): [number, number] {
  const u = Math.atan(U);
  const v = Math.atan(V);
  return [v - u, v + u];
}

/**
 * Proper time to fall radially from r down to r = 0 along a geodesic of energy E (per unit mass),
 * for r ≤ 2, where every E is allowed: ∫₀ʳ dr′/√(E² − 1 + 2/r′). With r′ = 2 sin²φ the integrand
 * 4 sin²φ cos φ/√(E² sin²φ + cos²φ) is bounded, and it is split at φ = π/2 − 4|E| where a small E
 * makes it turn sharply.
 */
export function properTimeToSingularity(E: number, r = 2): number {
  const top = Math.asin(Math.sqrt(Math.max(0, Math.min(2, r)) / 2));
  const e2 = E * E;
  const g = (phi: number) => {
    const s = Math.sin(phi);
    const c = Math.cos(phi);
    return (4 * s * s * c) / Math.sqrt(e2 * s * s + c * c);
  };
  const quad = (a: number, b: number) => {
    let sum = 0;
    for (let i = 0; i < GL.x.length; i++) sum += GL.w[i] * g(a + (b - a) * GL.x[i]);
    return sum * (b - a);
  };
  const split = Math.max(0, Math.min(top, Math.PI / 2 - 4 * Math.abs(E)));
  return quad(0, split) + quad(split, top);
}

/** Proper time from the horizon to the singularity, from rest at R (E = √(1 − 2/R)); π at R = 2. */
export function horizonToSingularity(R: number): number {
  return properTimeToSingularity(Math.sqrt(Math.max(0, f(R))));
}

/**
 * Lorentz factor between two radial infallers of energies E1 and E2 passing the same radius r < 2:
 * γ = (√(E1² − f)√(E2² − f) − E1E2)/|f| with f = 1 − 2/r < 0.
 */
export function relativeGamma(E1: number, E2: number, r: number): number {
  const fr = f(r);
  if (fr >= 0) return NaN;
  return (Math.sqrt(E1 * E1 - fr) * Math.sqrt(E2 * E2 - fr) - E1 * E2) / -fr;
}

/**
 * A fall from rest at R that, at radius rBurn < 2, changes its energy to E2 with an instant
 * rocket burn. Returns the proper time from the horizon to the singularity and the speed change.
 */
export function burnPlan(R: number, rBurn: number, E2: number): { tau: number; gamma: number; deltaV: number } {
  const E1 = Math.sqrt(Math.max(0, f(R)));
  const rb = Math.max(1e-9, Math.min(2, rBurn));
  const tau = properTimeToSingularity(E1, 2) - properTimeToSingularity(E1, rb) + properTimeToSingularity(E2, rb);
  const gamma = rb >= 2 ? 1 : relativeGamma(E1, E2, rb);
  return { tau, gamma, deltaV: Math.sqrt(Math.max(0, 1 - 1 / (gamma * gamma))) };
}
