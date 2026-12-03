/**
 * Particles depend on the observer: Bogoliubov transformations computed.
 *
 *  1. One mode of a free field is an oscillator, χ″ + ω(t)² χ = 0. Start in the
 *     vacuum of the early frequency, integrate, and decompose in the modes of
 *     the late frequency: χ_in = α χ_out + β χ_out*. The late-time observer
 *     counts |β|² quanta.
 *  2. The same for every mode k of a massive field in an expanding universe
 *     with a²(η) = A + B tanh(ρη), where the answer is known in closed form
 *     (Bernard and Duncan, 1977).
 *  3. An Unruh–DeWitt detector on a worldline: its excitation rate is the
 *     Fourier transform of the vacuum two-point function along the worldline.
 *  4. The vacuum across a horizon as a two-mode squeezed state, and its
 *     thermal reduced state.
 *  5. A moving mirror in 1+1 dimensions: the flux from the ray-tracing
 *     function p(u) by the Schwarzian derivative.
 *  6. Unruh and Hawking formulas in SI units.
 *
 * Natural units ħ = c = k_B = 1 except in section 6.
 */
import { complex, type Complex } from './complex';
import { integrate } from './numerics';

// ---------------------------------------------------------------------------
// 1. One mode with a changing frequency
// ---------------------------------------------------------------------------

/** A complex solution χ(t) of the mode equation and its derivative. */
export interface Mode {
  t: number;
  re: number;
  im: number;
  dre: number;
  dim: number;
}

export type FrequencySquared = (t: number) => number;

/** The positive-frequency mode e^(−iωt)/√(2ω): the vacuum of an oscillator of frequency ω. */
export function vacuumMode(omega: number, t = 0): Mode {
  const norm = 1 / Math.sqrt(2 * omega);
  const re = Math.cos(omega * t) * norm;
  const im = -Math.sin(omega * t) * norm;
  return { t, re, im, dre: omega * im, dim: -omega * re };
}

/**
 * Integrate χ″ = −ω²(t) χ from mode.t to tEnd in `steps` fourth-order
 * Runge–Kutta steps. The equation is real, so the real and imaginary parts
 * evolve separately. `onStep` is called after every step.
 */
