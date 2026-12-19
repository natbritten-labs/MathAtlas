/**
 * Oscillators for the Waves and Optics module: simple harmonic motion and its phase circle,
 * the pendulum at any amplitude, a particle in any potential well, damped and driven
 * oscillators, and a toy model of self-excited flutter.
 *
 * Conventions: dimensionless or SI units as stated; ω is an angular frequency; γ is the damping
 * rate in a = −ω₀²x − γv, so a lightly damped amplitude decays as e^(−γt/2) and Q = ω₀/γ.
 */

/** A state (position, velocity) and its time derivative. */
export type State = [number, number];
export type Acceleration = (x: number, v: number, t: number) => number;

/** One classical fourth-order Runge–Kutta step of x'' = a(x, v, t). */
export function rk4(a: Acceleration, [x, v]: State, t: number, h: number): State {
  const k1x = v;
  const k1v = a(x, v, t);
  const k2x = v + (h / 2) * k1v;
  const k2v = a(x + (h / 2) * k1x, k2x, t + h / 2);
  const k3x = v + (h / 2) * k2v;
  const k3v = a(x + (h / 2) * k2x, k3x, t + h / 2);
  const k4x = v + h * k3v;
  const k4v = a(x + h * k3x, k4x, t + h);
  return [x + (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x), v + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v)];
}

// ---------------------------------------------------------------------------
// Simple harmonic motion
// ---------------------------------------------------------------------------

/** Exact solution of x'' = −ω²x from x0, v0: position and velocity at time t. */
export function harmonic(x0: number, v0: number, omega: number, t: number): State {
  const c = Math.cos(omega * t);
  const s = Math.sin(omega * t);
  return [x0 * c + (v0 / omega) * s, v0 * c - x0 * omega * s];
}

/**
 * Amplitude and phase of x = A cos(ωt + φ) through (x0, v0): the point (x, −v/ω) goes round a
 * circle of radius A at angular speed ω.
 */
export function amplitudePhase(x0: number, v0: number, omega: number): { amplitude: number; phase: number } {
  return { amplitude: Math.hypot(x0, v0 / omega), phase: Math.atan2(-v0 / omega, x0) };
}

// ---------------------------------------------------------------------------
// The pendulum and other wells
// ---------------------------------------------------------------------------

/** Arithmetic–geometric mean. */
export function agm(a: number, b: number): number {
  for (let i = 0; i < 60 && Math.abs(a - b) > 1e-15 * Math.abs(a); i++) {
    const m = 0.5 * (a + b);
    b = Math.sqrt(a * b);
    a = m;
  }
  return 0.5 * (a + b);
}

/**
 * Exact period of a pendulum released from rest at θ₀ (0 ≤ θ₀ < π), as a multiple of the
 * small-angle period 2π√(L/g): 1 / AGM(1, cos(θ₀/2)). Infinite at θ₀ = π.
 */
export function pendulumPeriodRatio(theta0: number): number {
  const c = Math.cos(Math.min(Math.abs(theta0), Math.PI) / 2);
  return c < 1e-12 ? Infinity : 1 / agm(1, c);
}

/** A potential well V(x) in dimensionless units (mass 1), with a minimum at x = 0. */
export interface Well {
  id: 'spring' | 'pendulum' | 'morse' | 'quartic';
  name: string;
  V: (x: number) => number;
  dV: (x: number) => number;
  /** V''(0): the stiffness of the best-fitting spring at the bottom. */
  curvature: number;
  /** Largest amplitude on the left and right for which the particle stays bound. */
  range: [number, number];
}

export const WELLS: readonly Well[] = [
  { id: 'spring', name: 'Spring: V = x²/2', V: (x) => (x * x) / 2, dV: (x) => x, curvature: 1, range: [-3, 3] },
  { id: 'pendulum', name: 'Pendulum: V = 1 − cos x', V: (x) => 1 - Math.cos(x), dV: (x) => Math.sin(x), curvature: 1, range: [-3.1, 3.1] },
  {
    id: 'morse',
    name: 'Molecule (Morse): V = (1 − e^{−x})²/2',
    V: (x) => 0.5 * (1 - Math.exp(-x)) ** 2,
    dV: (x) => (1 - Math.exp(-x)) * Math.exp(-x),
    curvature: 1,
    range: [-0.65, 3],
  },
  { id: 'quartic', name: 'Flat-bottomed: V = x⁴/4', V: (x) => x ** 4 / 4, dV: (x) => x ** 3, curvature: 0, range: [-2, 2] },
];

