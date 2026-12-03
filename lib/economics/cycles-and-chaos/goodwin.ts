/**
 * Goodwin's (1967) growth cycle. Two shares chase each other: the
 * employment rate v (workers employed ÷ labour force) and the wage share u
 * (wages ÷ output). Profits (1 − u) are all invested, so with a fixed
 * capital–output ratio σ output grows at (1 − u)/σ; employment grows when
 * output outpaces productivity growth α plus labour-force growth β. Wages
 * follow a linear Phillips curve, rising at −γ + ρv, and the wage share
 * grows when wages outpace productivity:
 *
 *   v̇ = v·((1 − u)/σ − α − β)
 *   u̇ = u·(ρv − α − γ)
 *
 * These are the Lotka–Volterra equations, with employment as the prey and
 * the wage share as the predator. Every orbit is closed, because
 *
 *   H(u, v) = u/σ − (1/σ − α − β)·ln u + ρv − (α + γ)·ln v
 *
 * stays constant along it.
 */

export interface GoodwinParams {
  /** productivity growth per year */
  alpha: number;
  /** labour-force growth per year */
  beta: number;
  /** capital–output ratio */
  sigma: number;
  /** Phillips curve: wage growth is −γ + ρ·(employment rate) */
  gamma: number;
  rho: number;
}

/** Illustrative values, not estimates: 3% productivity growth, 2% labour-force growth, capital worth three years’ output. */
export const GOODWIN_DEFAULTS: GoodwinParams = { alpha: 0.03, beta: 0.02, sigma: 3, gamma: 0.6, rho: 0.7 };

/** A point in the phase plane: wage share u and employment rate v. */
export interface GoodwinState {
  u: number;
  v: number;
}

export function equilibrium(p: GoodwinParams): GoodwinState {
  return { u: 1 - p.sigma * (p.alpha + p.beta), v: (p.alpha + p.gamma) / p.rho };
}

export function derivative(s: GoodwinState, p: GoodwinParams): GoodwinState {
  return {
    u: s.u * (p.rho * s.v - p.alpha - p.gamma),
    v: s.v * ((1 - s.u) / p.sigma - p.alpha - p.beta),
  };
}

/** The conserved quantity; its minimum is at the equilibrium. */
export function conserved(s: GoodwinState, p: GoodwinParams): number {
  const a = 1 / p.sigma - p.alpha - p.beta;
  return s.u / p.sigma - a * Math.log(s.u) + p.rho * s.v - (p.alpha + p.gamma) * Math.log(s.v);
}

export type Integrator = 'rk4' | 'euler';

/**
 * One step of length dt. `damping` κ ≥ 0 adds a pull of the wage share
 * toward its equilibrium, u̇ gains −κ·(u − u*)·u, a small change that turns
 * the closed orbits into spirals.
 */
export function step(s: GoodwinState, p: GoodwinParams, dt: number, method: Integrator = 'rk4', damping = 0): GoodwinState {
  const uStar = 1 - p.sigma * (p.alpha + p.beta);
  const f = (x: GoodwinState): GoodwinState => {
    const d = derivative(x, p);
    if (damping) d.u -= damping * (x.u - uStar) * x.u;
    return d;
  };
  if (method === 'euler') {
    const d = f(s);
    return { u: s.u + dt * d.u, v: s.v + dt * d.v };
  }
  const k1 = f(s);
  const k2 = f({ u: s.u + (dt / 2) * k1.u, v: s.v + (dt / 2) * k1.v });
  const k3 = f({ u: s.u + (dt / 2) * k2.u, v: s.v + (dt / 2) * k2.v });
  const k4 = f({ u: s.u + dt * k3.u, v: s.v + dt * k3.v });
  return {
    u: s.u + (dt / 6) * (k1.u + 2 * k2.u + 2 * k3.u + k4.u),
    v: s.v + (dt / 6) * (k1.v + 2 * k2.v + 2 * k3.v + k4.v),
  };
}

export function trajectory(
  start: GoodwinState,
  p: GoodwinParams,
  years: number,
  dt = 0.05,
  method: Integrator = 'rk4',
  damping = 0
): GoodwinState[] {
  const out = [start];
  let s = start;
  const n = Math.round(years / dt);
  for (let i = 0; i < n; i++) {
    s = step(s, p, dt, method, damping);
    out.push(s);
  }
  return out;
}

/** Period of small cycles near the equilibrium, 2π/√(ac) for Lotka–Volterra with a = 1/σ − α − β and c = α + γ. */
export function smallCyclePeriod(p: GoodwinParams): number {
  const a = 1 / p.sigma - p.alpha - p.beta;
  const c = p.alpha + p.gamma;
  return (2 * Math.PI) / Math.sqrt(a * c);
}

/**
 * The period of the orbit through `start`, measured as the time between
 * successive upward crossings of the equilibrium employment rate.
 */
export function orbitPeriod(start: GoodwinState, p: GoodwinParams, dt = 0.01, maxYears = 400): number {
  const vStar = equilibrium(p).v;
  let s = start;
  let t = 0;
  let first = -1;
  let prevAbove = s.v > vStar;
  while (t < maxYears) {
    const next = step(s, p, dt);
    t += dt;
    const above = next.v > vStar;
    if (above && !prevAbove) {
      // linear interpolation of the crossing time
      const tc = t - dt + ((vStar - s.v) / (next.v - s.v)) * dt;
      if (first < 0) first = tc;
      else return tc - first;
    }
    prevAbove = above;
    s = next;
  }
  return NaN;
}