export function evolveMode(
  mode: Mode,
  omegaSquared: FrequencySquared,
  tEnd: number,
  steps: number,
  onStep?: (mode: Mode) => void,
): Mode {
  const h = (tEnd - mode.t) / steps;
  let { re, im, dre, dim } = mode;
  let w0 = omegaSquared(mode.t);
  const current: Mode = { ...mode };
  for (let i = 0; i < steps; i++) {
    const t = mode.t + i * h;
    const wm = omegaSquared(t + h / 2);
    const w1 = omegaSquared(t + h);
    for (let part = 0; part < 2; part++) {
      const x = part === 0 ? re : im;
      const v = part === 0 ? dre : dim;
      const k1x = v;
      const k1v = -w0 * x;
      const k2x = v + (h / 2) * k1v;
      const k2v = -wm * (x + (h / 2) * k1x);
      const k3x = v + (h / 2) * k2v;
      const k3v = -wm * (x + (h / 2) * k2x);
      const k4x = v + h * k3v;
      const k4v = -w1 * (x + h * k3x);
      const xNew = x + (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
      const vNew = v + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
      if (part === 0) {
        re = xNew;
        dre = vNew;
      } else {
        im = xNew;
        dim = vNew;
      }
    }
    w0 = w1;
    if (onStep) {
      current.t = t + h;
      current.re = re;
      current.im = im;
      current.dre = dre;
      current.dim = dim;
      onStep(current);
    }
  }
  return { t: tEnd, re, im, dre, dim };
}

export interface Bogoliubov {
  alpha: Complex;
  beta: Complex;
  /** |α|² */
  alpha2: number;
  /** |β|²: the number of quanta of frequency ω in the state. */
  beta2: number;
}

/**
 * Decompose a mode in the positive- and negative-frequency solutions of a
 * constant frequency ω: χ = (α e^(−iωt) + β e^(+iωt))/√(2ω).
 */
export function bogoliubovCoefficients(mode: Mode, omega: number): Bogoliubov {
  const norm = 1 / Math.sqrt(2 * omega);
  const c = Math.cos(omega * mode.t);
  const s = Math.sin(omega * mode.t);
  // ωχ + iχ′ and ωχ − iχ′
  const pr = omega * mode.re - mode.dim;
  const pi = omega * mode.im + mode.dre;
  const mr = omega * mode.re + mode.dim;
  const mi = omega * mode.im - mode.dre;
  const alpha = complex((c * pr - s * pi) * norm, (c * pi + s * pr) * norm);
  const beta = complex((c * mr + s * mi) * norm, (c * mi - s * mr) * norm);
  return {
    alpha,
    beta,
    alpha2: alpha.re * alpha.re + alpha.im * alpha.im,
    beta2: beta.re * beta.re + beta.im * beta.im,
  };
}

/** ⟨x²⟩ of the Gaussian state whose mode function is χ: |χ|². */
export function modeWidth(mode: Mode): number {
  return mode.re * mode.re + mode.im * mode.im;
}

/**
 * The number of quanta of frequency ω in the state: the oscillator's energy
 * ½(|χ′|² + ω²|χ|²) in units of ω, less the zero-point ½. Equal to |β|².
 */
export function modeQuanta(mode: Mode, omega: number): number {
  const kinetic = mode.dre * mode.dre + mode.dim * mode.dim;
  return (kinetic + omega * omega * modeWidth(mode)) / (2 * omega) - 0.5;
}

/**
 * The wavefunction of the state is ψ(x) ∝ exp(−B x²/2) with B = −i conj(χ′)/conj(χ).
 * Re B = 1/(2|χ|²) sets the width; Im B is the chirp of a squeezed state.
 */
export function wavefunctionExponent(mode: Mode): Complex {
  const w = modeWidth(mode);
  return complex((mode.dre * mode.im - mode.dim * mode.re) / w, -(mode.dim * mode.im + mode.dre * mode.re) / w);
}

/** A normalised Gaussian probability density of the given variance. */
export function gaussianDensity(x: number, variance: number): number {
  return Math.exp((-x * x) / (2 * variance)) / Math.sqrt(2 * Math.PI * variance);
}

/** Quanta created by an instantaneous jump of the frequency from ω₁ to ω₂. */
export function suddenQuanta(omega1: number, omega2: number): number {
  return ((omega1 - omega2) * (omega1 - omega2)) / (4 * omega1 * omega2);
}

function logSinh(x: number): number {
  return x > 20 ? x - Math.LN2 : Math.log(Math.sinh(x));
}

/**
 * Exact |β|² for ω²(t) = ½(ω_in² + ω_out²) + ½(ω_out² − ω_in²) tanh(ρt):
 * sinh²(π ω₋/ρ) / [sinh(π ω_in/ρ) sinh(π ω_out/ρ)], ω₋ = (ω_out − ω_in)/2.
 */
export function tanhStepQuanta(omegaIn: number, omegaOut: number, rho: number): number {
  const minus = Math.abs(omegaOut - omegaIn) / 2;
  if (minus === 0) return 0;
  const a = Math.PI / rho;
  return Math.exp(2 * logSinh(a * minus) - logSinh(a * omegaIn) - logSinh(a * omegaOut));
}

export type ProfileKind = 'step' | 'bounce' | 'pump';

/**
 * A way of changing an oscillator's frequency over a time τ.
 *  - step:   ω² goes from ω₁² to ω₂² as tanh(2t/τ)
 *  - bounce: ω² goes from ω₁² to ω₂² and back as sech²(2t/τ)
 *  - pump:   ω² = ω₁²[1 + ε sin²(πt/τ) sin(2ω₁t)] for 0 < t < τ, shaken at
 *            twice its own frequency with depth ε = (ω₂² − ω₁²)/(ω₂² + ω₁²)
 */
export interface Profile {
  kind: ProfileKind;
  omega1: number;
  omega2: number;
  tau: number;
}

export function pumpDepth(profile: Profile): number {
  const a = profile.omega1 * profile.omega1;
  const b = profile.omega2 * profile.omega2;
  return (b - a) / (b + a);
}

export function profileFrequencySquared(profile: Profile): FrequencySquared {
  const { kind, omega1, omega2, tau } = profile;
  const a = omega1 * omega1;
  const b = omega2 * omega2;
  if (kind === 'step') return (t) => 0.5 * (a + b) + 0.5 * (b - a) * Math.tanh((2 * t) / tau);
  if (kind === 'bounce') {
    return (t) => {
      const c = Math.cosh((2 * t) / tau);
      return a + (b - a) / (c * c);
    };
  }
  const depth = pumpDepth(profile);
  return (t) => {
    if (t <= 0 || t >= tau) return a;
    const envelope = Math.sin((Math.PI * t) / tau);
    return a * (1 + depth * envelope * envelope * Math.sin(2 * omega1 * t));
  };
}

/** The interval outside which the frequency has stopped changing (to about 10⁻¹⁰). */
export function profileWindow(profile: Profile): [number, number] {
  return profile.kind === 'pump' ? [0, profile.tau] : [-6 * profile.tau, 6 * profile.tau];
}

/** The frequency once the change is over. */
export function profileFinalFrequency(profile: Profile): number {
  return profile.kind === 'step' ? profile.omega2 : profile.omega1;
}

function stepsFor(duration: number, omegaMax: number, timescale: number, accuracy: number): number {
  const h = Math.min(accuracy / omegaMax, timescale / 100);
  return Math.max(64, Math.ceil(duration / h));
}

function profileOmegaMax(profile: Profile): number {
  if (profile.kind === 'pump') return profile.omega1 * Math.sqrt(1 + Math.abs(pumpDepth(profile)));
  return Math.max(profile.omega1, profile.omega2);
}

/**
 * Start in the ground state of ω₁, run the profile, and count quanta of the
 * final frequency. `accuracy` is the largest ω·(time step) allowed.
 */
export function createdQuanta(profile: Profile, accuracy = 0.02): Bogoliubov {
  const [t0, t1] = profileWindow(profile);
  const w2 = profileFrequencySquared(profile);
  const start = vacuumMode(Math.sqrt(w2(t0)), t0);
  const steps = stepsFor(t1 - t0, profileOmegaMax(profile), profile.tau, accuracy);
  const end = evolveMode(start, w2, t1, steps);
  return bogoliubovCoefficients(end, Math.sqrt(w2(t1)));
}

export interface ModeTrace {
  t: number[];
  /** The instantaneous frequency ω(t). */
  omega: number[];
  /** ⟨x²⟩ = |χ|². */
  width: number[];
  /** Quanta of the instantaneous frequency. */
  quanta: number[];
}

/**
 * The whole history of the mode for drawing: from `before` ahead of the change
 * to `after` beyond it, recorded at about `samples` instants.
 */
export function traceMode(profile: Profile, samples: number, before: number, after: number, accuracy = 0.04): ModeTrace {
  const w2 = profileFrequencySquared(profile);
  const [a, b] = profile.kind === 'pump' ? [0, profile.tau] : [-2.5 * profile.tau, 2.5 * profile.tau];
  const t0 = a - before;
  const t1 = b + after;
  // Begin the integration where the frequency is still constant to 10⁻¹⁰.
  const [far] = profileWindow(profile);
  const origin = Math.min(far, t0);
  let mode = vacuumMode(Math.sqrt(w2(origin)), origin);
  const omegaMax = profileOmegaMax(profile);
  if (origin < t0) mode = evolveMode(mode, w2, t0, stepsFor(t0 - origin, omegaMax, profile.tau, accuracy));
  const perSample = Math.max(1, Math.ceil(stepsFor(t1 - t0, omegaMax, profile.tau, accuracy) / samples));
  const trace: ModeTrace = { t: [], omega: [], width: [], quanta: [] };
  const record = (m: Mode) => {
    const omega = Math.sqrt(w2(m.t));
    trace.t.push(m.t);
    trace.omega.push(omega);
    trace.width.push(modeWidth(m));
    trace.quanta.push(modeQuanta(m, omega));
  };
  record(mode);
  const dt = (t1 - t0) / samples;
  for (let i = 1; i <= samples; i++) {
    mode = evolveMode(mode, w2, t0 + i * dt, perSample);
    record(mode);
  }
  return trace;
}

// ---------------------------------------------------------------------------
// 2. An expanding universe in 1+1 dimensions (Bernard and Duncan, 1977)
// ---------------------------------------------------------------------------

/** a²(η) grows from aIn² to aOut² as tanh(ρη); a field of the given mass lives in it. */
export interface Expansion {
  aIn: number;
  aOut: number;
  rho: number;
  mass: number;
}

export function scaleFactorSquared(e: Expansion, eta: number): number {
  const a = e.aIn * e.aIn;
  const b = e.aOut * e.aOut;
  return 0.5 * (a + b) + 0.5 * (b - a) * Math.tanh(e.rho * eta);
}

/** Frequencies of mode k long before and long after the expansion. */
export function modeFrequencies(e: Expansion, k: number): { omegaIn: number; omegaOut: number } {
  const m2 = e.mass * e.mass;
  return { omegaIn: Math.sqrt(k * k + m2 * e.aIn * e.aIn), omegaOut: Math.sqrt(k * k + m2 * e.aOut * e.aOut) };
}

/** |β_k|² by integrating the mode equation ω_k(η)² = k² + m² a²(η) through the expansion. */
export function expansionQuanta(e: Expansion, k: number, accuracy = 0.02): number {
  // A massless k = 0 mode has zero frequency throughout: no oscillator, and nothing created.
  if (e.mass === 0 && k === 0) return 0;
  const m2 = e.mass * e.mass;
  const w2: FrequencySquared = (eta) => k * k + m2 * scaleFactorSquared(e, eta);
  const span = 12 / e.rho;
  const start = vacuumMode(Math.sqrt(w2(-span)), -span);
  const { omegaIn, omegaOut } = modeFrequencies(e, k);
  const steps = stepsFor(2 * span, Math.max(omegaIn, omegaOut), 1 / e.rho, accuracy);
  const end = evolveMode(start, w2, span, steps);
  return bogoliubovCoefficients(end, Math.sqrt(w2(span))).beta2;
}

/** The closed form for |β_k|². */
export function expansionQuantaExact(e: Expansion, k: number): number {
  if (e.mass === 0 && k === 0) return 0;
  const { omegaIn, omegaOut } = modeFrequencies(e, k);
  return tanhStepQuanta(omegaIn, omegaOut, e.rho);
}

/** Particles created per unit comoving length: ∫ dk/(2π) |β_k|² over all k, from the closed form. */
export function createdDensity(e: Expansion): number {
  if (e.mass === 0 || e.aIn === e.aOut) return 0;
  const kMax = 12 * e.rho + 4 * e.mass * Math.max(e.aIn, e.aOut);
  return integrate((k) => expansionQuantaExact(e, k), 0, kMax, 2000) / Math.PI;
}

// ---------------------------------------------------------------------------
// 3. An Unruh–DeWitt detector
// ---------------------------------------------------------------------------

/** A worldline in 1+1 of the 3+1 dimensions: proper time τ ↦ (t, x). */
export type Worldline = (tau: number) => [number, number];

export const restWorldline: Worldline = (tau) => [tau, 0];

export function inertialWorldline(velocity: number): Worldline {
  const gamma = 1 / Math.sqrt(1 - velocity * velocity);
  return (tau) => [gamma * tau, gamma * velocity * tau];
}

/** Uniform proper acceleration a: the hyperbola x² − t² = 1/a². */
export function acceleratedWorldline(a: number): Worldline {
  return (tau) => [Math.sinh(a * tau) / a, Math.cosh(a * tau) / a];
}

/** Δt² − Δx² between the points at proper times +s/2 and −s/2. */
export function intervalSquared(worldline: Worldline, s: number): number {
  const [t1, x1] = worldline(s / 2);
  const [t0, x0] = worldline(-s / 2);
  const dt = t1 - t0;
  const dx = x1 - x0;
  return dt * dt - dx * dx;
}

/**
 * The proper time at which a light signal sent from the event (t, x) reaches
 * the worldline, or null if it never does (searching proper times up to
 * ±tauMax). t(τ) − t − |x(τ) − x| increases with τ on any timelike worldline.
 */
export function signalArrival(worldline: Worldline, event: [number, number], tauMax: number): number | null {
  const lag = (tau: number) => {
    const [t, x] = worldline(tau);
    return t - event[0] - Math.abs(x - event[1]);
  };
  let lo = -tauMax;
  let hi = tauMax;
  if (lag(hi) < 0) return null;
  if (lag(lo) > 0) return lo;
  for (let i = 0; i < 80; i++) {
    const mid = 0.5 * (lo + hi);
    if (lag(mid) < 0) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/**
 * Excitation rate, per unit proper time and per unit coupling squared, of a
 * two-level detector with gap Ω > 0 on a stationary worldline through the
 * vacuum of a massless field in 3+1 dimensions:
 *
 *   R(Ω) = ∫ ds e^(−iΩs) W(s),   W(s) = −1/(4π² [Δt² − Δx²]) with s → s − iε.
 *
 * The singularity at s = 0 is the same on every worldline, 1/s². Its
 * contribution is done exactly (it vanishes for Ω > 0 and is −Ω/2π, spontaneous
 * emission, for Ω < 0), leaving the smooth integral
 *
 *   R(Ω) = −(1/2π²) ∫₀^∞ cos(Ωs) [1/σ²(s) − 1/s²] ds
 *
 * which is done here by the midpoint rule out to a whole number of periods S,
 * with the first term of the asymptotic tail, −D′(S)/Ω², added.
 * `scale` is the worldline's characteristic proper time (1/a).
 */
export function detectorRate(worldline: Worldline, gap: number, scale = 1, span = 100): number {
  const omega = Math.abs(gap);
  const difference = (s: number) => 1 / intervalSquared(worldline, s) - 1 / (s * s);
  const period = (2 * Math.PI) / omega;
  const S = period * Math.max(1, Math.ceil((span * scale) / period));
  const n = Math.ceil(S / Math.min(0.02 * scale, 0.05 / omega));
  const h = S / n;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * h;
    sum += Math.cos(omega * s) * difference(s);
  }
  const delta = 1e-3 * S;
  const slope = (difference(S + delta) - difference(S - delta)) / (2 * delta);
  const smooth = -(sum * h - slope / (omega * omega)) / (2 * Math.PI * Math.PI);
  return gap < 0 ? smooth + omega / (2 * Math.PI) : smooth;
}

/** The Planck form of the rate for uniform acceleration a: (Ω/2π)/(e^(2πΩ/a) − 1). */
export function planckRate(gap: number, a: number): number {
  return gap / (2 * Math.PI) / Math.expm1((2 * Math.PI * gap) / a);
}

/** Unruh temperature in natural units. */
export function unruhTemperature(a: number): number {
  return a / (2 * Math.PI);
}

// ---------------------------------------------------------------------------
// 4. The vacuum across a horizon
// ---------------------------------------------------------------------------

/**
 * Amplitudes c[m][n] of the vacuum in the basis |m⟩ (hidden side) ⊗ |n⟩
 * (visible side) for one pair of modes of frequency Ω: a two-mode squeezed
 * state √(1 − q) Σ q^(n/2) |n⟩|n⟩ with q = e^(−2πΩ/a). Truncated at `levels`.
 */
export function horizonState(gapOverA: number, levels: number): number[][] {
  const q = Math.exp(-2 * Math.PI * gapOverA);
  const norm = Math.sqrt(1 - q);
  return Array.from({ length: levels }, (_, m) =>
    Array.from({ length: levels }, (_, n) => (m === n ? norm * Math.exp(-Math.PI * gapOverA * n) : 0)),
  );
}

/** Trace out the first factor of a two-mode state with real amplitudes: ρ[n][n′] = Σ_m c[m][n] c[m][n′]. */
export function traceOutHidden(c: number[][]): number[][] {
  const levels = c.length ? c[0].length : 0;
  const rho = Array.from({ length: levels }, () => new Array<number>(levels).fill(0));
  for (const row of c) {
    for (let n = 0; n < levels; n++) {
      if (row[n] === 0) continue;
      for (let k = 0; k < levels; k++) rho[n][k] += row[n] * row[k];
    }
  }
  return rho;
}

/** Entropy −Σ p ln p (in nats) of a list of probabilities. */
export function entropy(probabilities: number[]): number {
  let s = 0;
  for (const p of probabilities) if (p > 0) s -= p * Math.log(p);
  return s;
}

/** Entropy of a thermal oscillator with Boltzmann factor q = e^(−Ω/T), in closed form. */
export function thermalEntropy(q: number): number {
  return -Math.log(1 - q) - (q * Math.log(q)) / (1 - q);
}

/** Mean number of quanta in a thermal oscillator at temperature T: 1/(e^(Ω/T) − 1). */
export function boseEinstein(gap: number, temperature: number): number {
  return 1 / Math.expm1(gap / temperature);
}

// ---------------------------------------------------------------------------
// 5. A moving mirror in 1+1 dimensions
// ---------------------------------------------------------------------------

/**
 * Trace the outgoing ray u = t − z back to the mirror z(t): the time τ at
 * which τ − z(τ) = u. The left side increases with τ because the mirror is
 * slower than light. Returns NaN if no reflection is found.
 */
export function rayTrace(z: (t: number) => number, u: number): number {
  const g = (tau: number) => tau - z(tau) - u;
  const centre = u + z(0);
  let width = 1;
  let lo = centre - width;
  let hi = centre + width;
  for (let i = 0; i < 60 && (g(lo) > 0 || g(hi) < 0); i++) {
    width *= 2;
    lo = centre - width;
    hi = centre + width;
  }
  if (g(lo) > 0 || g(hi) < 0) return NaN;
  for (let i = 0; i < 200; i++) {
    const mid = 0.5 * (lo + hi);
    if (mid === lo || mid === hi) break;
    if (g(mid) < 0) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

/**
 * The ray-tracing function of a mirror: the incoming ray v = t + z that
 * leaves, after reflection, as the outgoing ray u. p(u) = 2τ(u) − u.
 */
export function rayTracingFunction(z: (t: number) => number): (u: number) => number {
  return (u) => 2 * rayTrace(z, u) - u;
}

/**
 * Energy flux radiated to the right of the mirror, from the Schwarzian
 * derivative of p: F(u) = (1/24π) [ (3/2)(p″/p′)² − p‴/p′ ]. Derivatives by
 * seven-point central differences of step h.
 */
export function schwarzianFlux(p: (u: number) => number, u: number, h: number): number {
  const f = [-3, -2, -1, 0, 1, 2, 3].map((i) => p(u + i * h));
  const d1 = (-f[0] + 9 * f[1] - 45 * f[2] + 45 * f[4] - 9 * f[5] + f[6]) / (60 * h);
  const d2 = (2 * f[0] - 27 * f[1] + 270 * f[2] - 490 * f[3] + 270 * f[4] - 27 * f[5] + 2 * f[6]) / (180 * h * h);
  const d3 = (f[0] - 8 * f[1] + 13 * f[2] - 13 * f[4] + 8 * f[5] - f[6]) / (8 * h * h * h);
  const ratio = d2 / d1;
  return (1.5 * ratio * ratio - d3 / d1) / (24 * Math.PI);
}

/**
 * The same flux from the mirror's velocity, acceleration and jerk at the
 * moment of reflection (Fulling and Davies):
 * F = −[z⃛(1 − ż²) + 3 ż z̈²] / [12π (1 − ż)⁴ (1 + ż)²].
 */
export function trajectoryFlux(velocity: number, acceleration: number, jerk: number): number {
  const numerator = jerk * (1 - velocity * velocity) + 3 * velocity * acceleration * acceleration;
  return -numerator / (12 * Math.PI * (1 - velocity) ** 4 * (1 + velocity) ** 2);
}

/** Energy flux of thermal radiation in one direction in 1+1 dimensions: πT²/12. */
export function thermalFlux(temperature: number): number {
  return (Math.PI * temperature * temperature) / 12;
}

export type MirrorKind = 'rest' | 'drift' | 'hyperbola' | 'carlitz-willey' | 'davies-fulling';

export interface Mirror {
  kind: MirrorKind;
  /** The ray-tracing function. */
  p: (u: number) => number;
  /** The smallest u at which the mirror exists (−∞ if always). */
  uMin: number;
  /** The last incoming ray v that ever reflects, or null if all do. */
  horizon: number | null;
  /** Temperature of the late-time radiation, or null if there is none. */
  temperature: number | null;
  /** Step for the finite differences in the flux at u. */
  step: (u: number) => number;
}

/**
 * The trajectory of the Davies–Fulling type used here: at rest in the far
 * past, then z(t) = −ln(1 + e^(2κt))/(2κ), which approaches the null line
 * t + z = 0 as −e^(−2κt)/(2κ).
 */
export function daviesFullingTrajectory(kappa: number) {
  const sigmoid = (t: number) => 1 / (1 + Math.exp(-2 * kappa * t));
  return {
    z: (t: number) => -(Math.max(0, 2 * kappa * t) + Math.log1p(Math.exp(-Math.abs(2 * kappa * t)))) / (2 * kappa),
    velocity: (t: number) => -sigmoid(t),
    acceleration: (t: number) => -2 * kappa * sigmoid(t) * (1 - sigmoid(t)),
    jerk: (t: number) => -4 * kappa * kappa * sigmoid(t) * (1 - sigmoid(t)) * (1 - 2 * sigmoid(t)),
  };
}

/**
 * The five mirrors of the demo. `parameter` is the velocity for 'drift', the
 * proper acceleration for 'hyperbola' and κ for the last two.
 *  - rest:            z = 0, p(u) = u
 *  - drift:           z = vt, p(u) = u (1 + v)/(1 − v)
 *  - hyperbola:       z = (1 − √(1 + α²t²))/α, p(u) = u/(1 + αu)
 *  - carlitz-willey:  p(u) = −e^(−κu)/κ exactly (Carlitz and Willey, 1987)
 *  - davies-fulling:  traced numerically from daviesFullingTrajectory
 */
export function makeMirror(kind: MirrorKind, parameter: number): Mirror {
  switch (kind) {
    case 'rest':
      return { kind, p: (u) => u, uMin: -Infinity, horizon: null, temperature: null, step: () => 0.01 };
    case 'drift': {
      const doppler = (1 + parameter) / (1 - parameter);
      return { kind, p: (u) => doppler * u, uMin: -Infinity, horizon: null, temperature: null, step: () => 0.01 };
    }
    case 'hyperbola':
      return {
        kind,
        p: (u) => u / (1 + parameter * u),
        uMin: -1 / parameter,
        horizon: 1 / parameter,
        temperature: null,
        // p has a pole at u = −1/α; keep the stencil small compared with the distance to it.
        step: (u) => (0.003 * (1 + parameter * u)) / parameter,
      };
    case 'carlitz-willey':
      return {
        kind,
        p: (u) => -Math.exp(-parameter * u) / parameter,
        uMin: -Infinity,
        horizon: 0,
        temperature: parameter / (2 * Math.PI),
        step: () => 0.005 / parameter,
      };
    case 'davies-fulling':
      return {
        kind,
        p: rayTracingFunction(daviesFullingTrajectory(parameter).z),
        uMin: -Infinity,
        horizon: 0,
        temperature: parameter / (2 * Math.PI),
        step: () => 0.02 / parameter,
      };
  }
}

/** The flux a mirror radiates along the outgoing ray u. */
export function mirrorFlux(mirror: Mirror, u: number): number {
  return schwarzianFlux(mirror.p, u, mirror.step(u));
}

/** The event (t, z) at which the outgoing ray u left the mirror. */
export function mirrorPoint(mirror: Mirror, u: number): [number, number] {
  const p = mirror.p(u);
  return [(u + p) / 2, (p - u) / 2];
}

/**
 * The outgoing ray on which the incoming ray v leaves: solve p(u) = v for u in
 * [uLow, uHigh] by bisection (p increases). Null if v does not reflect there.
 */
export function reflectedRay(mirror: Mirror, v: number, uLow: number, uHigh: number): number | null {
  let lo = Math.max(uLow, mirror.uMin + 1e-9);
  let hi = uHigh;
  if (!(mirror.p(lo) <= v) || !(mirror.p(hi) >= v)) return null;
  for (let i = 0; i < 80; i++) {
    const mid = 0.5 * (lo + hi);
    if (mirror.p(mid) < v) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

// ---------------------------------------------------------------------------
// 6. SI units
// ---------------------------------------------------------------------------

export const SI = {
  hbar: 1.054571817e-34,
  c: 299792458,
  G: 6.6743e-11,
  kB: 1.380649e-23,
  /** Wien displacement constant, m K. */
  wien: 2.897771955e-3,
  elementaryCharge: 1.602176634e-19,
  electronMass: 9.1093837e-31,
  /** Proton rest energy in GeV. */
  protonRestEnergyGeV: 0.93827209,
  vacuumPermittivity: 8.8541878e-12,
  solarMass: 1.98847e30,
  moonMass: 7.342e22,
  /** Julian year in seconds. */
  year: 3.15576e7,
  earthGravity: 9.80665,
  cmbTemperature: 2.725,
  ageOfUniverseYears: 1.38e10,
};

/** Unruh temperature in kelvin for a proper acceleration in m/s²: ħa/(2πc k_B). */
export function unruhTemperatureSI(acceleration: number): number {
  return (SI.hbar * acceleration) / (2 * Math.PI * SI.c * SI.kB);
}

/** Proper acceleration of a particle with Lorentz factor γ on a circle of radius r: γ²v²/r. */
export function circularProperAcceleration(gamma: number, radius: number): number {
  const v2 = SI.c * SI.c * (1 - 1 / (gamma * gamma));
  return (gamma * gamma * v2) / radius;
}

/**
 * Acceleration eE/m of an electron momentarily at rest in the peak field of a
 * linearly polarised laser of the given intensity (W/m²): E = √(2I/ε₀c).
 */
export function laserFieldAcceleration(intensity: number): number {
  const field = Math.sqrt((2 * intensity) / (SI.vacuumPermittivity * SI.c));
  return (SI.elementaryCharge * field) / SI.electronMass;
}

export interface BlackHole {
  /** Schwarzschild radius 2GM/c², metres. */
  radius: number;
  /** Hawking temperature ħc³/(8πGMk_B), kelvin. */
  temperature: number;
  /** Wien peak wavelength of a black body at that temperature, metres. */
  peakWavelength: number;
  /** Power ħc⁶/(15360πG²M²), watts: a black body of the horizon's area emitting photons only. */
  power: number;
  /** Evaporation time 5120πG²M³/(ħc⁴), in seconds and in years, under the same idealisation. */
  lifetimeSeconds: number;
  lifetimeYears: number;
  /** Bekenstein–Hawking entropy c³A/(4Għ) in units of k_B. */
  entropy: number;
}

/** A Schwarzschild black hole of mass M kilograms. */
export function blackHole(mass: number): BlackHole {
  const { hbar, c, G, kB } = SI;
  const radius = (2 * G * mass) / (c * c);
  const temperature = (hbar * c ** 3) / (8 * Math.PI * G * mass * kB);
  const lifetimeSeconds = (5120 * Math.PI * G * G * mass ** 3) / (hbar * c ** 4);
  const area = 4 * Math.PI * radius * radius;
  return {
    radius,
    temperature,
    peakWavelength: SI.wien / temperature,
    power: (hbar * c ** 6) / (15360 * Math.PI * G * G * mass * mass),
    lifetimeSeconds,
    lifetimeYears: lifetimeSeconds / SI.year,
    entropy: (c ** 3 * area) / (4 * G * hbar),
  };
}

/** The mass (kg) of the black hole whose Hawking temperature is T kelvin. */
export function massAtTemperature(temperature: number): number {
  return (SI.hbar * SI.c ** 3) / (8 * Math.PI * SI.G * temperature * SI.kB);
}

/** The mass (kg) of the black hole that evaporates in the given number of years (photons only). */
export function massWithLifetime(years: number): number {
  return Math.cbrt((years * SI.year * SI.hbar * SI.c ** 4) / (5120 * Math.PI * SI.G * SI.G));
}
