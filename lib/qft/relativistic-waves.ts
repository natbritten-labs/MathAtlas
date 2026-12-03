/**
 * One relativistic particle in one space dimension, in natural units
 * (ħ = c = 1), and the three ways the single-particle picture fails:
 *
 *  - wave packets evolved exactly under E = √(p² + m²) (and under p²/2m for
 *    comparison), which leak outside the light cone;
 *  - the two-point amplitude and the commutator of a free scalar field in 1+1
 *    dimensions, as mode sums and in closed form (Bessel J₀ and K₀);
 *  - the 1+1-dimensional Dirac equation H = σ_x p + σ_z m + V(x): exact free
 *    evolution, a split-step solver with a potential, projection onto states of
 *    positive and negative energy, and transmission at a potential step.
 *
 * Everything lives on a periodic grid of N = 2^k points and uses the core FFT.
 */
import { fft, integrate } from './numerics';

// ───────────────────────────── grid ─────────────────────────────

export interface Grid {
  n: number;
  length: number;
  dx: number;
  /** Positions x_j = (j − N/2)·dx, from −L/2 up to L/2 − dx. */
  x: Float64Array;
  /** Momenta in FFT order: 2πk/L for k = 0 … N/2 − 1, −N/2 … −1. */
  p: Float64Array;
}

export function makeGrid(n: number, length: number): Grid {
  if (n & (n - 1)) throw new Error('makeGrid: n must be a power of two');
  const dx = length / n;
  const x = new Float64Array(n);
  const p = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    x[j] = (j - n / 2) * dx;
    p[j] = ((2 * Math.PI) / length) * (j < n / 2 ? j : j - n);
  }
  return { n, length, dx, x, p };
}

/** A complex function on the grid. */
export interface Wave {
  re: Float64Array;
  im: Float64Array;
}

function emptyWave(n: number): Wave {
  return { re: new Float64Array(n), im: new Float64Array(n) };
}

/** ∫ |ψ|² dx. */
export function waveNorm(grid: Grid, psi: Wave): number {
  let s = 0;
  for (let j = 0; j < grid.n; j++) s += psi.re[j] * psi.re[j] + psi.im[j] * psi.im[j];
  return s * grid.dx;
}

function normaliseWave(grid: Grid, psi: Wave): Wave {
  const k = 1 / Math.sqrt(waveNorm(grid, psi));
  for (let j = 0; j < grid.n; j++) {
    psi.re[j] *= k;
    psi.im[j] *= k;
  }
  return psi;
}

// ───────────────────── scalar wave packets ─────────────────────

/**
 * A packet that is exactly zero outside |x| ≤ halfWidth: ψ ∝ cos²(πx/2w).
 * With compact support, "outside the light cone of the packet" has a sharp
 * meaning: |x| > w + t.
 */
export function bumpPacket(grid: Grid, halfWidth: number): Wave {
  const psi = emptyWave(grid.n);
  for (let j = 0; j < grid.n; j++) {
    const x = grid.x[j];
    if (Math.abs(x) < halfWidth) {
      const c = Math.cos((Math.PI * x) / (2 * halfWidth));
      psi.re[j] = c * c;
    }
  }
  return normaliseWave(grid, psi);
}

export type Dispersion = 'relativistic' | 'non-relativistic';

/** E(p): √(p² + m²), or the Newtonian p²/2m (rest energy dropped). */
export function energy(p: number, m: number, dispersion: Dispersion = 'relativistic'): number {
  return dispersion === 'relativistic' ? Math.sqrt(p * p + m * m) : (p * p) / (2 * m);
}

/**
 * Exact evolution for a time t: every momentum component is multiplied by
 * e^(−iE(p)t). Returns a new wave.
 */
export function evolveScalar(grid: Grid, psi: Wave, t: number, m: number, dispersion: Dispersion): Wave {
  const re = Float64Array.from(psi.re);
  const im = Float64Array.from(psi.im);
  fft(re, im);
  for (let k = 0; k < grid.n; k++) {
    const phase = -energy(grid.p[k], m, dispersion) * t;
    const c = Math.cos(phase);
    const s = Math.sin(phase);
    const r = re[k];
    re[k] = r * c - im[k] * s;
    im[k] = r * s + im[k] * c;
  }
  fft(re, im, true);
  return { re, im };
}

