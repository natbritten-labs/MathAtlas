/**
 * Propagators, the forces they carry and the amplitudes built from them.
 * Natural units ħ = c = 1 throughout; lattice units (spacing 1) on the lattice.
 *
 * Three parts:
 *  1. The static propagator: the Green's function of −∇² + m² on a periodic
 *     square lattice, the field of any set of static sources, and the energy
 *     with which two sources attract or repel.
 *  2. The propagator in energy: i/(E² − ω² + iε), its Fourier transform to
 *     time for the retarded, advanced and Feynman prescriptions, and the
 *     Breit–Wigner shape of an unstable particle.
 *  3. Two-to-two scattering of scalars by scalar exchange at tree level:
 *     kinematics, the three channels, cross-sections and the Born limit.
 */
import { complex, cabs2, cadd, cdiv, cexp, cmul, cscale, ZERO, type Complex } from './complex';
import { fft, fft2, integrate } from './numerics';
import { besselK0 } from './vacuum';

/* ------------------------------------------------------------------ */
/* 1. Static sources on a lattice                                      */
/* ------------------------------------------------------------------ */

export interface StaticSource {
  x: number;
  y: number;
  /** The charge g with which the source couples to the field. */
  charge: number;
}

/** The spin of the exchanged field decides the sign of the force between like charges. */
export type Exchange = 'scalar' | 'vector';

/** The source density J on an n × n periodic lattice (index = x + n·y). */
export function sourceDensity(n: number, sources: readonly StaticSource[]): Float64Array {
  const J = new Float64Array(n * n);
  for (const s of sources) {
    const x = ((Math.round(s.x) % n) + n) % n;
    const y = ((Math.round(s.y) % n) + n) % n;
    J[x + n * y] += s.charge;
  }
  return J;
}

/**
 * Solve (−∇² + m²) φ = J on an n × n periodic lattice (n a power of two) by
 * Fourier transform: φ(p) = J(p)/(p̂² + m²) with p̂² = Σ 4 sin²(p_μ/2). With
 * m² = 0 the uniform mode has no solution unless the charges cancel; it is
 * left out, which fixes the average of φ to zero.
 */
export function solveStatic(n: number, m2: number, J: Float64Array): Float64Array {
  const re = Float64Array.from(J);
  const im = new Float64Array(n * n);
  fft2(re, im, n, n);
  const s2 = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const h = Math.sin((Math.PI * k) / n);
    s2[k] = 4 * h * h;
  }
  for (let ky = 0; ky < n; ky++) {
    for (let kx = 0; kx < n; kx++) {
      const i = kx + n * ky;
      const denominator = s2[kx] + s2[ky] + m2;
      const weight = denominator > 1e-14 ? 1 / denominator : 0;
      re[i] *= weight;
      im[i] *= weight;
    }
  }
  fft2(re, im, n, n, true);
  return re;
}

/** The lattice operator applied to a field: (−∇² + m²) φ. */
export function applyStaticOperator(n: number, m2: number, phi: Float64Array): Float64Array {
  const out = new Float64Array(n * n);
  for (let y = 0; y < n; y++) {
    const up = ((y + 1) % n) * n;
    const down = ((y + n - 1) % n) * n;
    for (let x = 0; x < n; x++) {
      const i = x + n * y;
      const neighbours = phi[((x + 1) % n) + n * y] + phi[((x + n - 1) % n) + n * y] + phi[x + up] + phi[x + down];
      out[i] = (4 + m2) * phi[i] - neighbours;
    }
  }
  return out;
}

/** The static propagator G(x): the field of a unit source at the origin. */
export function staticGreen(n: number, m2: number): Float64Array {
  return solveStatic(n, m2, sourceDensity(n, [{ x: 0, y: 0, charge: 1 }]));
}

/**
 * The energy of a field in the presence of sources,
 * E[φ] = Σ_x [ ½ Σ_μ (Δ_μ φ)² + ½ m² φ² − J φ ].
 * The field that solves the static equation minimises it.
 */
