/**
 * Symmetry and its breaking, computed three ways (natural units ħ = c = 1).
 *
 * 1. A classical complex field on a ring, evolved by a leapfrog scheme, with
 *    its energy, momentum and charge: the three conserved quantities that
 *    Noether's theorem ties to time translations, space translations and
 *    phase rotations. Each symmetry can be switched off separately.
 * 2. Statistics of the magnetisation of the lattice φ⁴ model across its phase
 *    transition: susceptibility, Binder cumulant, histograms, a cluster
 *    update and a chunked parameter scan.
 * 3. The Mexican-hat potential, its vacua and curvatures, and the spectrum of
 *    small oscillations about a vacuum on a chain of sites, with a global
 *    symmetry and with the field coupled to a U(1) gauge field.
 */
import { fft, jackknife, makeRng, meanAndError, symmetricEigen, type Rng } from './numerics';
import { makeLattice, metropolisSweep, type Lattice } from './scalar-lattice';

// ---------------------------------------------------------------------------
// 1. A classical complex field on a ring
// ---------------------------------------------------------------------------

/**
 * The field φ = a + ib obeys the wave equation of the Lagrangian density
 *   |∂ₜφ|² − |∂ₓφ|² − m²(x, t)|φ|² − λ|φ|⁴ + (h/2) Re(φ²),
 * with m²(x, t) = m²·(1 + drive·sin(Ωt)) + bump(x).
 * drive ≠ 0 breaks time-translation symmetry, bump ≠ 0 space-translation
 * symmetry, and h ≠ 0 the phase symmetry φ → e^(iα)φ.
 */
export interface WaveParams {
  m2: number;
  lambda: number;
  /** Fractional amplitude of the oscillation of m² in time. */
  drive: number;
  /** Angular frequency Ω of that oscillation. */
  driveFrequency: number;
  /** Height of a Gaussian bump added to m², centred at `bumpCentre` (a length). */
  bumpHeight: number;
  bumpCentre: number;
  bumpWidth: number;
  /** h: strength of the phase-preferring term −(h/2) Re(φ²) in the potential. */
  phaseBias: number;
}

export interface WaveState {
  n: number;
  dx: number;
  t: number;
  /** Real and imaginary parts of φ. */
  a: Float64Array;
  b: Float64Array;
  /** Their time derivatives. */
  pa: Float64Array;
  pb: Float64Array;
}

export function makeWave(n: number, dx: number): WaveState {
  return {
    n,
    dx,
    t: 0,
    a: new Float64Array(n),
    b: new Float64Array(n),
    pa: new Float64Array(n),
    pb: new Float64Array(n),
  };
}

/** Signed mode number of FFT index j on a ring of n sites. */
function modeNumber(j: number, n: number): number {
  return j <= n / 2 ? j : j - n;
}

/**
 * Add a Gaussian wave packet of carrier wavenumber k. `charge` = +1 builds it
 * from positive-frequency waves e^(i(kx − ωt)) only, which carry positive
 * charge; −1 from negative-frequency waves e^(i(kx + ωt)), which carry
 * negative charge and travel the other way. Each Fourier mode is given the
 * time derivative of a free lattice wave of mass² m2, so the packet does not
 * shed a partner of the opposite kind.
 */
export function addPacket(
  state: WaveState,
  packet: { centre: number; width: number; amplitude: number; k: number; charge: 1 | -1 },
  m2: number,
): void {
  const { n, dx } = state;
  const length = n * dx;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let d = i * dx - packet.centre;
    d -= length * Math.round(d / length);
    const g = packet.amplitude * Math.exp((-d * d) / (2 * packet.width * packet.width));
    re[i] = g * Math.cos(packet.k * d);
    im[i] = g * Math.sin(packet.k * d);
  }
  for (let i = 0; i < n; i++) {
    state.a[i] += re[i];
    state.b[i] += im[i];
  }
  // φ̇_q = −i s ω_q φ_q for each lattice mode q.
  fft(re, im);
  for (let j = 0; j < n; j++) {
    const khat = (2 / dx) * Math.sin((Math.PI * j) / n);
    const w = packet.charge * Math.sqrt(khat * khat + m2);
    const r = re[j];
    re[j] = w * im[j];
    im[j] = -w * r;
  }
  fft(re, im, true);
  for (let i = 0; i < n; i++) {
    state.pa[i] += re[i];
    state.pb[i] += im[i];
  }
}