/** The probability of finding the particle at |x| > radius. */
export function weightOutside(grid: Grid, psi: Wave, radius: number): number {
  let s = 0;
  for (let j = 0; j < grid.n; j++) {
    if (Math.abs(grid.x[j]) > radius) s += psi.re[j] * psi.re[j] + psi.im[j] * psi.im[j];
  }
  return s * grid.dx;
}

// ───────────────────────── Bessel functions ─────────────────────────

/**
 * J₀(x) from Bessel's integral (1/π)∫₀^π cos(x sin θ) dθ. The integrand is
 * smooth and periodic, so the midpoint rule converges faster than any power.
 */
export function besselJ0(x: number): number {
  const n = 40 + Math.ceil(Math.abs(x));
  let s = 0;
  for (let k = 0; k < n; k++) s += Math.cos(x * Math.sin((Math.PI * (k + 0.5)) / n));
  return s / n;
}

/** K₀(x) for x > 0, from ∫₀^∞ e^(−x cosh u) du by the trapezoid rule. */
export function besselK0(x: number): number {
  if (!(x > 0)) return Infinity;
  const h = 0.05;
  let s = 0.5 * Math.exp(-x);
  for (let u = h; ; u += h) {
    const e = x * Math.cosh(u);
    if (e > 745) break;
    s += Math.exp(-e);
  }
  return s * h;
}

// ───────────────── free scalar field in 1+1 dimensions ─────────────────

/**
 * One ordering of the two-point function of a free field of mass m, as a sum
 * over the modes of the ring:
 *
 *   order +1:  ⟨0| φ(x, t) φ†(0, 0) |0⟩ = (1/L) Σ_p e^(+i(px − Et)) / 2E
 *   order −1:  ⟨0| φ†(0, 0) φ(x, t) |0⟩ = (1/L) Σ_p e^(−i(px − Et)) / 2E
 *
 * The first is a particle created at the origin and found at (x, t); the
 * second, for a charged field, is an antiparticle travelling the other way.
 * The field is averaged over a Gaussian of width `smear` (each mode is
 * weighted by e^(−p²·smear²/2)), which tames the logarithmic singularity at
 * the origin. Returns the values at every grid position.
 */
export function fieldAmplitude(grid: Grid, t: number, m: number, smear: number, order: 1 | -1): Wave {
  const out = emptyWave(grid.n);
  const { n, p, length } = grid;
  for (let k = 0; k < n; k++) {
    const e = Math.sqrt(p[k] * p[k] + m * m);
    const w = Math.exp(-0.5 * p[k] * p[k] * smear * smear) / (2 * e * length);
    // x_j = (j − N/2)dx contributes a factor e^(±ip·x_0) = (−1)^k.
    const sign = k % 2 === 0 ? 1 : -1;
    out.re[k] = sign * w * Math.cos(e * t);
    out.im[k] = -order * sign * w * Math.sin(e * t);
  }
  // Σ_k c_k e^(+2πi jk/N) is N times the inverse transform; e^(−…) is the forward one.
  if (order === 1) {
    fft(out.re, out.im, true);
    for (let j = 0; j < n; j++) {
      out.re[j] *= n;
      out.im[j] *= n;
    }
  } else {
    fft(out.re, out.im);
  }
  return out;
}

/** The commutator [φ(x, t), φ†(0, 0)]: the particle term minus the antiparticle term. */
export function fieldCommutator(grid: Grid, t: number, m: number, smear: number): Wave {
  const a = fieldAmplitude(grid, t, m, smear, 1);
  const b = fieldAmplitude(grid, t, m, smear, -1);
  for (let j = 0; j < grid.n; j++) {
    a.re[j] -= b.re[j];
    a.im[j] -= b.im[j];
  }
  return a;
}

/**
 * The commutator in closed form (unsmeared, infinite line). It is purely
 * imaginary; this returns its imaginary part: −½ sign(t) J₀(m√(t² − x²))
 * inside the light cone and exactly zero outside.
 */
export function commutatorExactIm(x: number, t: number, m: number): number {
  const s2 = t * t - x * x;
  if (s2 <= 0) return 0;
  return -0.5 * Math.sign(t) * besselJ0(m * Math.sqrt(s2));
}

/**
 * Either term at spacelike separation, in closed form: K₀(m√(x² − t²)) / 2π.
 * Real, positive and falling like e^(−m·distance), but never zero.
 */
