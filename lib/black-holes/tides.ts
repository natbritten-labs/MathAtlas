import { HORIZON, etaAtProperTime, infallAt, properFallTime } from './schwarzschild';
import { C, G } from './units';

/**
 * Tides near a black hole.
 *
 * For a body falling radially, the tidal accelerations in its own freely falling frame are exactly
 * the Newtonian ones: +2GM/r³ per metre along the radius (a stretch) and −GM/r³ per metre across it
 * (a squeeze). In geometric units these are the components of the Riemann tensor in that frame.
 */

/** Difference in acceleration between head and feet, m/s², across length L metres at radius r metres. */
export function tidalAcceleration(massKg: number, r: number, L: number): number {
  return (2 * G * massKg * L) / r ** 3;
}

/** The same at the horizon r = 2GM/c²: c⁶L / (4G²M²). It falls as 1/M². */
export function tidalAtHorizon(massKg: number, L: number): number {
  const rs = (2 * G * massKg) / (C * C);
  return tidalAcceleration(massKg, rs, L);
}

/** The radius at which the stretch across L reaches `limit` m/s². */
export function radiusForTide(massKg: number, L: number, limit: number): number {
  return Math.cbrt((2 * G * massKg * L) / limit);
}

/**
 * Tidal disruption radius of a star of mass m and radius R* by a black hole of mass M: roughly where
 * the hole's tide equals the star's self-gravity, r_t = R* (M/m)^(1/3).
 */
export function disruptionRadius(holeKg: number, starKg: number, starRadius: number): number {
  return starRadius * Math.cbrt(holeKg / starKg);
}

/** The Hills mass, at which r_t equals the horizon 2GM/c²: above it a star is swallowed whole. */
export function hillsMass(starKg: number, starRadius: number): number {
  // R* (M/m)^(1/3) = 2GM/c²  ⇒  M = (R* c² / 2G)^(3/2) / √m
  return (starRadius * C * C / (2 * G)) ** 1.5 / Math.sqrt(starKg);
}

export interface DeviationSample {
  tau: number;
  r: number;
  /** Separation along the radius and across it, relative to the start. */
  radial: number;
  transverse: number;
}

/**
 * Two nearby particles dropped from rest at R (units of M), side by side and one above the other.
 * Integrates the geodesic deviation equations d²ξ/dτ² = (2/r³)ξ (radial) and −(1/r³)ξ
 * (transverse) along the fall, with r(τ) from the exact cycloid, down to rEnd.
 */
export function deviationAlongFall(R: number, rEnd = 0.2, steps = 4000): DeviationSample[] {
  const total = properFallTime(R);
  const rAt = (tau: number) => infallAt(R, etaAtProperTime(R, tau)).r;
  // Find the proper time at rEnd by bisection.
  let lo = 0;
  let hi = total;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (rAt(mid) > rEnd) lo = mid;
    else hi = mid;
  }
  const tauEnd = lo;
  const h = tauEnd / steps;
  let xr = 1;
  let vr = 0;
  let xt = 1;
  let vt = 0;
  const out: DeviationSample[] = [{ tau: 0, r: R, radial: 1, transverse: 1 }];
  for (let i = 0; i < steps; i++) {
    const t0 = i * h;
    const k = (tau: number) => 1 / rAt(tau) ** 3;
    const a0 = k(t0);
    const am = k(t0 + h / 2);
    const a1 = k(t0 + h);
    // RK4 for x″ = c·a(τ)·x.
    const step = (x: number, v: number, c: number): [number, number] => {
      const k1x = v;
      const k1v = c * a0 * x;
      const k2x = v + (h / 2) * k1v;
      const k2v = c * am * (x + (h / 2) * k1x);
      const k3x = v + (h / 2) * k2v;
      const k3v = c * am * (x + (h / 2) * k2x);
      const k4x = v + h * k3v;
      const k4v = c * a1 * (x + h * k3x);
      return [x + (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x), v + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v)];
    };
    [xr, vr] = step(xr, vr, 2);
    [xt, vt] = step(xt, vt, -1);
    const tau = t0 + h;
    out.push({ tau, r: rAt(tau), radial: xr, transverse: xt });
  }
  return out;
}

/** The deviation sample nearest the horizon. */
export function atHorizon(track: readonly DeviationSample[]): DeviationSample {
  let best = track[0];
  for (const s of track) if (Math.abs(s.r - HORIZON) < Math.abs(best.r - HORIZON)) best = s;
  return best;
}