/** m²(x, t) at every site. */
export function massProfile(state: WaveState, p: WaveParams, out: Float64Array = new Float64Array(state.n)): Float64Array {
  const { n, dx } = state;
  const length = n * dx;
  const base = p.m2 * (1 + p.drive * Math.sin(p.driveFrequency * state.t));
  for (let i = 0; i < n; i++) {
    let bump = 0;
    if (p.bumpHeight !== 0) {
      let d = i * dx - p.bumpCentre;
      d -= length * Math.round(d / length);
      bump = p.bumpHeight * Math.exp((-d * d) / (2 * p.bumpWidth * p.bumpWidth));
    }
    out[i] = base + bump;
  }
  return out;
}

function kick(state: WaveState, p: WaveParams, dt: number, mass: Float64Array): void {
  const { n, dx, a, b, pa, pb } = state;
  massProfile(state, p, mass);
  const inv = 1 / (dx * dx);
  const half = 0.5 * p.phaseBias;
  for (let i = 0; i < n; i++) {
    const l = i === 0 ? n - 1 : i - 1;
    const r = i === n - 1 ? 0 : i + 1;
    const rho2 = a[i] * a[i] + b[i] * b[i];
    const common = mass[i] + 2 * p.lambda * rho2;
    pa[i] += dt * ((a[l] + a[r] - 2 * a[i]) * inv - (common - half) * a[i]);
    pb[i] += dt * ((b[l] + b[r] - 2 * b[i]) * inv - (common + half) * b[i]);
  }
}

/**
 * Advance by `steps` leapfrog (velocity Verlet) steps of size dt: half a kick,
 * a drift, half a kick. The scheme is time-reversible and symplectic. It
 * conserves the charge exactly when h = 0, and the energy up to an error of
 * order dt² that oscillates rather than growing.
 */
export function stepWave(state: WaveState, p: WaveParams, dt: number, steps = 1): void {
  const { n, a, b, pa, pb } = state;
  const mass = new Float64Array(n);
  for (let s = 0; s < steps; s++) {
    kick(state, p, 0.5 * dt, mass);
    for (let i = 0; i < n; i++) {
      a[i] += dt * pa[i];
      b[i] += dt * pb[i];
    }
    state.t += dt;
    kick(state, p, 0.5 * dt, mass);
  }
}

/** The derivative of a periodic real sequence, exact for every mode the ring holds. */
export function spectralDerivative(f: ArrayLike<number>, dx: number): Float64Array {
  const n = f.length;
  const re = Float64Array.from(f);
  const im = new Float64Array(n);
  fft(re, im);
  for (let j = 0; j < n; j++) {
    const q = j === n / 2 ? 0 : (2 * Math.PI * modeNumber(j, n)) / (n * dx);
    const r = re[j];
    re[j] = -q * im[j];
    im[j] = q * r;
  }
  fft(re, im, true);
  return re;
}

export interface WaveDensities {
  energy: Float64Array;
  momentum: Float64Array;
  charge: Float64Array;
}

/**
 * Local densities of the three Noether charges:
 *   energy    |φ̇|² + |∂ₓφ|² + m²|φ|² + λ|φ|⁴ − (h/2) Re(φ²)
 *   momentum  −(φ̇* ∂ₓφ + φ̇ ∂ₓφ*)
 *   charge    i(φ* φ̇ − φ φ̇*)
 * The gradient energy at a site is the mean of its two links, so the sum over
 * sites is the lattice energy the leapfrog scheme tracks. The momentum uses a
 * spectral derivative, for which the lattice's own translation symmetry is
 * respected to rounding error.
 */
export function waveDensities(state: WaveState, p: WaveParams): WaveDensities {
  const { n, dx, a, b, pa, pb } = state;
  const mass = massProfile(state, p);
  const da = spectralDerivative(a, dx);
  const db = spectralDerivative(b, dx);
  const energy = new Float64Array(n);
  const momentum = new Float64Array(n);
  const charge = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const l = i === 0 ? n - 1 : i - 1;
    const r = i === n - 1 ? 0 : i + 1;
    const grad =
      ((a[r] - a[i]) ** 2 + (a[i] - a[l]) ** 2 + (b[r] - b[i]) ** 2 + (b[i] - b[l]) ** 2) / (2 * dx * dx);
    const rho2 = a[i] * a[i] + b[i] * b[i];
    energy[i] =
      pa[i] * pa[i] +
      pb[i] * pb[i] +
      grad +
      mass[i] * rho2 +
      p.lambda * rho2 * rho2 -
      0.5 * p.phaseBias * (a[i] * a[i] - b[i] * b[i]);
    momentum[i] = -2 * (pa[i] * da[i] + pb[i] * db[i]);
    charge[i] = 2 * (b[i] * pa[i] - a[i] * pb[i]);
  }
  return { energy, momentum, charge };
}