export function amplitudeExactSpacelike(x: number, t: number, m: number): number {
  const d2 = x * x - t * t;
  if (d2 <= 0) return NaN;
  return besselK0(m * Math.sqrt(d2)) / (2 * Math.PI);
}

/** Both orderings of the two-point function on a list of time slices. */
export interface FieldSpacetime {
  times: number[];
  particle: Wave[];
  antiparticle: Wave[];
}

export function fieldSpacetime(grid: Grid, times: number[], m: number, smear: number): FieldSpacetime {
  return {
    times,
    particle: times.map((t) => fieldAmplitude(grid, t, m, smear, 1)),
    antiparticle: times.map((t) => fieldAmplitude(grid, t, m, smear, -1)),
  };
}

/**
 * How causal is each piece? Over the slices and |x| ≤ xMax: the largest
 * modulus of each term and of their difference at least `margin` outside the
 * light cone, and the largest gap between the numerical commutator and the
 * closed form at least `margin` inside it.
 */
export function causalityReport(
  grid: Grid,
  table: FieldSpacetime,
  m: number,
  margin: number,
  xMax: number
): { particleOutside: number; antiparticleOutside: number; commutatorOutside: number; insideError: number } {
  let particleOutside = 0;
  let antiparticleOutside = 0;
  let commutatorOutside = 0;
  let insideError = 0;
  table.times.forEach((t, i) => {
    const a = table.particle[i];
    const b = table.antiparticle[i];
    for (let j = 0; j < grid.n; j++) {
      const x = Math.abs(grid.x[j]);
      if (x > xMax) continue;
      const cr = a.re[j] - b.re[j];
      const ci = a.im[j] - b.im[j];
      if (x >= Math.abs(t) + margin) {
        particleOutside = Math.max(particleOutside, Math.hypot(a.re[j], a.im[j]));
        antiparticleOutside = Math.max(antiparticleOutside, Math.hypot(b.re[j], b.im[j]));
        commutatorOutside = Math.max(commutatorOutside, Math.hypot(cr, ci));
      } else if (x <= Math.abs(t) - margin) {
        insideError = Math.max(insideError, Math.hypot(cr, ci - commutatorExactIm(x, t, m)));
      }
    }
  });
  return { particleOutside, antiparticleOutside, commutatorOutside, insideError };
}

// ───────────────────── Dirac equation in 1+1 dimensions ─────────────────────

/** A two-component wave: upper (u) and lower (l), real and imaginary parts. */
export interface Spinor {
  ur: Float64Array;
  ui: Float64Array;
  lr: Float64Array;
  li: Float64Array;
}

function cloneSpinor(s: Spinor): Spinor {
  return {
    ur: Float64Array.from(s.ur),
    ui: Float64Array.from(s.ui),
    lr: Float64Array.from(s.lr),
    li: Float64Array.from(s.li),
  };
}

function toMomentum(s: Spinor, inverse = false) {
  fft(s.ur, s.ui, inverse);
  fft(s.lr, s.li, inverse);
}

/** |ψ(x)|² at each grid point. */
export function spinorDensity(s: Spinor): Float64Array {
  const n = s.ur.length;
  const d = new Float64Array(n);
  for (let j = 0; j < n; j++) d[j] = s.ur[j] ** 2 + s.ui[j] ** 2 + s.lr[j] ** 2 + s.li[j] ** 2;
  return d;
}

export function spinorNorm(grid: Grid, s: Spinor): number {
  let t = 0;
  for (let j = 0; j < grid.n; j++) t += s.ur[j] ** 2 + s.ui[j] ** 2 + s.lr[j] ** 2 + s.li[j] ** 2;
  return t * grid.dx;
}

/** ⟨x⟩ and the r.m.s. width √(⟨x²⟩ − ⟨x⟩²) of a normalised spinor. */
export function positionStats(grid: Grid, s: Spinor): { mean: number; width: number } {
  let s0 = 0;
  let s1 = 0;
  let s2 = 0;
  for (let j = 0; j < grid.n; j++) {
    const d = s.ur[j] ** 2 + s.ui[j] ** 2 + s.lr[j] ** 2 + s.li[j] ** 2;
    s0 += d;
    s1 += d * grid.x[j];
    s2 += d * grid.x[j] * grid.x[j];
  }
  const mean = s1 / s0;
  return { mean, width: Math.sqrt(Math.max(0, s2 / s0 - mean * mean)) };
}