export function fieldEnergy(n: number, m2: number, phi: Float64Array, J: Float64Array): number {
  let e = 0;
  for (let y = 0; y < n; y++) {
    const up = ((y + 1) % n) * n;
    for (let x = 0; x < n; x++) {
      const i = x + n * y;
      const f = phi[i];
      const dx = phi[((x + 1) % n) + n * y] - f;
      const dy = phi[x + up] - f;
      e += 0.5 * (dx * dx + dy * dy) + 0.5 * m2 * f * f - J[i] * f;
    }
  }
  return e;
}

const exchangeSign = (exchange: Exchange) => (exchange === 'scalar' ? 1 : -1);

/**
 * The interaction energy of a set of static sources, computed from fields:
 * the energy of the field of all of them together minus the energies of the
 * fields each would have alone. For scalar exchange this is the minimum of
 * `fieldEnergy`; for a vector field (the photon's Coulomb potential) the same
 * equation holds with the opposite overall sign of the energy.
 */
export function interactionEnergy(
  n: number,
  m2: number,
  sources: readonly StaticSource[],
  exchange: Exchange = 'scalar',
): number {
  const energyOf = (list: readonly StaticSource[]) => {
    const J = sourceDensity(n, list);
    return fieldEnergy(n, m2, solveStatic(n, m2, J), J);
  };
  let e = energyOf(sources);
  for (const s of sources) e -= energyOf([s]);
  return exchangeSign(exchange) * e;
}

/**
 * The same energy for two sources read straight off the propagator:
 * −g₁ g₂ G(x₁ − x₂) for scalar exchange, +g₁ g₂ G for vector exchange.
 */
export function pairEnergy(
  n: number,
  G: Float64Array,
  a: StaticSource,
  b: StaticSource,
  exchange: Exchange = 'scalar',
): number {
  const dx = (((Math.round(b.x) - Math.round(a.x)) % n) + n) % n;
  const dy = (((Math.round(b.y) - Math.round(a.y)) % n) + n) % n;
  return -exchangeSign(exchange) * a.charge * b.charge * G[dx + n * dy];
}

/** Shortest distance between two sites on the periodic lattice. */
export function periodicDistance(n: number, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const wrap = (d: number) => {
    const r = ((d % n) + n) % n;
    return Math.min(r, n - r);
  };
  return Math.hypot(wrap(Math.round(b.x) - Math.round(a.x)), wrap(Math.round(b.y) - Math.round(a.y)));
}

/** Interaction energy of two unit like charges in two continuous dimensions: ∓K₀(mr)/(2π). */
export function yukawa2D(m: number, r: number, exchange: Exchange = 'scalar'): number {
  return (-exchangeSign(exchange) * besselK0(m * r)) / (2 * Math.PI);
}

/**
 * The Yukawa potential between two unit like charges in three dimensions,
 * ∓e^(−mr)/(4πr); m = 0 gives the Coulomb potential ∓1/(4πr).
 */
export function yukawa3D(m: number, r: number, exchange: Exchange = 'scalar'): number {
  return (-exchangeSign(exchange) * Math.exp(-m * r)) / (4 * Math.PI * r);
}

/** The static propagator in momentum space, 1/(q² + m²). */
export function yukawaFourier(m: number, q: number): number {
  return 1 / (q * q + m * m);
}

/**
 * The three-dimensional Fourier transform of a spherically symmetric
 * function, ∫ d³r e^(−iq·r) f(r) = (4π/q) ∫₀^∞ r f(r) sin(qr) dr, by
 * Simpson's rule out to rMax.
 */
function radialFourier3D(f: (r: number) => number, q: number, rMax: number, n = 4000): number {
  const integrand = (r: number) => {
    if (r === 0) return 0;
    const kernel = q * r < 1e-6 ? r : Math.sin(q * r) / q;
    return r * f(r) * kernel;
  };
  // r f(r) is finite at the origin for a 1/r potential; the r → 0 limit of the integrand is 0.
  return 4 * Math.PI * integrate(integrand, 0, rMax, n);
}

