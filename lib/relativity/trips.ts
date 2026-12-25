import { addVelocities, gamma, lightMeets, properTime, type Event2 } from './minkowski';

/** A journey as a list of legs, each at a constant velocity for a time measured at home. */
export interface Leg {
  beta: number;
  duration: number;
}
export function tripLine(legs: readonly Leg[]): Event2[] {
  const out: Event2[] = [{ x: 0, t: 0 }];
  for (const { beta, duration } of legs) {
    const p = out[out.length - 1];
    out.push({ x: p.x + beta * duration, t: p.t + duration });
  }
  return out;
}

/** Yearly signals from one world line to another: when sent (by the sender's clock) and when received. */
export function yearlySignals(sender: readonly Event2[], receiver: readonly Event2[], step = 1): { sent: Event2; got: Event2; receiverAge: number }[] {
  const out: { sent: Event2; got: Event2; receiverAge: number }[] = [];
  const total = properTime(sender);
  for (let k = 1; k * step < total - 1e-9 && k < 200; k++) {
    const sent = eventAtAge(sender, k * step);
    const hits = ([1, -1] as const).map((d) => lightMeets(receiver, sent, d)).filter((e): e is Event2 => e !== null);
    if (!hits.length) continue;
    const got = hits.reduce((a, b) => (a.t <= b.t ? a : b));
    out.push({ sent, got, receiverAge: ageAt(receiver, got.t) });
  }
  return out;
}

export function eventAtAge(line: readonly Event2[], age: number): Event2 {
  let done = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const len = properTime([a, b]);
    if (age <= done + len + 1e-12 && len > 0) {
      const u = (age - done) / len;
      return { x: a.x + u * (b.x - a.x), t: a.t + u * (b.t - a.t) };
    }
    done += len;
  }
  return line[line.length - 1];
}
export function ageAt(line: readonly Event2[], t: number): number {
  let done = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const len = properTime([a, b]);
    if (t <= b.t) return done + (b.t > a.t ? ((t - a.t) / (b.t - a.t)) * len : 0);
    done += len;
  }
  return done;
}

/** One gravity in light-years per year²: a pleasant accident that it is so close to 1. */
export const ONE_G = (9.80665 * (365.25 * 86400)) / 299_792_458;

/** Speeding up at a steady felt acceleration `a` (light-years/year²) for ship's time τ. */
export const cruise = (a: number, tau: number) => ({
  t: Math.sinh(a * tau) / a,
  x: (Math.cosh(a * tau) - 1) / a,
  beta: Math.tanh(a * tau),
  gamma: Math.cosh(a * tau),
});

export interface FlightPlan {
  shipYears: number;
  homeYears: number;
  topBeta: number;
  topGamma: number;
  /** Starting mass over arriving mass for a perfect light-emitting rocket. */
  massRatio: number;
}
/** Speed up for half the distance, turn round, slow down for the other half. */
export function halfAndHalf(distance: number, a: number): FlightPlan {
  const g = 1 + (a * distance) / 2;
  const half = Math.acosh(g) / a;
  return { shipYears: 2 * half, homeYears: (2 * Math.sqrt(g * g - 1)) / a, topBeta: Math.sqrt(1 - 1 / (g * g)), topGamma: g, massRatio: Math.exp(2 * a * half) };
}
/** Where the half-and-half ship is at ship's time τ. */
export function flightAt(distance: number, a: number, tau: number): { x: number; t: number; beta: number; gamma: number } {
  const plan = halfAndHalf(distance, a);
  const T = Math.max(0, Math.min(plan.shipYears, tau));
  if (T <= plan.shipYears / 2) return cruise(a, T);
  const back = cruise(a, plan.shipYears - T);
  return { x: distance - back.x, t: plan.homeYears - back.t, beta: back.beta, gamma: back.gamma };
}

/** Twins in a universe that closes on itself: the coaster goes once round (circumference L) at β without ever turning. */
export function roundTheWorld(L: number, beta: number): { home: number; traveller: number } {
  const home = L / Math.abs(beta);
  return { home, traveller: home / gamma(beta) };
}

/** Speeds of a stack of launchers, each firing the next at w relative to itself. */
export function launchChain(w: number, n: number): { einstein: number[]; galileo: number[] } {
  const einstein: number[] = [];
  let v = 0;
  for (let k = 0; k < n; k++) {
    v = addVelocities(v, w);
    einstein.push(v);
  }
  return { einstein, galileo: einstein.map((_, k) => (k + 1) * w) };
}

/**
 * Flashes sent both ways round a closed universe of circumference L by someone coasting at β:
 * when each comes back, by the traveller's own clock. Only for β = 0 do they return together.
 */
export function flashesRound(L: number, beta: number): { ahead: number; behind: number } {
  const g = gamma(beta);
  return { ahead: L / (1 - beta) / g, behind: L / (1 + beta) / g };
}