/** The probability of finding the particle at x > x0. */
export function weightRightOf(grid: Grid, s: Spinor, x0: number): number {
  let t = 0;
  for (let j = 0; j < grid.n; j++) {
    if (grid.x[j] > x0) t += s.ur[j] ** 2 + s.ui[j] ** 2 + s.lr[j] ** 2 + s.li[j] ** 2;
  }
  return t * grid.dx;
}

/**
 * The free Dirac Hamiltonian at momentum p is the 2 × 2 matrix
 * h(p) = σ_x p + σ_z m = [[m, p], [p, −m]], with eigenvalues ±√(p² + m²).
 */
export function diracHamiltonian(p: number, m: number): number[][] {
  return [
    [m, p],
    [p, -m],
  ];
}

/**
 * Project onto the free states of positive (sign = +1) or negative (−1)
 * energy: P± = ½(1 ± h(p)/E(p)) in momentum space. With a potential present
 * these are the states of positive and negative *kinetic* energy.
 */
export function projectEnergy(grid: Grid, s: Spinor, m: number, sign: 1 | -1): Spinor {
  const out = cloneSpinor(s);
  toMomentum(out);
  for (let k = 0; k < grid.n; k++) {
    const p = grid.p[k];
    const f = sign / Math.sqrt(p * p + m * m);
    const ur = out.ur[k];
    const ui = out.ui[k];
    const lr = out.lr[k];
    const li = out.li[k];
    out.ur[k] = 0.5 * (ur + f * (m * ur + p * lr));
    out.ui[k] = 0.5 * (ui + f * (m * ui + p * li));
    out.lr[k] = 0.5 * (lr + f * (p * ur - m * lr));
    out.li[k] = 0.5 * (li + f * (p * ui - m * li));
  }
  toMomentum(out, true);
  return out;
}

/** The fraction of a spinor's weight in negative-energy states. */
export function negativeEnergyFraction(grid: Grid, s: Spinor, m: number): number {
  return spinorNorm(grid, projectEnergy(grid, s, m, -1)) / spinorNorm(grid, s);
}

export type PacketKind = 'positive' | 'one-component' | 'quarter-turn';

/**
 * A Gaussian packet of r.m.s. width σ centred on x0 with mean momentum p0,
 * built three ways:
 *  - 'one-component': the Gaussian sits in the upper component alone;
 *  - 'positive': that packet projected onto positive-energy states and
 *    renormalised;
 *  - 'quarter-turn': the Gaussian in both components, a quarter turn of phase
 *    apart, spinor (1, i)/√2 — exactly half its weight is negative-energy.
 */
export function diracPacket(
  grid: Grid,
  { sigma, x0 = 0, p0 = 0, m, kind }: { sigma: number; x0?: number; p0?: number; m: number; kind: PacketKind }
): Spinor {
  const n = grid.n;
  let s: Spinor = {
    ur: new Float64Array(n),
    ui: new Float64Array(n),
    lr: new Float64Array(n),
    li: new Float64Array(n),
  };
  for (let j = 0; j < n; j++) {
    const x = grid.x[j] - x0;
    const g = Math.exp((-x * x) / (4 * sigma * sigma));
    const c = g * Math.cos(p0 * x);
    const d = g * Math.sin(p0 * x);
    s.ur[j] = c;
    s.ui[j] = d;
    if (kind === 'quarter-turn') {
      // lower = i × upper
      s.lr[j] = -d;
      s.li[j] = c;
    }
  }
  if (kind === 'positive') s = projectEnergy(grid, s, m, 1);
  const k = 1 / Math.sqrt(spinorNorm(grid, s));
  for (let j = 0; j < n; j++) {
    s.ur[j] *= k;
    s.ui[j] *= k;
    s.lr[j] *= k;
    s.li[j] *= k;
  }
  return s;
}

/** A Gaussian momentum average ⟨f⟩ with weight e^(−2σ²p²): the distribution of a packet of width σ at rest. */
function gaussianAverage(f: (p: number) => number, sigma: number): number {
  const cut = 6 / (2 * sigma);
  const weight = (p: number) => Math.exp(-2 * sigma * sigma * p * p);
  return integrate((p) => weight(p) * f(p), -cut, cut, 2000) / integrate(weight, -cut, cut, 2000);
}