/** The numerical Fourier transform of e^(−mr)/(4πr), to compare with 1/(q² + m²). Needs m > 0. */
export function yukawaFourierNumeric(m: number, q: number, n = 4000): number {
  const rMax = 40 / m;
  // Enough points to resolve both the decay and the oscillation sin(qr).
  const points = Math.max(n, Math.ceil((rMax * q * 16) / Math.PI));
  return radialFourier3D((r) => Math.exp(-m * r) / (4 * Math.PI * r), q, rMax, points);
}

/** ħc in MeV·fm (exact in the 2019 SI). */
export const HBAR_C_MEV_FM = 197.3269804;
/** ħ in MeV·s. */
const HBAR_MEV_S = 6.582119569e-22;

/** Range ħ/(mc) in femtometres of a force carried by a particle of rest energy mc² in MeV. */
export function forceRangeFm(massMeV: number): number {
  return massMeV > 0 ? HBAR_C_MEV_FM / massMeV : Infinity;
}

/** Mean lifetime ħ/Γ in seconds of a particle of width Γ in MeV. */
export function lifetimeSeconds(widthMeV: number): number {
  return widthMeV > 0 ? HBAR_MEV_S / widthMeV : Infinity;
}

/* ------------------------------------------------------------------ */
/* 2. The propagator in energy and in time                             */
/* ------------------------------------------------------------------ */

export type Prescription = 'retarded' | 'advanced' | 'feynman';

/** 1/(E² − ω² + iε): the propagator at fixed momentum, ω² = p² + m². */
export function propagatorDenominator(E: number, omega: number, eps: number): Complex {
  return cdiv(complex(1), complex(E * E - omega * omega, eps));
}

/**
 * √(a − ib) for a, b > 0, in the lower half-plane. The imaginary part comes
 * from 2·Re·Im = −b, which stays accurate when b is tiny.
 */
function sqrtBelow(a: number, b: number): Complex {
  const re = Math.sqrt((Math.hypot(a, b) + a) / 2);
  return complex(re, -b / (2 * re));
}

/** How far a pole sits from the real axis: ε/(2ω), to first order in ε. */
export function poleOffset(omega: number, eps: number): number {
  return eps / (2 * omega);
}

/**
 * The integrand i/(E² − ω²) with each rule for passing the poles.
 *  - Feynman:  i/(E² − ω² + iε), poles at ±√(ω² − iε): one below, one above.
 *  - retarded: i/((E + iη)² − ω²), both poles a distance η below the axis.
 *  - advanced: i/((E − iη)² − ω²), both above.
 * η = ε/(2ω), so all three poles sit the same distance from the axis.
 */
export function propagatorIntegrand(prescription: Prescription, E: number, omega: number, eps: number): Complex {
  if (prescription === 'feynman') return cdiv(complex(0, 1), complex(E * E - omega * omega, eps));
  const eta = (prescription === 'retarded' ? 1 : -1) * poleOffset(omega, eps);
  const z = complex(E, eta);
  const z2 = cmul(z, z);
  return cdiv(complex(0, 1), complex(z2.re - omega * omega, z2.im));
}

/** The poles of `propagatorIntegrand` in the complex energy plane: [positive-frequency, negative-frequency]. */
export function propagatorPoles(prescription: Prescription, omega: number, eps: number): [Complex, Complex] {
  if (prescription === 'feynman') {
    const root = sqrtBelow(omega * omega, eps);
    return [root, cscale(root, -1)];
  }
  const eta = (prescription === 'retarded' ? -1 : 1) * poleOffset(omega, eps);
  return [complex(omega, eta), complex(-omega, eta)];
}

/**
 * The exact propagator in time, D(t) = ∫ dE/(2π) e^(−iEt) × integrand, split
 * into the residue of the positive-frequency pole (∝ e^(−iωt)) and of the
 * negative-frequency pole (∝ e^(+iωt)). In the limit ε → 0:
 *  - Feynman:  e^(−iω|t|)/(2ω)
 *  - retarded: −i θ(t) sin(ωt)/ω
 *  - advanced: +i θ(−t) sin(ωt)/ω
 */