export interface WaveTotals {
  energy: number;
  momentum: number;
  charge: number;
}

/** ∫ density dx for each of the three densities. */
export function waveTotals(d: WaveDensities, dx: number): WaveTotals {
  const sum = (xs: Float64Array) => {
    let s = 0;
    for (let i = 0; i < xs.length; i++) s += xs[i];
    return s * dx;
  };
  return { energy: sum(d.energy), momentum: sum(d.momentum), charge: sum(d.charge) };
}

/**
 * ∫ |density| dx: the natural scale against which to judge a drift. Two
 * packets of opposite charge can have a total charge near zero, so a drift is
 * quoted as a fraction of the charge present, counted without sign.
 */
export function waveScales(d: WaveDensities, dx: number): WaveTotals {
  const sum = (xs: Float64Array) => {
    let s = 0;
    for (let i = 0; i < xs.length; i++) s += Math.abs(xs[i]);
    return s * dx;
  };
  return { energy: sum(d.energy), momentum: sum(d.momentum), charge: sum(d.charge) };
}

// ---------------------------------------------------------------------------
// 2. The phase transition of the lattice φ⁴ model
// ---------------------------------------------------------------------------

/** The magnetisation M: the average of the field over the lattice. */
export function magnetisation(phi: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < phi.length; i++) s += phi[i];
  return s / phi.length;
}

/**
 * The minima ±√(−6m²/λ) of the classical potential ½m²φ² + (λ/4!)φ⁴ (zero
 * when m² ≥ 0). Fluctuations move the true transition to negative m².
 */
export function classicalMinimum(m2: number, lambda: number): number {
  return m2 < 0 && lambda > 0 ? Math.sqrt((-6 * m2) / lambda) : 0;
}

/**
 * A single-cluster update for the φ⁴ model. The signs of the field are Ising
 * spins coupled by J = |φ(x)φ(y)| on each link, so a Wolff cluster can be
 * grown through them: starting from a random site, a neighbour of the same
 * sign joins with probability 1 − e^(−2φ(x)φ(y)), and the whole cluster then
 * has its sign flipped. The move satisfies detailed balance and leaves |φ|
 * alone, so it must be combined with Metropolis sweeps. Returns the size of
 * the cluster.
 */
export function clusterFlip(lat: Lattice, phi: Float64Array, rng: Rng): number {
  const inCluster = new Uint8Array(lat.volume);
  const stack = new Int32Array(lat.volume);
  const seed = rng.int(lat.volume);
  let top = 0;
  stack[top++] = seed;
  inCluster[seed] = 1;
  let size = 0;
  const links = lat.neighbours.length;
  while (top > 0) {
    const i = stack[--top];
    size++;
    const f = phi[i];
    for (let k = 0; k < links; k++) {
      const j = lat.neighbours[k][i];
      if (inCluster[j]) continue;
      const w = f * phi[j];
      if (w > 0 && rng.uniform() < 1 - Math.exp(-2 * w)) {
        inCluster[j] = 1;
        stack[top++] = j;
      }
    }
  }
  for (let i = 0; i < lat.volume; i++) if (inCluster[i]) phi[i] = -phi[i];
  return size;
}

export interface Estimate {
  value: number;
  error: number;
}

export interface PhaseSummary {
  /** ⟨|M|⟩: the order parameter on a finite lattice. */
  absM: Estimate;
  /** χ = V(⟨M²⟩ − ⟨|M|⟩²). */
  susceptibility: Estimate;
  /** The Binder cumulant U = 1 − ⟨M⁴⟩/(3⟨M²⟩²): 0 for a Gaussian peak at zero, 2/3 for two sharp peaks. */
  binder: Estimate;
  measurements: number;
}