/**
 * The negative-energy weight of a Gaussian of width σ held in the upper
 * component alone: the average of (E − m)/2E over its momenta.
 */
export function oneComponentNegativeFraction(sigma: number, m: number): number {
  return gaussianAverage((p) => {
    const e = Math.sqrt(p * p + m * m);
    return (e - m) / (2 * e);
  }, sigma);
}

/**
 * ⟨x⟩(t) of the 'quarter-turn' packet at rest, from the interference of its
 * positive- and negative-energy halves: −⟨(m/2E²)(1 − cos 2Et)⟩. For a wide
 * packet this is −(1 − cos 2mt)/2m: frequency 2m, amplitude 1/2m.
 */
export function tremblingMeanPosition(t: number, sigma: number, m: number): number {
  return -gaussianAverage((p) => {
    const e2 = p * p + m * m;
    return (m / (2 * e2)) * (1 - Math.cos(2 * Math.sqrt(e2) * t));
  }, sigma);
}

/** Apply e^(−i h(p) t) = cos(Et) − i sin(Et) h/E to a spinor held in momentum space. */
function kineticPhase(s: Spinor, cosE: Float64Array, sinOverE: Float64Array, p: Float64Array, m: number) {
  const n = p.length;
  for (let k = 0; k < n; k++) {
    const c = cosE[k];
    const q = sinOverE[k];
    const ur = s.ur[k];
    const ui = s.ui[k];
    const lr = s.lr[k];
    const li = s.li[k];
    // hψ = (m u + p l, p u − m l); −i(a + ib) = b − ia
    const hur = m * ur + p[k] * lr;
    const hui = m * ui + p[k] * li;
    const hlr = p[k] * ur - m * lr;
    const hli = p[k] * ui - m * li;
    s.ur[k] = c * ur + q * hui;
    s.ui[k] = c * ui - q * hur;
    s.lr[k] = c * lr + q * hli;
    s.li[k] = c * li - q * hlr;
  }
}

function kineticTables(grid: Grid, t: number, m: number) {
  const cosE = new Float64Array(grid.n);
  const sinOverE = new Float64Array(grid.n);
  for (let k = 0; k < grid.n; k++) {
    const e = Math.sqrt(grid.p[k] * grid.p[k] + m * m);
    cosE[k] = Math.cos(e * t);
    sinOverE[k] = Math.sin(e * t) / e;
  }
  return { cosE, sinOverE };
}

/** Exact free evolution of a spinor for a time t. Returns a new spinor. */
export function evolveDiracFree(grid: Grid, s: Spinor, t: number, m: number): Spinor {
  const out = cloneSpinor(s);
  const { cosE, sinOverE } = kineticTables(grid, t, m);
  toMomentum(out);
  kineticPhase(out, cosE, sinOverE, grid.p, m);
  toMomentum(out, true);
  return out;
}

/**
 * ⟨x⟩ at each of `times` under free evolution, without evolving the wave:
 * d⟨x⟩/dt = ⟨σ_x⟩, and in each momentum mode ⟨σ_x⟩ is a constant (the group
 * velocities ±p/E of the two energy parts) plus an interference term between
 * them that oscillates at 2E. Integrating in time mode by mode gives
 *
 *   ⟨x⟩(t) = ⟨x⟩(0) + Σ_p [ A t + Re z · sin(2Et)/E − Im z · (1 − cos 2Et)/E ],
 *
 * with A = a†σ_x a + b†σ_x b and z = a†σ_x b for the positive- and
 * negative-energy parts a, b of the mode. Valid while the packet stays clear
 * of the edge of the ring.
 */