/**
 * Period of a particle of mass 1 released from rest at x0 in a well, measured by simulating it
 * with RK4 and timing two successive turning points (half a period apart). Returns Infinity if
 * it does not come back within `maxTime`.
 */
export function measuredPeriod(dV: (x: number) => number, x0: number, h = 1e-3, maxTime = 200): number {
  if (x0 === 0) return NaN;
  let s: State = [x0, 0];
  let t = 0;
  const a: Acceleration = (x) => -dV(x);
  let turns = 0;
  let firstTurn = 0;
  while (t < maxTime) {
    const next = rk4(a, s, t, h);
    if (s[1] !== 0 && Math.sign(next[1]) !== Math.sign(s[1]) && next[1] !== 0) {
      // Interpolate the moment the velocity is zero.
      const tc = t + (h * s[1]) / (s[1] - next[1]);
      turns++;
      if (turns === 1) firstTurn = tc;
      else return 2 * (tc - firstTurn);
    }
    s = next;
    t += h;
  }
  return Infinity;
}

// ---------------------------------------------------------------------------
// Damping
// ---------------------------------------------------------------------------

export type DampingRegime = 'none' | 'under' | 'critical' | 'over';

export function dampingRegime(omega0: number, gamma: number): DampingRegime {
  if (gamma === 0) return 'none';
  const disc = gamma / 2 - omega0;
  if (Math.abs(disc) < 1e-9 * omega0) return 'critical';
  return disc < 0 ? 'under' : 'over';
}

/** Exact solution of x'' = −ω₀²x − γx' from (x0, v0), in all three regimes. */
export function damped(x0: number, v0: number, omega0: number, gamma: number, t: number): State {
  const b = gamma / 2;
  const regime = dampingRegime(omega0, gamma);
  if (regime === 'none') return harmonic(x0, v0, omega0, t);
  const e = Math.exp(-b * t);
  if (regime === 'under') {
    const wd = Math.sqrt(omega0 * omega0 - b * b);
    const A = x0;
    const B = (v0 + b * x0) / wd;
    const c = Math.cos(wd * t);
    const s = Math.sin(wd * t);
    const x = e * (A * c + B * s);
    const v = e * (-b * (A * c + B * s) + (-A * wd * s + B * wd * c));
    return [x, v];
  }
  if (regime === 'critical') {
    const A = x0;
    const B = v0 + b * x0;
    return [e * (A + B * t), e * (B - b * (A + B * t))];
  }
  const r = Math.sqrt(b * b - omega0 * omega0);
  const r1 = -b + r;
  const r2 = -b - r;
  const C2 = (v0 - r1 * x0) / (r2 - r1);
  const C1 = x0 - C2;
  return [C1 * Math.exp(r1 * t) + C2 * Math.exp(r2 * t), C1 * r1 * Math.exp(r1 * t) + C2 * r2 * Math.exp(r2 * t)];
}

/** Quality factor ω₀/γ: about 2π × (energy stored) / (energy lost per cycle) when it is large. */
export function qualityFactor(omega0: number, gamma: number): number {
  return gamma > 0 ? omega0 / gamma : Infinity;
}

/**
 * Estimate γ from the peaks of a ringing signal: successive maxima shrink by e^(−γT/2), so the
 * slope of log(peak) against time is −γ/2. Least-squares fit over all peaks given.
 */
export function dampingFromPeaks(peaks: readonly { t: number; x: number }[]): number {
  const pts = peaks.filter((p) => p.x > 0);
  if (pts.length < 2) return NaN;
  const n = pts.length;
  const mt = pts.reduce((s, p) => s + p.t, 0) / n;
  const ml = pts.reduce((s, p) => s + Math.log(p.x), 0) / n;
  let num = 0;
  let den = 0;
  for (const p of pts) {
    num += (p.t - mt) * (Math.log(p.x) - ml);
    den += (p.t - mt) ** 2;
  }
  return den > 0 ? (-2 * num) / den : NaN;
}

// ---------------------------------------------------------------------------
// Driven oscillators and resonance
// ---------------------------------------------------------------------------

/** Steady-state amplitude of x'' + γx' + ω₀²x = f cos ωt. */
export function drivenAmplitude(omega0: number, gamma: number, omega: number, f = 1): number {
  return f / Math.sqrt((omega0 * omega0 - omega * omega) ** 2 + (gamma * omega) ** 2);
}