export function propagatorResidues(
  prescription: Prescription,
  t: number,
  omega: number,
  eps: number,
): { positive: Complex; negative: Complex } {
  const [plus, minus] = propagatorPoles(prescription, omega, eps);
  // Closing the contour below (t > 0) picks up poles with Im < 0 with weight −2πi; above (t < 0), +2πi.
  const residue = (pole: Complex, other: Complex): Complex => {
    const below = pole.im < 0;
    if (t === 0) {
      // Half of each side's limit, so the two halves of the axis join continuously.
      const value = cdiv(complex(1), cscale(cadd(pole, cscale(other, -1)), below ? 1 : -1));
      return cscale(value, 0.5);
    }
    if (below !== t > 0) return ZERO;
    // (∓2πi)(1/2π) · i · e^(−i pole t)/(pole − other) = ± e^(−i pole t)/(pole − other)
    const phase = cexp(cmul(complex(0, -t), pole));
    const value = cdiv(phase, cadd(pole, cscale(other, -1)));
    return below ? value : cscale(value, -1);
  };
  return { positive: residue(plus, minus), negative: residue(minus, plus) };
}

/** The exact propagator in time: the sum of the two residues. */
export function propagatorInTime(prescription: Prescription, t: number, omega: number, eps: number): Complex {
  const { positive, negative } = propagatorResidues(prescription, t, omega, eps);
  return cadd(positive, negative);
}

export interface TimeSeries {
  t: Float64Array;
  re: Float64Array;
  im: Float64Array;
  /** Number of energies in the transform and the largest energy kept. */
  points: number;
  eMax: number;
}

/**
 * The propagator in time by numerical Fourier transform of the integrand
 * along the real energy axis, for −tMax ≤ t ≤ tMax.
 *
 * The integrand falls only as 1/E², so cutting the integral off at ±eMax
 * would leave a visible error. Before transforming, the function i/(z² + μ²)
 * (same tail, known transform i e^(−μ|t|)/(2μ)) is subtracted, and its
 * transform is added back afterwards; the remainder falls as 1/E⁴. The grid
 * spacing is a quarter of the poles' distance from the axis, which makes the
 * periodic images of the discrete transform negligible.
 */
export function propagatorInTimeNumeric(
  prescription: Prescription,
  omega: number,
  eps: number,
  tMax: number,
  { eMax = 96, maxPoints = 65536 }: { eMax?: number; maxPoints?: number } = {},
): TimeSeries {
  const offset = poleOffset(omega, eps);
  const dE = offset / 4;
  let n = 2048;
  while (n < maxPoints && (n * dE) / 2 < eMax) n *= 2;
  const eta = prescription === 'feynman' ? 0 : (prescription === 'retarded' ? 1 : -1) * offset;
  const mu = Math.max(1, omega) + 2 * offset;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const E = (k - n / 2) * dE;
    const f = propagatorIntegrand(prescription, E, omega, eps);
    const z = complex(E, eta);
    const z2 = cmul(z, z);
    const reference = cdiv(complex(0, 1), complex(z2.re + mu * mu, z2.im));
    re[k] = f.re - reference.re;
    im[k] = f.im - reference.im;
  }
  fft(re, im);
  const dt = (2 * Math.PI) / (n * dE);
  const half = Math.min(n / 2 - 1, Math.floor(tMax / dt));
  const count = 2 * half + 1;
  const out: TimeSeries = {
    t: new Float64Array(count),
    re: new Float64Array(count),
    im: new Float64Array(count),
    points: n,
    eMax: (n * dE) / 2,
  };
  for (let j = -half; j <= half; j++) {
    const index = (j + n) % n;
    // E_k = (k − n/2) dE gives e^(−iE_k t_j) = (−1)^j e^(−2πi jk/n).
    const sign = (j & 1) === 0 ? 1 : -1;
    const scale = (sign * dE) / (2 * Math.PI);
    const t = j * dt;
    // The reference's transform: e^(−ηt) · i e^(−μ|t|)/(2μ).
    const back = Math.exp(-eta * t - mu * Math.abs(t)) / (2 * mu);
    out.t[j + half] = t;
    out.re[j + half] = scale * re[index];
    out.im[j + half] = scale * im[index] + back;
  }
  return out;
}