/** Order-parameter statistics from a time series of M, with binned and jackknife errors. */
export function phaseSummary(series: ArrayLike<number>, volume: number, bins = 20): PhaseSummary {
  const n = series.length;
  const abs = new Float64Array(n);
  const sq = new Float64Array(n);
  const quart = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const m = series[i];
    abs[i] = Math.abs(m);
    sq[i] = m * m;
    quart[i] = sq[i] * sq[i];
  }
  const a = meanAndError(abs, bins);
  return {
    absM: { value: a.mean, error: a.error },
    susceptibility: jackknife([abs, sq], ([m1, m2]) => volume * (m2 - m1 * m1), bins),
    binder: jackknife([sq, quart], ([m2, m4]) => 1 - m4 / (3 * m2 * m2), bins),
    measurements: n,
  };
}

/** Counts of the values falling in `bins` equal intervals of [lo, hi]; values outside are dropped. */
export function histogram(values: ArrayLike<number>, lo: number, hi: number, bins: number): number[] {
  const counts = new Array<number>(bins).fill(0);
  const scale = bins / (hi - lo);
  for (let i = 0; i < values.length; i++) {
    const k = Math.floor((values[i] - lo) * scale);
    if (k >= 0 && k < bins) counts[k]++;
  }
  return counts;
}

/**
 * −ln P(M) from a histogram, measured from its lowest point: the effective
 * potential of the magnetisation (times the volume). Empty bins give NaN.
 */
export function effectivePotential(counts: readonly number[]): number[] {
  const peak = Math.max(...counts);
  return counts.map((c) => (c > 0 && peak > 0 ? Math.log(peak / c) : NaN));
}

/** One update of the combined algorithm: a Metropolis sweep, then `clusters` cluster flips. */
export function phaseUpdate(
  lat: Lattice,
  phi: Float64Array,
  params: { m2: number; lambda: number },
  rng: Rng,
  clusters: number,
  delta = 1.5,
): void {
  metropolisSweep(lat, phi, params, rng, delta);
  for (let c = 0; c < clusters; c++) clusterFlip(lat, phi, rng);
}

export interface PhaseScanConfig {
  /** Side lengths L of the square lattices to compare. */
  sizes: number[];
  lambda: number;
  /** Values of m² to visit, in order; each starts from the last configuration of the one before. */
  m2Values: number[];
  /** Updates discarded at each m² before measuring. */
  thermalisation: number;
  /** Updates measured at each m² (one measurement of M per update). */
  measurements: number;
  /** Cluster flips per update. */
  clusters: number;
  seed: number;
}

export interface PhaseScan {
  config: PhaseScanConfig;
  /** results[s][p] for size s and point p; null until that point is finished. */
  results: (PhaseSummary | null)[][];
  done: boolean;
  /** Site updates done and in total, for a progress bar. */
  work: number;
  totalWork: number;
  sizeIndex: number;
  pointIndex: number;
  step: number;
  lat: Lattice;
  phi: Float64Array;
  rng: Rng;
  series: Float64Array;
}

export function makePhaseScan(config: PhaseScanConfig): PhaseScan {
  const per = config.m2Values.length * (config.thermalisation + config.measurements);
  const lat = makeLattice([config.sizes[0], config.sizes[0]]);
  return {
    config,
    results: config.sizes.map(() => config.m2Values.map(() => null)),
    done: config.sizes.length === 0 || config.m2Values.length === 0,
    work: 0,
    totalWork: config.sizes.reduce((s, L) => s + L * L * per, 0),
    sizeIndex: 0,
    pointIndex: 0,
    step: 0,
    lat,
    phi: new Float64Array(lat.volume),
    rng: makeRng(config.seed),
    series: new Float64Array(config.measurements),
  };
}

/**
 * Run up to `updates` more updates of a scan, so that a caller can slice the
 * work across animation frames. Returns true when the scan is complete.
 */
export function advancePhaseScan(scan: PhaseScan, updates: number): boolean {
  const { config } = scan;
  for (let u = 0; u < updates && !scan.done; u++) {
    const params = { m2: config.m2Values[scan.pointIndex], lambda: config.lambda };
    phaseUpdate(scan.lat, scan.phi, params, scan.rng, config.clusters);
    scan.work += scan.lat.volume;
    if (scan.step >= config.thermalisation) {
      scan.series[scan.step - config.thermalisation] = magnetisation(scan.phi);
    }
    scan.step++;
    if (scan.step < config.thermalisation + config.measurements) continue;
    scan.results[scan.sizeIndex][scan.pointIndex] = phaseSummary(scan.series, scan.lat.volume);
    scan.step = 0;
    scan.pointIndex++;
    if (scan.pointIndex < config.m2Values.length) continue;
    scan.pointIndex = 0;
    scan.sizeIndex++;
    if (scan.sizeIndex >= config.sizes.length) {
      scan.done = true;
    } else {
      const L = config.sizes[scan.sizeIndex];
      scan.lat = makeLattice([L, L]);
      scan.phi = new Float64Array(scan.lat.volume);
    }
  }
  return scan.done;
}