export function meanPositionTrace(grid: Grid, s: Spinor, times: ArrayLike<number>, m: number): number[] {
  const n = grid.n;
  const plus = projectEnergy(grid, s, m, 1);
  const minus = projectEnergy(grid, s, m, -1);
  toMomentum(plus);
  toMomentum(minus);
  const scale = grid.dx / n / spinorNorm(grid, s);
  const drift = new Float64Array(n);
  const zr = new Float64Array(n);
  const zi = new Float64Array(n);
  const e = new Float64Array(n);
  let velocity = 0;
  for (let k = 0; k < n; k++) {
    e[k] = Math.sqrt(grid.p[k] * grid.p[k] + m * m);
    // a†σ_x a = 2 Re(a_u* a_l)
    drift[k] =
      2 * (plus.ur[k] * plus.lr[k] + plus.ui[k] * plus.li[k]) + 2 * (minus.ur[k] * minus.lr[k] + minus.ui[k] * minus.li[k]);
    velocity += drift[k];
    // z = a†σ_x b = a_u* b_l + a_l* b_u
    zr[k] = plus.ur[k] * minus.lr[k] + plus.ui[k] * minus.li[k] + plus.lr[k] * minus.ur[k] + plus.li[k] * minus.ui[k];
    zi[k] = plus.ur[k] * minus.li[k] - plus.ui[k] * minus.lr[k] + plus.lr[k] * minus.ui[k] - plus.li[k] * minus.ur[k];
  }
  // Only modes that carry weight in both energy parts interfere.
  let largest = 0;
  for (let k = 0; k < n; k++) largest = Math.max(largest, Math.abs(zr[k]) + Math.abs(zi[k]));
  const active: number[] = [];
  for (let k = 0; k < n; k++) {
    if (Math.abs(zr[k]) + Math.abs(zi[k]) > 1e-15 * largest) active.push(k);
  }
  const start = positionStats(grid, s).mean;
  const out: number[] = [];
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    let x = velocity * t;
    for (const k of active) {
      const phase = 2 * e[k] * t;
      x += (zr[k] * Math.sin(phase) - zi[k] * (1 - Math.cos(phase))) / e[k];
    }
    out.push(start + scale * x);
  }
  return out;
}

/**
 * A split-step (Strang) integrator for i∂ψ/∂t = (σ_x p + σ_z m + V(x))ψ: half
 * a step of the potential as a phase in position space, a full free step done
 * exactly in momentum space, half a step of the potential. Each piece is
 * unitary, so the norm is preserved to rounding; the error per step is
 * O(dt³). Returns a function that advances a spinor in place.
 */
export function makeDiracStepper(
  grid: Grid,
  potential: ArrayLike<number>,
  dt: number,
  m: number
): (s: Spinor, steps?: number) => void {
  const n = grid.n;
  const { cosE, sinOverE } = kineticTables(grid, dt, m);
  const cv = new Float64Array(n);
  const sv = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    cv[j] = Math.cos(0.5 * potential[j] * dt);
    sv[j] = Math.sin(0.5 * potential[j] * dt);
  }
  const halfPotential = (s: Spinor) => {
    for (let j = 0; j < n; j++) {
      const c = cv[j];
      const q = sv[j];
      const ur = s.ur[j];
      const lr = s.lr[j];
      s.ur[j] = c * ur + q * s.ui[j];
      s.ui[j] = c * s.ui[j] - q * ur;
      s.lr[j] = c * lr + q * s.li[j];
      s.li[j] = c * s.li[j] - q * lr;
    }
  };
  return (s, steps = 1) => {
    for (let i = 0; i < steps; i++) {
      halfPotential(s);
      toMomentum(s);
      kineticPhase(s, cosE, sinOverE, grid.p, m);
      toMomentum(s, true);
      halfPotential(s);
    }
  };
}

// ───────────────────────── the potential step ─────────────────────────

/**
 * V(x) = (height/2)(1 + tanh(2x/rise)): a step up at x = 0 whose climb takes
 * roughly `rise`. rise = 0 is a sharp step. (On the periodic grid it drops
 * back at the edge; runs stop before the wave gets there.)
 */
export function stepPotential(grid: Grid, height: number, rise: number): Float64Array {
  const v = new Float64Array(grid.n);
  for (let j = 0; j < grid.n; j++) {
    const x = grid.x[j];
    if (rise > 0) v[j] = 0.5 * height * (1 + Math.tanh((2 * x) / rise));
    else v[j] = x > 0 ? height : x === 0 ? 0.5 * height : 0;
  }
  return v;
}

/**
 * The ratio ρ of the lower-to-upper component ratios on the two sides of a
 * sharp step, for a plane wave of energy E > m. Inside the step the kinetic
 * energy is E′ = E − V and the momentum q satisfies q² = E′² − m².
 * `naive` picks q > 0 always; the correct choice is the solution whose group
 * velocity dE′/dq = q/E′ points to the right, which means q < 0 when E′ < −m.
 */