/**
 * The relativistic Breit–Wigner line shape |1/(E² − M² + iMΓ)|², scaled to 1
 * at its peak E = M.
 */
export function breitWigner(E: number, M: number, width: number): number {
  const d = E * E - M * M;
  const mg = M * width;
  return (mg * mg) / (d * d + mg * mg);
}

/** The pole of 1/(E² − M² + iMΓ) with positive real part: √(M² − iMΓ) ≈ M − iΓ/2. */
export function unstablePole(M: number, width: number): Complex {
  return sqrtBelow(M * M, M * width);
}

/**
 * The amplitude to find an unstable particle at rest still there after a time
 * t ≥ 0: e^(−i E_pole t). Its modulus squared falls as e^(−Γt) (to first order in Γ/M).
 */
export function survivalAmplitude(t: number, M: number, width: number): Complex {
  return cexp(cmul(complex(0, -t), unstablePole(M, width)));
}

/**
 * Full width at half maximum of a single-peaked curve on [lo, hi], measured
 * numerically: locate the peak on a grid, then bisect for the half-height
 * crossing on each side.
 */
export function fullWidthHalfMaximum(f: (x: number) => number, lo: number, hi: number, grid = 2000): number {
  let peakX = lo;
  let peak = -Infinity;
  for (let i = 0; i <= grid; i++) {
    const x = lo + ((hi - lo) * i) / grid;
    const v = f(x);
    if (v > peak) {
      peak = v;
      peakX = x;
    }
  }
  // Refine the peak by golden-section search between its grid neighbours.
  let a = Math.max(lo, peakX - (hi - lo) / grid);
  let b = Math.min(hi, peakX + (hi - lo) / grid);
  const ratio = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 80; i++) {
    const c = b - ratio * (b - a);
    const d = a + ratio * (b - a);
    if (f(c) > f(d)) b = d;
    else a = c;
  }
  peakX = (a + b) / 2;
  const half = f(peakX) / 2;
  const crossing = (inside: number, outside: number) => {
    if (f(outside) > half) return NaN;
    let p = inside;
    let q = outside;
    for (let i = 0; i < 80; i++) {
      const mid = (p + q) / 2;
      if (f(mid) > half) p = mid;
      else q = mid;
    }
    return (p + q) / 2;
  };
  return crossing(peakX, hi) - crossing(peakX, lo);
}

/* ------------------------------------------------------------------ */
/* 3. Two-to-two scattering by scalar exchange                         */
/* ------------------------------------------------------------------ */

/** A four-momentum (E, p_x, p_y, p_z). */
export type FourVector = [number, number, number, number];

export function minkowskiDot(a: FourVector, b: FourVector): number {
  return a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3];
}

/** Boost a four-vector with rapidity y along a unit direction. */
export function boost(p: FourVector, rapidity: number, direction: [number, number, number]): FourVector {
  const ch = Math.cosh(rapidity);
  const sh = Math.sinh(rapidity);
  const along = p[1] * direction[0] + p[2] * direction[1] + p[3] * direction[2];
  const alongNew = ch * along + sh * p[0];
  const shift = alongNew - along;
  return [ch * p[0] + sh * along, p[1] + shift * direction[0], p[2] + shift * direction[1], p[3] + shift * direction[2]];
}

/**
 * The four momenta of p₁ + p₂ → p₃ + p₄ for equal masses m in the
 * centre-of-mass frame: the beams along z, particle 3 leaving at angle θ in
 * the x–z plane. Needs √s ≥ 2m.
 */
export function centreOfMassMomenta(sqrtS: number, theta: number, m: number): [FourVector, FourVector, FourVector, FourVector] {
  const E = sqrtS / 2;
  const p = Math.sqrt(Math.max(0, E * E - m * m));
  const sx = p * Math.sin(theta);
  const cz = p * Math.cos(theta);
  return [
    [E, 0, 0, p],
    [E, 0, 0, -p],
    [E, sx, 0, cz],
    [E, -sx, 0, -cz],
  ];
}

export interface Mandelstam {
  s: number;
  t: number;
  u: number;
}