// ---------------------------------------------------------------------------
// 3. The Mexican hat, its vacua, and the spectrum of small oscillations
// ---------------------------------------------------------------------------

/**
 * A complex field φ = (φ₁ + iφ₂)/√2 with potential
 *   hat:   V = λ(|φ|² − v²/2)² − ε Re φ  = (λ/4)(φ₁² + φ₂² − v²)² − (ε/√2) φ₁
 *   bowl:  the same with the sign of the quadratic term reversed (and no
 *          constant), V = (λ/4)(φ₁² + φ₂²)² + (λ/2)v²(φ₁² + φ₂²) − (ε/√2) φ₁,
 *          whose minimum at ε = 0 is the symmetric point φ = 0.
 * ε tilts the potential and breaks the phase symmetry explicitly.
 */
export interface HatParams {
  lambda: number;
  v: number;
  epsilon: number;
  bowl?: boolean;
}

const INV_SQRT2 = Math.SQRT1_2;

export function hatPotential(p: HatParams, x: number, y: number): number {
  const r2 = x * x + y * y;
  const tilt = p.epsilon * INV_SQRT2 * x;
  if (p.bowl) return (p.lambda / 4) * r2 * r2 + (p.lambda / 2) * p.v * p.v * r2 - tilt;
  return (p.lambda / 4) * (r2 - p.v * p.v) ** 2 - tilt;
}

export function hatGradient(p: HatParams, x: number, y: number): [number, number] {
  const s = p.lambda * (x * x + y * y + (p.bowl ? 1 : -1) * p.v * p.v);
  return [s * x - p.epsilon * INV_SQRT2, s * y];
}

/** The matrix of second derivatives ∂²V/∂φᵢ∂φⱼ. */
export function hatHessian(p: HatParams, x: number, y: number): number[][] {
  const s = p.lambda * (x * x + y * y + (p.bowl ? 1 : -1) * p.v * p.v);
  return [
    [s + 2 * p.lambda * x * x, 2 * p.lambda * x * y],
    [2 * p.lambda * x * y, s + 2 * p.lambda * y * y],
  ];
}

/**
 * The lowest point of the potential. With ε = 0 the hat has a circle of
 * minima of radius v and `angle` picks one; a tilt ε > 0 leaves a single
 * minimum on the positive φ₁ axis at the radius r solving λ(r² − v²)r = ε/√2,
 * and the angle is ignored. The bowl has one minimum, at the origin when
 * ε = 0.
 */
export function hatVacuum(p: HatParams, angle = 0): [number, number] {
  const sign = p.bowl ? 1 : -1;
  if (p.epsilon === 0) return p.bowl ? [0, 0] : [p.v * Math.cos(angle), p.v * Math.sin(angle)];
  const target = Math.abs(p.epsilon) * INV_SQRT2;
  let r = (p.bowl ? 0 : p.v) + Math.cbrt(target / p.lambda);
  for (let i = 0; i < 60; i++) {
    const f = p.lambda * (r * r + sign * p.v * p.v) * r - target;
    const df = p.lambda * (3 * r * r + sign * p.v * p.v);
    const next = r - f / df;
    if (Math.abs(next - r) < 1e-15 * Math.max(1, r)) {
      r = next;
      break;
    }
    r = next;
  }
  return [Math.sign(p.epsilon) * r, 0];
}

/** Curvatures of the potential at a point (ascending) and the unit directions they belong to. */
export function hatCurvatures(p: HatParams, x: number, y: number): { values: number[]; vectors: number[][] } {
  return symmetricEigen(hatHessian(p, x, y));
}

export interface HatBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/**
 * Motion of a field that is the same everywhere in space, φ̈ᵢ = −∂V/∂φᵢ:
 * a ball rolling in the potential (leapfrog steps of size dt).
 */
