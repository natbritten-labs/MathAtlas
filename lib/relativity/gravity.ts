import { ARCSEC, AU, GM_SUN, C, R_SUN, SUN_SECONDS } from './constants';

/** Motion round a round mass, in units with G = c = 1 (lengths as multiples of the mass M) unless a function says otherwise. */

/** Mean of f over a full turn; exact to rounding for smooth periodic f. */
function turn(f: (psi: number) => number, n = 256): number {
  let s = 0;
  for (let k = 0; k < n; k++) s += f((2 * Math.PI * k) / n);
  return (2 * Math.PI * s) / n;
}
/**
 * Angle by which an orbit's closest point moves on per orbit, exactly, from Schwarzschild's solution:
 * (du/dφ)² = 2M (u − u₁)(u₂ − u)(u₃ − u), with u = 1/r and u₁ + u₂ + u₃ = 1/2M.
 */
export function perihelionAdvance(M: number, a: number, e: number): number {
  if (M === 0) return 0;
  const u1 = 1 / (a * (1 + e));
  const u2 = 1 / (a * (1 - e));
  const u3 = 1 / (2 * M) - u1 - u2;
  if (u3 <= u2) return Infinity;
  // 2M(u₃ − u) = 1 − 2M(u₁ + u₂ + u): expand 1/√(1 − q) − 1 without losing the small part.
  return turn((psi) => {
    const u = (u1 + u2) / 2 + ((u2 - u1) / 2) * Math.sin(psi);
    const q = 2 * M * (u1 + u2 + u);
    const root = Math.sqrt(1 - q);
    return q / (root * (1 + root));
  });
}
/** Einstein's formula of 1915, the first term of the exact answer. */
export const einsteinAdvance = (M: number, a: number, e: number) => (6 * Math.PI * M) / (a * (1 - e * e));

export interface Planet {
  name: string;
  /** Semi-major axis (AU), eccentricity, period (days). JPL approximate elements, J2000. */
  a: number;
  e: number;
  days: number;
}
export const PLANETS: readonly Planet[] = [
  { name: 'Mercury', a: 0.387099, e: 0.20563, days: 87.969 },
  { name: 'Venus', a: 0.723336, e: 0.00678, days: 224.701 },
  { name: 'Earth', a: 1.000003, e: 0.01671, days: 365.256 },
  { name: 'Mars', a: 1.52371, e: 0.09339, days: 686.98 },
  { name: 'Icarus', a: 1.07797, e: 0.82693, days: 408.8 },
];
/** General relativity's share of the advance, arcseconds per century. */
export function arcsecPerCentury({ a, e, days }: { a: number; e: number; days: number }): number {
  const M = GM_SUN / (C * C * AU);
  return (perihelionAdvance(M, a, e) * (36525 / days)) / ARCSEC;
}

export interface OrbitState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
/**
 * One step of a free fall round a mass, in the time of the falling clock. In Schwarzschild's
 * coordinates the exact equation looks like Newton's with one extra term, −3ML²/r⁴, whose strength
 * `gr` can be switched (1 is Einstein, 0 is Newton).
 */
export function orbitStep(s: OrbitState, M: number, dt: number, gr = 1): OrbitState {
  const L = s.x * s.vy - s.y * s.vx;
  const acc = (x: number, y: number): [number, number] => {
    const r2 = x * x + y * y;
    const k = (-M / (r2 * Math.sqrt(r2))) * (1 + (gr * 3 * L * L) / r2);
    return [k * x, k * y];
  };
  // Fourth-order symplectic (Forest–Ruth), so that Newton's ellipse really does close.
  const w = 1 / (2 - Math.cbrt(2));
  const c = [w / 2, (1 - w) / 2, (1 - w) / 2, w / 2];
  const d = [w, 1 - 2 * w, w, 0];
  let { x, y, vx, vy } = s;
  for (let i = 0; i < 4; i++) {
    x += c[i] * dt * vx;
    y += c[i] * dt * vy;
    if (d[i] !== 0) {
      const [ax, ay] = acc(x, y);
      vx += d[i] * dt * ax;
      vy += d[i] * dt * ay;
    }
  }
  return { x, y, vx, vy };
}
/** ½(energy² − 1): conserved by orbitStep. */
export function orbitEnergy(s: OrbitState, M: number, gr = 1): number {
  const r = Math.hypot(s.x, s.y);
  const L = s.x * s.vy - s.y * s.vx;
  return (s.vx ** 2 + s.vy ** 2) / 2 - M / r - (gr * M * L * L) / r ** 3;
}
/** The landscape an orbit of angular momentum L rolls in. */
export const effectivePotential = (r: number, M: number, L: number, gr = 1) => -M / r + (L * L) / (2 * r * r) - (gr * M * L * L) / r ** 3;