/** s = (p₁ + p₂)², t = (p₁ − p₃)², u = (p₁ − p₄)². */
export function mandelstamFromMomenta(p1: FourVector, p2: FourVector, p3: FourVector, p4: FourVector): Mandelstam {
  const square = (a: FourVector, b: FourVector, sign: number) => {
    const d: FourVector = [a[0] + sign * b[0], a[1] + sign * b[1], a[2] + sign * b[2], a[3] + sign * b[3]];
    return minkowskiDot(d, d);
  };
  return { s: square(p1, p2, 1), t: square(p1, p3, -1), u: square(p1, p4, -1) };
}

/** The same in closed form for equal masses: t = −2p²(1 − cos θ), u = −2p²(1 + cos θ), 4p² = s − 4m². */
export function mandelstam(sqrtS: number, theta: number, m: number): Mandelstam {
  const s = sqrtS * sqrtS;
  const p2 = Math.max(0, s / 4 - m * m);
  const c = Math.cos(theta);
  return { s, t: -2 * p2 * (1 - c), u: -2 * p2 * (1 + c) };
}

export interface Channels {
  s: boolean;
  t: boolean;
  u: boolean;
}

export const ALL_CHANNELS: Channels = { s: true, t: true, u: true };

export interface ExchangeTheory {
  /** Mass of the scattered particles. */
  m: number;
  /** Mass of the exchanged particle. */
  M: number;
  /** Cubic coupling: each vertex contributes −ig. */
  g: number;
  /** Width of the exchanged particle; it enters only where the particle can be on shell, the s channel. */
  width: number;
}

/** The value of each channel's propagator: 1/(s − M² + iMΓ), 1/(t − M²), 1/(u − M²). */
export function channelPropagators(k: Mandelstam, theory: ExchangeTheory): { s: Complex; t: Complex; u: Complex } {
  const M2 = theory.M * theory.M;
  return {
    s: cdiv(complex(1), complex(k.s - M2, theory.M * theory.width)),
    t: complex(1 / (k.t - M2)),
    u: complex(1 / (k.u - M2)),
  };
}

/**
 * The tree-level amplitude: i𝓜 = (−ig)² [ i/(s − M²) + i/(t − M²) + i/(u − M²) ], so
 * 𝓜 = −g² [ 1/(s − M² + iMΓ) + 1/(t − M²) + 1/(u − M²) ],
 * summed over the channels switched on.
 */
export function treeAmplitude(k: Mandelstam, theory: ExchangeTheory, channels: Channels = ALL_CHANNELS): Complex {
  const d = channelPropagators(k, theory);
  let sum = ZERO;
  if (channels.s) sum = cadd(sum, d.s);
  if (channels.t) sum = cadd(sum, d.t);
  if (channels.u) sum = cadd(sum, d.u);
  return cscale(sum, -theory.g * theory.g);
}

/** dσ/dΩ = |𝓜|²/(64π² s) in the centre-of-mass frame, for equal masses. */
export function differentialCrossSection(
  sqrtS: number,
  theta: number,
  theory: ExchangeTheory,
  channels: Channels = ALL_CHANNELS,
): number {
  const k = mandelstam(sqrtS, theta, theory.m);
  return cabs2(treeAmplitude(k, theory, channels)) / (64 * Math.PI * Math.PI * k.s);
}

/**
 * The total cross-section σ = ½ ∫ dΩ dσ/dΩ; the ½ is there because the two
 * outgoing particles are identical. The t and u poles sit just outside
 * cos θ = ±1 when M is small, so each half of the range is integrated in the
 * logarithm of the distance to its pole. With M = 0 and the t or u channel
 * on, the integral diverges and Infinity is returned.
 */
