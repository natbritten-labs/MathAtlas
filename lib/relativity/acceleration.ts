import type { Event2 } from './minkowski';

/** Acceleration and rotation in flat spacetime (c = 1). */

/** World line of a hovering-type observer at distance ρ from the horizon point: x = ρ cosh η, t = ρ sinh η. Felt acceleration 1/ρ. */
export const rindler = (rho: number, eta: number): Event2 => ({ x: rho * Math.cosh(eta), t: rho * Math.sinh(eta) });
/** Rocket coordinates (ρ, η) of an event, or null outside the wedge the rocket can both see and reach. */
export function toRindler(e: Event2): { rho: number; eta: number } | null {
  const s = (e.x - e.t) * (e.x + e.t);
  return s > 0 && e.x > 0 ? { rho: Math.sqrt(s), eta: Math.atanh(e.t / e.x) } : null;
}
/** Light from event `e` going in direction +x reaches the observer at ρ at this η; null if it never does (behind the horizon). */
export function reaches(e: Event2, rho: number): number | null {
  // On the ray t − x = u; on the observer t − x = −ρ e^{−η}.
  const u = e.t - e.x;
  return u < 0 ? -Math.log(-u / rho) : null;
}

/** A ship that starts at x0 at rest and speeds up at constant felt acceleration a: position, velocity, at launch-frame time t. */
export function hyperbolic(x0: number, a: number, t: number) {
  if (a === 0 || t <= 0) return { x: x0, beta: 0, gamma: 1, tau: Math.max(0, t) };
  const g = Math.sqrt(1 + (a * t) ** 2);
  return { x: x0 + (g - 1) / a, beta: (a * t) / g, gamma: g, tau: Math.asinh(a * t) / a };
}

/**
 * Bell's two ships, a string of length L between them, at launch-frame time t.
 * `front` = 'same' gives the front ship the same acceleration as the rear one; 'rigid' gives it
 * a/(1 + aL), which keeps the distance measured on board constant.
 */
export function bell(L: number, a: number, t: number, front: 'same' | 'rigid') {
  const rear = hyperbolic(0, a, t);
  const aFront = front === 'same' ? a : a / (1 + a * L);
  const lead = hyperbolic(L, aFront, t);
  const gap = lead.x - rear.x;
  // Distance to the front ship in the rear ship's momentary rest frame.
  const proper = properGap(rear, a, L, aFront);
  return { rear, lead, gap, proper, strain: proper / L - 1, frontAcceleration: aFront };
}
/** Follow the rear ship's line of "now" out to the front ship. */
function properGap(rear: { x: number; beta: number; gamma: number; tau: number }, a: number, L: number, aFront: number): number {
  if (rear.beta === 0) return L;
  const t0 = Math.sinh(a * rear.tau) / a;
  let lo = 0;
  let hi = L;
  const miss = (s: number) => {
    const x = rear.x + s * rear.gamma;
    const t = t0 + s * rear.gamma * rear.beta;
    return x - hyperbolic(L, aFront, t).x;
  };
  for (let i = 0; i < 80 && miss(hi) < 0; i++) hi *= 2;
  for (let i = 0; i < 90; i++) {
    const m = (lo + hi) / 2;
    if (miss(m) < 0) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

/** A ring of radius R turning with rim speed β: times for light round each way, by the clocks at rest and on the rim. */
export function sagnac(R: number, beta: number) {
  const round = 2 * Math.PI * R;
  const withSpin = round / (1 - beta);
  const against = round / (1 + beta);
  const g = 1 / Math.sqrt(1 - beta * beta);
  return {
    withSpin,
    against,
    difference: withSpin - against,
    rimDifference: (withSpin - against) / g,
    /** Rim circumference measured with rulers that ride on it. */
    rimLength: round * g,
    /** The mismatch when clocks are synchronised hand to hand round the rim: βC γ. */
    gap: g * beta * round,
  };
}
/** Difference in arrival, seconds, for a loop of area A (m²) turning at Ω (rad/s): 4AΩ/c². */
export const sagnacSeconds = (area: number, omega: number) => (4 * area * omega) / 299_792_458 ** 2;