/** Bending of light whose closest approach is r0, exactly (radians). Infinite at and inside r0 = 3M. */
export function lightBending(M: number, r0: number): number {
  if (M === 0) return 0;
  if (r0 <= 3 * M) return Infinity;
  const u0 = 1 / r0;
  const n = 400;
  let s = 0;
  for (let k = 0; k <= n; k++) {
    // Substituting u = u₀(1 − q²) removes the square-root end point; the flat-space value is subtracted inside.
    const q = k / n;
    const u = u0 * (1 - q * q);
    const flat = u0 + u;
    const full = flat - 2 * M * (u0 * u0 + u0 * u + u * u);
    const diff = (flat - full) / (Math.sqrt(flat * full) * (Math.sqrt(flat) + Math.sqrt(full)));
    s += diff * (k === 0 || k === n ? 1 : k % 2 ? 4 : 2);
  }
  return (4 * Math.sqrt(u0) * s) / (3 * n);
}
/** Bending of light that grazes the Sun at `solarRadii`, arcseconds. */
export const sunBending = (solarRadii: number) => lightBending(GM_SUN / C ** 2, solarRadii * R_SUN) / ARCSEC;

/** Weak-field path of anything at speed v past a mass: `time` and `space` are the shares of the two parts of the metric. */
export function weakAcceleration(x: number, y: number, vx: number, vy: number, M: number, time = 1, space = 1): [number, number] {
  const r2 = x * x + y * y;
  const k = M / (r2 * Math.sqrt(r2));
  const v2 = vx * vx + vy * vy;
  const along = k * (x * vx + y * vy);
  return [-k * x * (time + space * v2) + 2 * (time + space) * vx * along, -k * y * (time + space * v2) + 2 * (time + space) * vy * along];
}

/** Extra round-trip time (seconds) for a radar echo passing the Sun at b, between bodies at rE and rP (all in AU, b in solar radii). */
export function shapiroDelay(rE: number, rP: number, b: number): number {
  const q = (b * R_SUN) / AU;
  const reach = (r: number) => Math.asinh(Math.sqrt(Math.max(0, r * r - q * q)) / q);
  return 4 * SUN_SECONDS * (reach(rE) + reach(rP));
}

/** Angle a gyroscope's axis turns per orbit at radius r, forward in the orbit's sense, exactly. */
export function geodeticTurn(M: number, r: number): number {
  const q = (3 * M) / r;
  return q >= 1 ? 2 * Math.PI : (2 * Math.PI * q) / (1 + Math.sqrt(1 - q));
}

/** Turning points (nearest, farthest) of a bound orbit of angular momentum L and energy E round M = 1; null if it is not bound outside the barrier. */
export function turningPoints(E: number, L: number): [number, number] | null {
  // E = −1/r + L²/2r² − L²/r³ as a cubic in u = 1/r: L²u³ − L²u²/2 + u + E = 0.
  const f = (u: number) => L * L * u * u * u - (L * L * u * u) / 2 + u + E;
  const disc = L * L - 12;
  if (disc < 0 || E >= 0) return null;
  // The bottom of the valley and the top of the barrier.
  const low = (L - Math.sqrt(disc)) / (6 * L);
  const high = (L + Math.sqrt(disc)) / (6 * L);
  if (f(low) < -1e-12 || f(high) > 0) return null;
  const root = (a: number, b: number) => {
    let [p, q] = [a, b];
    for (let i = 0; i < 60; i++) {
      const m = (p + q) / 2;
      if (f(m) > 0 === f(a) > 0) p = m;
      else q = m;
    }
    return (p + q) / 2;
  };
  return [1 / root(low, high), 1 / root(0, low)];
}
/** Sideways speed at rest radius r0 (M = 1) for which a fall ends exactly on top of the barrier: the edge between orbit and capture. */
export function edgeSpeed(r0: number): number {
  const over = (L: number) => effectivePotential(r0, 1, L) - effectivePotential((L * L - L * Math.sqrt(L * L - 12)) / 2, 1, L);
  let lo = Math.sqrt(12);
  let hi = 6;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (over(m) > 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2 / r0;
}