/** How far the response lags the drive, from 0 (slow drive) through π/2 (at ω₀) to π (fast drive). */
export function drivenPhaseLag(omega0: number, gamma: number, omega: number): number {
  return Math.atan2(gamma * omega, omega0 * omega0 - omega * omega);
}

/** Drive frequency of largest amplitude, √(ω₀² − γ²/2), or 0 when the damping is too strong for a peak. */
export function resonantFrequency(omega0: number, gamma: number): number {
  const r = omega0 * omega0 - (gamma * gamma) / 2;
  return r > 0 ? Math.sqrt(r) : 0;
}

/**
 * The two frequencies at which the power A(ω)² is half its peak, found by bisection on each side.
 * For light damping they are very nearly γ apart, so Q ≈ ω₀ / width. Null when the damping is so
 * heavy that the curve never falls to half below the peak.
 */
export function halfPowerPoints(omega0: number, gamma: number): [number, number] | null {
  const peak = resonantFrequency(omega0, gamma);
  if (peak === 0) return null;
  const P = (w: number) => drivenAmplitude(omega0, gamma, w) ** 2;
  const half = P(peak) / 2;
  const solve = (lo: number, hi: number, rising: boolean) => {
    for (let i = 0; i < 200; i++) {
      const mid = 0.5 * (lo + hi);
      if (P(mid) < half === rising) lo = mid;
      else hi = mid;
    }
    return 0.5 * (lo + hi);
  };
  if (P(0) > half) return null;
  const left = solve(0, peak, true);
  const right = solve(peak, peak * 10 + 10 * gamma, false);
  return [left, right];
}

/** Drive the oscillator at ω from rest and return the steady amplitude it settles to, by simulation. */
export function simulateDrivenAmplitude(omega0: number, gamma: number, omega: number, f = 1): number {
  const a: Acceleration = (x, v, t) => -omega0 * omega0 * x - gamma * v + f * Math.cos(omega * t);
  const period = (2 * Math.PI) / omega;
  const h = Math.min(period, (2 * Math.PI) / omega0) / 200;
  // Transients decay as e^(−γt/2): wait for e^(−12), then measure the largest |x| over a few cycles.
  const settle = 24 / gamma;
  let s: State = [0, 0];
  let t = 0;
  while (t < settle) {
    s = rk4(a, s, t, h);
    t += h;
  }
  let peak = 0;
  const end = t + 3 * period;
  while (t < end) {
    s = rk4(a, s, t, h);
    t += h;
    peak = Math.max(peak, Math.abs(s[0]));
  }
  return peak;
}

// ---------------------------------------------------------------------------
// Self-excited oscillation: a toy model of flutter
// ---------------------------------------------------------------------------

/**
 * A twisting deck: θ'' + (γ − αU + βθ²)θ' + ω₀²θ = 0. The wind (speed U) feeds energy in at a
 * rate proportional to the motion itself, so it does not need to match any frequency. Below the
 * critical speed γ/α the motion dies away; above it, it grows until the nonlinear term β limits
 * it. This is a caricature of torsional flutter, not a model of the Tacoma Narrows bridge.
 */
export interface FlutterParams {
  omega0: number;
  gamma: number;
  alpha: number;
  beta: number;
}

export function flutterAcceleration(p: FlutterParams, U: number): Acceleration {
  return (x, v) => -p.omega0 * p.omega0 * x - (p.gamma - p.alpha * U + p.beta * x * x) * v;
}

export function flutterCriticalSpeed(p: FlutterParams): number {
  return p.gamma / p.alpha;
}

/**
 * Predicted limit-cycle amplitude above the critical speed, by averaging (valid when the net
 * damping is small compared with ω₀): A = 2√((αU − γ)/β). Zero below it.
 */
export function flutterAmplitude(p: FlutterParams, U: number): number {
  const excess = p.alpha * U - p.gamma;
  return excess > 0 ? 2 * Math.sqrt(excess / p.beta) : 0;
}

/** A sinusoidal push F cos(ωt) on the same deck with no wind: plain forced resonance, for comparison. */
export function forcedDeckAcceleration(p: FlutterParams, F: number, omega: number): Acceleration {
  return (x, v, t) => -p.omega0 * p.omega0 * x - (p.gamma + p.beta * x * x) * v + F * Math.cos(omega * t);
}