export function totalCrossSection(
  sqrtS: number,
  theory: ExchangeTheory,
  channels: Channels = ALL_CHANNELS,
  n = 240,
): number {
  const s = sqrtS * sqrtS;
  const p2 = s / 4 - theory.m * theory.m;
  if (!(p2 > 0)) return NaN;
  const a = (theory.M * theory.M) / (2 * p2);
  if (a === 0 && (channels.t || channels.u)) return Infinity;
  const rate = (c: number) => {
    const k: Mandelstam = { s, t: -2 * p2 * (1 - c), u: -2 * p2 * (1 + c) };
    return cabs2(treeAmplitude(k, theory, channels));
  };
  let integral: number;
  if (a === 0 || a > 4) {
    integral = integrate(rate, -1, 1, 2 * n);
  } else {
    // w = 1 − |c| + a runs from a to 1 + a; integrate in ln w.
    const lo = Math.log(a);
    const hi = Math.log(1 + a);
    integral =
      integrate((y) => Math.exp(y) * rate(1 + a - Math.exp(y)), lo, hi, n) +
      integrate((y) => Math.exp(y) * rate(Math.exp(y) - 1 - a), lo, hi, n);
  }
  return (0.5 * 2 * Math.PI * integral) / (64 * Math.PI * Math.PI * s);
}

/** Closed form of the total cross-section from the t channel alone: g⁴/(32π s M² (s − 4m² + M²)). */
export function tChannelTotalCrossSection(sqrtS: number, theory: ExchangeTheory): number {
  const s = sqrtS * sqrtS;
  const M2 = theory.M * theory.M;
  return theory.g ** 4 / (32 * Math.PI * s * M2 * (s - 4 * theory.m * theory.m + M2));
}

/** Rutherford's angular shape for massless exchange: dσ/dΩ = g⁴/(1024 π² s p⁴ sin⁴(θ/2)). */
export function rutherfordCrossSection(sqrtS: number, theta: number, theory: ExchangeTheory): number {
  const s = sqrtS * sqrtS;
  const p2 = s / 4 - theory.m * theory.m;
  const h = Math.sin(theta / 2);
  return theory.g ** 4 / (1024 * Math.PI * Math.PI * s * p2 * p2 * h ** 4);
}

/**
 * What the amplitude tends to when the exchanged particle is far heavier than
 * every momentum in the problem: each channel switched on gives +g²/M², a
 * constant, as a contact interaction would.
 */
export function contactAmplitude(theory: ExchangeTheory, channels: Channels = ALL_CHANNELS): number {
  const count = Number(channels.s) + Number(channels.t) + Number(channels.u);
  return (count * theory.g * theory.g) / (theory.M * theory.M);
}

/** Momentum transfer |q| = 2p sin(θ/2) in the centre-of-mass frame. */
export function momentumTransfer(sqrtS: number, theta: number, m: number): number {
  const p = Math.sqrt(Math.max(0, (sqrtS * sqrtS) / 4 - m * m));
  return 2 * p * Math.sin(theta / 2);
}

/**
 * The non-relativistic potential that t-channel exchange produces between two
 * particles of mass m: V(r) = −(g/2m)² e^(−Mr)/(4πr). The factor (1/2m)² per
 * particle converts the relativistic normalisation of states to the
 * non-relativistic one, so the static charge of Demo 1 is g/(2m).
 */
export function exchangePotential(r: number, theory: ExchangeTheory): number {
  const charge = theory.g / (2 * theory.m);
  return charge * charge * yukawa3D(theory.M, r, 'scalar');
}

/**
 * The first Born approximation to the scattering amplitude of two particles
 * of mass m (reduced mass m/2) in that potential,
 * f(θ) = −(μ/2π) ∫ d³r e^(−iq·r) V(r), with the Fourier transform done
 * numerically. dσ/dΩ = |f|². Needs M > 0.
 */
export function bornAmplitude(sqrtS: number, theta: number, theory: ExchangeTheory): number {
  const q = momentumTransfer(sqrtS, theta, theory.m);
  const charge = theory.g / (2 * theory.m);
  const transform = -charge * charge * yukawaFourierNumeric(theory.M, q, 2000);
  return (-(theory.m / 2) / (2 * Math.PI)) * transform;
}

/**
 * The relativistic amplitude in the same normalisation, f = 𝓜/(8π√s), so
 * that dσ/dΩ = |f|². At low speed the t-channel f equals the Born amplitude.
 */
export function scatteringLength(amplitude: Complex, sqrtS: number): Complex {
  return cscale(amplitude, 1 / (8 * Math.PI * sqrtS));
}