export function stepHatBall(ball: HatBall, p: HatParams, dt: number, steps = 1): void {
  let [gx, gy] = hatGradient(p, ball.x, ball.y);
  for (let s = 0; s < steps; s++) {
    ball.vx -= 0.5 * dt * gx;
    ball.vy -= 0.5 * dt * gy;
    ball.x += dt * ball.vx;
    ball.y += dt * ball.vy;
    [gx, gy] = hatGradient(p, ball.x, ball.y);
    ball.vx -= 0.5 * dt * gx;
    ball.vy -= 0.5 * dt * gy;
  }
}

export function hatBallEnergy(ball: HatBall, p: HatParams): number {
  return 0.5 * (ball.vx * ball.vx + ball.vy * ball.vy) + hatPotential(p, ball.x, ball.y);
}

/**
 * A chain of `sites` points with spacing 1 on a ring, carrying the two real
 * components of φ and, when `charge` is a number, a U(1) gauge field in
 * temporal gauge (A₀ = 0). The fields depend on the position along the chain
 * only, as for plane waves travelling along one axis of three-dimensional
 * space, so the gauge field has a component Aₓ along the chain (living on the
 * links) and two transverse components A_y, A_z.
 */
export interface ChainModel {
  potential: HatParams;
  /** The uniform field configuration expanded about: (φ₁, φ₂). */
  vacuum: [number, number];
  /** The gauge coupling e, or null for a field with only a global symmetry. */
  charge: number | null;
  sites: number;
}

/**
 * The potential energy (everything but the kinetic terms ½φ̇ᵢ² and ½Ȧ²) of a
 * configuration of the chain. `fields` holds φ₁ at every site, then φ₂, then
 * (for a gauged model) Aₓ, A_y, A_z:
 *
 *   U = Σₓ [ |φ(x+1) − e^(ieAₓ(x)) φ(x)|² + 2|φ|²(2 − cos eA_y − cos eA_z)
 *            + V(φ) + ½(A_y(x+1) − A_y(x))² + ½(A_z(x+1) − A_z(x))² ]
 *
 * The first two terms are the lattice covariant derivative along and across
 * the chain; the last two are the magnetic energy. U is unchanged by the
 * gauge transformation φ(x) → e^(ieα(x))φ(x), Aₓ(x) → Aₓ(x) + α(x+1) − α(x).
 */
export function chainEnergy(model: Omit<ChainModel, 'vacuum'>, fields: ArrayLike<number>): number {
  const n = model.sites;
  const e = model.charge;
  let u = 0;
  for (let x = 0; x < n; x++) {
    const r = (x + 1) % n;
    const f1 = fields[x];
    const f2 = fields[n + x];
    const g1 = fields[r];
    const g2 = fields[n + r];
    let c = 1;
    let s = 0;
    if (e !== null) {
      const ax = fields[2 * n + x];
      const ay = fields[3 * n + x];
      const az = fields[4 * n + x];
      c = Math.cos(e * ax);
      s = Math.sin(e * ax);
      u += (f1 * f1 + f2 * f2) * (2 - Math.cos(e * ay) - Math.cos(e * az));
      u += 0.5 * (fields[3 * n + r] - ay) ** 2 + 0.5 * (fields[4 * n + r] - az) ** 2;
    }
    u += 0.5 * ((g1 - (c * f1 - s * f2)) ** 2 + (g2 - (s * f1 + c * f2)) ** 2);
    u += hatPotential(model.potential, f1, f2);
  }
  return u;
}

/** Unit vectors along and across the vacuum's direction in the (φ₁, φ₂) plane. */
function vacuumFrame(vacuum: [number, number]): { rho: number; radial: [number, number]; angular: [number, number] } {
  const rho = Math.hypot(vacuum[0], vacuum[1]);
  const radial: [number, number] = rho > 1e-12 ? [vacuum[0] / rho, vacuum[1] / rho] : [1, 0];
  return { rho: rho > 1e-12 ? rho : 0, radial, angular: [-radial[1], radial[0]] };
}

/**
 * The second-order expansion of U about the uniform vacuum for waves of
 * lattice momentum k̂ = 2 sin(k/2), as a real symmetric matrix in the basis
 * (radial δφ, angular δφ) for a global model, and
 * (radial δφ, angular δφ, Aₓ, A_y, A_z) for a gauged one. The kinetic terms
 * are ½(velocity)² for every variable, so the eigenvalues are ω².
 * Site variables go as cos(kx) and the link variable Aₓ as sin(k(x + ½)),
 * which makes the matrix real; the partner wave (sin and cos exchanged) has
 * the same eigenvalues.
 */