function stepRatio(e: number, v: number, m: number, naive: boolean): number | null {
  const ek = e - v;
  if (Math.abs(ek) <= m || e <= m) return null;
  const p = Math.sqrt(e * e - m * m);
  const qAbs = Math.sqrt(ek * ek - m * m);
  const q = naive || ek > 0 ? qAbs : -qAbs;
  return ((q / (ek + m)) * (e + m)) / p;
}

/**
 * Transmission coefficient (ratio of transmitted to incident probability
 * current) of a Dirac plane wave of energy E at a sharp step of height V:
 * T = 4ρ/(1 + ρ)², zero in the gap E − m ≤ V ≤ E + m, and non-zero again for
 * V > E + m (Klein tunnelling), tending to 2p/(E + p) as V → ∞.
 */
export function stepTransmission(e: number, v: number, m: number): number {
  const rho = stepRatio(e, v, m, false);
  if (rho === null) return 0;
  return (4 * rho) / ((1 + rho) * (1 + rho));
}

/**
 * The reflection coefficient ((1 − ρ)/(1 + ρ))². With the naive choice of the
 * wave inside the step (q > 0) it exceeds one when V > E + m: Klein's paradox.
 */
export function stepReflection(e: number, v: number, m: number, naive = false): number {
  const rho = stepRatio(e, v, m, naive);
  if (rho === null) return 1;
  return ((1 - rho) / (1 + rho)) ** 2;
}

/**
 * The transmitted fraction of a positive-energy Gaussian packet (r.m.s. width
 * σ in position, mean momentum p0) at a sharp step: the plane-wave coefficient
 * averaged over the packet's momentum distribution ∝ e^(−2σ²(p − p0)²).
 */
export function packetStepTransmission(p0: number, sigma: number, v: number, m: number): number {
  const lo = Math.max(1e-6, p0 - 4 / sigma);
  const hi = p0 + 4 / sigma;
  const weight = (p: number) => Math.exp(-2 * sigma * sigma * (p - p0) * (p - p0));
  const num = integrate((p) => weight(p) * stepTransmission(Math.sqrt(p * p + m * m), v, m), lo, hi, 800);
  return num / integrate(weight, lo, hi, 800);
}

/**
 * Semiclassical (WKB) estimate of Klein tunnelling through a smooth step of
 * the `stepPotential` shape: e^(−2∫κ dx) with κ = √(m² − (E − V(x))²) across
 * the forbidden strip |E − V| < m. For a constant slope F it is e^(−πm²/F)
 * (Sauter's exponent). Only meaningful when the exponent is large; returns 0
 * when the step is too low to reach the lower continuum.
 */
export function wkbKleinTransmission(e: number, height: number, rise: number, m: number): number {
  if (height <= e + m) return 0;
  if (rise <= 0) return NaN;
  // dx/dV for V = (h/2)(1 + tanh(2x/rise)) is (rise/h) / (1 − y²), y = 2V/h − 1.
  const action = integrate(
    (v) => {
      const y = (2 * v) / height - 1;
      const k2 = m * m - (e - v) * (e - v);
      return (Math.sqrt(Math.max(0, k2)) * (rise / height)) / (1 - y * y);
    },
    e - m,
    e + m,
    400
  );
  return Math.exp(-2 * action);
}

// ───────────────────────── the energy budget ─────────────────────────

/** The energy scale of a particle squeezed into a region Δx: √(m² + 1/Δx²). An estimate, not a bound. */
export function confinementEnergy(dx: number, m: number): number {
  return Math.sqrt(m * m + 1 / (dx * dx));
}

/** The Δx at which that estimate reaches 3m: 2m above the rest energy, enough for a pair. 1/(√8 m). */
export function pairThresholdWidth(m: number): number {
  return 1 / (Math.sqrt(8) * m);
}

/** The electron's scales (CODATA 2018), for converting natural units to everyday ones. */
export const ELECTRON = {
  /** Reduced Compton wavelength ħ/mc, in femtometres. */
  reducedComptonFm: 386.159,
  /** Compton wavelength h/mc, in picometres. */
  comptonPm: 2.42631,
  /** Rest energy mc², in MeV. */
  restEnergyMeV: 0.510999,
  /** ħ/mc², the time unit, in seconds. */
  timeUnitSeconds: 1.28809e-21,
};