export function fluctuationBlock(model: ChainModel, khat: number): number[][] {
  const { rho, radial, angular } = vacuumFrame(model.vacuum);
  const h = hatHessian(model.potential, model.vacuum[0], model.vacuum[1]);
  const quad = (u: [number, number], w: [number, number]) =>
    u[0] * (h[0][0] * w[0] + h[0][1] * w[1]) + u[1] * (h[1][0] * w[0] + h[1][1] * w[1]);
  const k2 = khat * khat;
  const scale = Math.abs(h[0][0]) + Math.abs(h[1][1]) + Math.abs(h[0][1]) + 1e-300;
  let mixed = quad(radial, angular);
  // Rounding in the change of basis must not couple modes that are exactly decoupled.
  if (Math.abs(mixed) < 1e-12 * scale) mixed = 0;
  const hrr = k2 + quad(radial, radial);
  const haa = k2 + quad(angular, angular);
  if (model.charge === null) {
    return [
      [hrr, mixed],
      [mixed, haa],
    ];
  }
  const m = model.charge * rho;
  return [
    [hrr, mixed, 0, 0, 0],
    [mixed, haa, khat * m, 0, 0],
    [0, khat * m, m * m, 0, 0],
    [0, 0, 0, k2 + m * m, 0],
    [0, 0, 0, 0, k2 + m * m],
  ];
}

/**
 * What a mode is:
 *  - higgs:       mostly a change in the size of the field (hat)
 *  - goldstone:   motion along the valley, when no gauge field couples to it
 *  - matter:      the field of the bowl, where there is no preferred direction
 *  - gauge:       a physical wave of the gauge field (with whatever part of
 *                 the angular field it has absorbed)
 *  - pure-gauge:  a gauge transformation; zero frequency, not physical
 *  - wilson-line: the uniform Aₓ of the symmetric phase; no restoring force
 *                 on a ring, and not a travelling wave
 */
export type ModeKind = 'higgs' | 'goldstone' | 'matter' | 'gauge' | 'pure-gauge' | 'wilson-line';

export interface ChainMode {
  /** Mode number: k = 2πn/sites. */
  n: number;
  /** |k| folded into [0, π]. */
  k: number;
  omega2: number;
  omega: number;
  kind: ModeKind;
}

/**
 * Every normal mode of the chain about its vacuum: 2·sites of them for a
 * global model, 5·sites for a gauged one. For each allowed momentum the
 * quadratic form `fluctuationBlock` is diagonalised numerically, and each
 * mode is classified from its eigenvector.
 */
export function fluctuationSpectrum(model: ChainModel): ChainMode[] {
  const { rho } = vacuumFrame(model.vacuum);
  const gauged = model.charge !== null;
  const e = model.charge ?? 0;
  const modes: ChainMode[] = [];
  for (let n = 0; n < model.sites; n++) {
    const khat = 2 * Math.sin((Math.PI * n) / model.sites);
    const kAbs = (2 * Math.PI * Math.min(n, model.sites - n)) / model.sites;
    const { values, vectors } = symmetricEigen(fluctuationBlock(model, khat));
    // The direction of an infinitesimal gauge transformation in this block.
    const g = [0, -e * rho, khat, 0, 0];
    const gNorm = Math.hypot(g[1], g[2]);
    values.forEach((omega2, i) => {
      const u = vectors[i];
      let kind: ModeKind;
      const alongGauge = gauged && gNorm > 1e-12 ? (u[1] * g[1] + u[2] * g[2]) / gNorm : 0;
      if (gauged && gNorm > 1e-12 && alongGauge * alongGauge > 0.999) kind = 'pure-gauge';
      else if (gauged && gNorm <= 1e-12 && u[2] * u[2] > 0.999) kind = 'wilson-line';
      else if (gauged && u[3] * u[3] + u[4] * u[4] > 0.5) kind = 'gauge';
      else if (rho === 0 && u[0] * u[0] + u[1] * u[1] > 0.5) kind = 'matter';
      else if (u[0] * u[0] > 0.5) kind = 'higgs';
      else kind = gauged && e * rho !== 0 ? 'gauge' : 'goldstone';
      modes.push({ n, k: kAbs, omega2, omega: Math.sqrt(Math.max(0, omega2)), kind });
    });
  }
  return modes;
}
