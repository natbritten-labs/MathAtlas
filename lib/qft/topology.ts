/**
 * Anomalies and topology, computed.
 *
 *  1. Compact U(1) gauge fields on a two-dimensional torus: plaquette angles,
 *     the geometric topological charge (an exact integer), constant-flux
 *     configurations, deformations, gauge transformations, Metropolis sampling
 *     and the exact distribution of the charge at any coupling and volume.
 *  2. Lattice Dirac Hamiltonians on a ring (naive and Wilson) in a background
 *     flux, and the flow of their levels through zero energy.
 *  3. The two-dimensional Wilson–Dirac operator, its Hermitian form
 *     H(m) = γ5 (D_W − m), and the spectral flow of H(m), which counts the
 *     topological charge. Includes a Hermitian eigen-solver that can be run in
 *     slices.
 *  4. Anomaly sums of a set of chiral fermions in exact rational arithmetic,
 *     the neutral pion's two-photon width and the neutron's dipole moment as a
 *     function of the theta angle.
 *
 * Natural units ħ = c = 1; lattice spacing 1.
 */
import { fft, integrate, type Rng } from './numerics';

// ───────────────────────── 1. U(1) on a torus ─────────────────────────

/**
 * Link angles of a U(1) gauge field on an L × L periodic lattice. The link
 * leaving site (x, y) in direction μ (0 = x, 1 = y) is theta[2 (x + L y) + μ].
 */
export interface GaugeField {
  L: number;
  theta: Float64Array;
}

export function makeGaugeField(L: number): GaugeField {
  return { L, theta: new Float64Array(2 * L * L) };
}

/** Reduce an angle to (−π, π]. */
export function wrapAngle(a: number): number {
  const w = a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
  return w <= -Math.PI ? w + 2 * Math.PI : w > Math.PI ? w - 2 * Math.PI : w;
}

/** The sum of link angles round the plaquette at (x, y), not reduced. */
function plaquetteSum(g: GaugeField, x: number, y: number): number {
  const { L, theta } = g;
  const xp = x + 1 === L ? 0 : x + 1;
  const yp = y + 1 === L ? 0 : y + 1;
  return theta[2 * (x + L * y)] + theta[2 * (xp + L * y) + 1] - theta[2 * (x + L * yp)] - theta[2 * (x + L * y) + 1];
}

/** Plaquette angles θ_p in (−π, π], indexed x + L y. */
export function plaquetteAngles(g: GaugeField): Float64Array {
  const { L } = g;
  const out = new Float64Array(L * L);
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) out[x + L * y] = wrapAngle(plaquetteSum(g, x, y));
  return out;
}

/**
 * The geometric topological charge Q = (1/2π) Σ θ_p. Every link enters two
 * plaquettes with opposite signs, so the unreduced sums cancel and the reduced
 * angles add up to a multiple of 2π: Q is an integer up to rounding error,
 * which is returned unrounded so that tests can see it.
 */
export function topologicalCharge(g: GaugeField): number {
  const p = plaquetteAngles(g);
  let s = 0;
  for (let i = 0; i < p.length; i++) s += p[i];
  return s / (2 * Math.PI);
}

/** The charge as an integer. */
export function integerCharge(g: GaugeField): number {
  return Math.round(topologicalCharge(g)) || 0;
}

/** The largest |θ_p|. The charge can change only when this reaches π. */
export function maxPlaquetteAngle(g: GaugeField): number {
  const p = plaquetteAngles(g);
  let m = 0;
  for (let i = 0; i < p.length; i++) m = Math.max(m, Math.abs(p[i]));
  return m;
}

/**
 * Stability bound. If every link angle moves by at most δ, no plaquette angle
 * moves by more than 4δ; so the charge cannot change if max |θ_p| + 4δ < π.
 * Returns the largest such δ for this configuration.
 */
export function safeLinkChange(g: GaugeField): number {
  return Math.max(0, (Math.PI - maxPlaquetteAngle(g)) / 4);
}

/**
 * The smooth configuration of charge n: every plaquette angle equal to
 * 2πn/L². The links in the x direction are −F y; the links in the y direction
 * vanish except on the top row, where the twist θ_y(x, L−1) = F L x closes the
 * torus.
 */
export function uniformFlux(L: number, n: number): GaugeField {
  const g = makeGaugeField(L);
  const F = (2 * Math.PI * n) / (L * L);
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      g.theta[2 * (x + L * y)] = -F * y;
      g.theta[2 * (x + L * y) + 1] = y === L - 1 ? F * L * x : 0;
    }
  }
  return g;
}

/**
 * A slowly varying random change of the link angles, built from the longest
 * waves on the torus and scaled so that the largest change it makes to any
 * plaquette angle is 1 radian per unit amplitude.
 */
export function smoothDeformation(L: number, rng: Rng): Float64Array {
  const d = new Float64Array(2 * L * L);
  const waves: [number, number][] = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ];
  for (let mu = 0; mu < 2; mu++) {
    for (const [kx, ky] of waves) {
      const amplitude = rng.gaussian();
      const phase = 2 * Math.PI * rng.uniform();
      for (let y = 0; y < L; y++) {
        for (let x = 0; x < L; x++) {
          d[2 * (x + L * y) + mu] += amplitude * Math.cos((2 * Math.PI * (kx * x + ky * y)) / L + phase);
        }
      }
    }
  }
  let curl = 0;
  const probe: GaugeField = { L, theta: d };
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) curl = Math.max(curl, Math.abs(plaquetteSum(probe, x, y)));
  if (curl > 0) for (let i = 0; i < d.length; i++) d[i] /= curl;
  return d;
}

/** Independent changes of every link, uniform in [−1, 1] per unit amplitude. */
export function roughDeformation(L: number, rng: Rng): Float64Array {
  const d = new Float64Array(2 * L * L);
  for (let i = 0; i < d.length; i++) d[i] = 2 * rng.uniform() - 1;
  return d;
}

/** The field with `amplitude` × `deformation` added to its link angles. */
export function deform(g: GaugeField, deformation: Float64Array, amplitude: number): GaugeField {
  const theta = new Float64Array(g.theta.length);
  for (let i = 0; i < theta.length; i++) theta[i] = g.theta[i] + amplitude * deformation[i];
  return { L: g.L, theta };
}

/**
 * A gauge transformation: θ_μ(x) → θ_μ(x) + α(x) − α(x + μ). Every plaquette
 * angle, and so the charge, is left exactly as it was.
 */
export function gaugeTransform(g: GaugeField, alpha: ArrayLike<number>): GaugeField {
  const { L } = g;
  const theta = new Float64Array(g.theta.length);
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const i = x + L * y;
      const ix = (x + 1 === L ? 0 : x + 1) + L * y;
      const iy = x + L * (y + 1 === L ? 0 : y + 1);
      theta[2 * i] = g.theta[2 * i] + alpha[i] - alpha[ix];
      theta[2 * i + 1] = g.theta[2 * i + 1] + alpha[i] - alpha[iy];
    }
  }
  return { L, theta };
}

/** A gauge function α(x) with an independent uniform angle at every site. */
export function randomGaugeFunction(L: number, rng: Rng): Float64Array {
  const alpha = new Float64Array(L * L);
  for (let i = 0; i < alpha.length; i++) alpha[i] = Math.PI * (2 * rng.uniform() - 1);
  return alpha;
}

/** The Wilson action S = −β Σ cos θ_p, divided by the number of plaquettes. */
export function meanPlaquette(g: GaugeField): number {
  const p = plaquetteAngles(g);
  let s = 0;
  for (let i = 0; i < p.length; i++) s += Math.cos(p[i]);
  return s / p.length;
}

/** The step size used for Metropolis proposals at coupling β. */
export function metropolisStep(beta: number): number {
  return Math.min(Math.PI, 2.4 / Math.sqrt(beta));
}

/**
 * One Metropolis sweep of every link with weight e^(β Σ cos θ_p). Each link
 * borders two plaquettes. Returns the fraction of proposals accepted.
 */
export function metropolisSweepU1(g: GaugeField, beta: number, rng: Rng, step = metropolisStep(beta)): number {
  const { L, theta } = g;
  let accepted = 0;
  for (let y = 0; y < L; y++) {
    const ym = y === 0 ? L - 1 : y - 1;
    for (let x = 0; x < L; x++) {
      const xm = x === 0 ? L - 1 : x - 1;
      for (let mu = 0; mu < 2; mu++) {
        // The link enters the plaquette at (x, y) with one sign and its
        // neighbour (below for an x link, to the left for a y link) with the other.
        const a = plaquetteSum(g, x, y);
        const b = mu === 0 ? plaquetteSum(g, x, ym) : plaquetteSum(g, xm, y);
        const change = step * (2 * rng.uniform() - 1);
        const s = mu === 0 ? change : -change;
        const dS = -beta * (Math.cos(a + s) + Math.cos(b - s) - Math.cos(a) - Math.cos(b));
        if (dS <= 0 || rng.uniform() < Math.exp(-dS)) {
          theta[2 * (x + L * y) + mu] += change;
          accepted++;
        }
      }
    }
  }
  return accepted / (2 * L * L);
}

/**
 * The topological susceptibility ⟨Q²⟩/V in infinite volume. In two dimensions
 * the plaquette angles are independent apart from one global constraint, each
 * with weight e^(β cos θ) on (−π, π], so χ = ⟨θ²⟩/(4π²) for one plaquette.
 */
export function plaquetteSusceptibility(beta: number): number {
  const w = (t: number) => Math.exp(beta * (Math.cos(t) - 1));
  return integrate((t) => t * t * w(t), -Math.PI, Math.PI, 2000) / (4 * Math.PI * Math.PI * integrate(w, -Math.PI, Math.PI, 2000));
}

/** Characteristic function ⟨cos kθ⟩ of one plaquette angle; at integer k it is I_k(β)/I_0(β). */
export function plaquetteCharacteristic(beta: number, k: number): number {
  const w = (t: number) => Math.exp(beta * (Math.cos(t) - 1));
  return integrate((t) => w(t) * Math.cos(k * t), 0, Math.PI, 240) / integrate(w, 0, Math.PI, 240);
}

export interface ChargeDistribution {
  /** Charges run from −qMax to qMax. */
  qMax: number;
  /** probability[q + qMax]. */
  probability: number[];
  /** Σ_Q of the unnormalised weights, which equals Σ_k (I_k(β)/I_0(β))^V. */
  weightSum: number;
  /** ⟨Q²⟩. */
  meanSquare: number;
  /** ⟨Q²⟩ / V. */
  susceptibility: number;
}

/**
 * The exact distribution of Q on a torus of V plaquettes at coupling β. The V
 * plaquette angles are independent with weight e^(β cos θ), conditioned on
 * their sum being a multiple of 2π; so P(Q) is proportional to the density of
 * the sum at 2πQ, the Fourier integral ∫ dk φ(k)^V cos(2πkQ) with φ the
 * characteristic function of one plaquette.
 */
export function chargeDistribution(beta: number, V: number): ChargeDistribution {
  const sigma = Math.sqrt(V * plaquetteSusceptibility(beta));
  const qMax = Math.min(48, Math.max(3, Math.ceil(7 * sigma) + 1));
  const K = 6;
  const steps = 2400; // even, for Simpson
  const h = K / steps;
  // φ(k) by Simpson's rule on [0, π], with the weights tabulated once.
  const nodes = 240;
  const dt = Math.PI / nodes;
  const weight = new Float64Array(nodes + 1);
  let norm = 0;
  for (let i = 0; i <= nodes; i++) {
    const c = i === 0 || i === nodes ? 1 : i % 2 === 1 ? 4 : 2;
    weight[i] = c * Math.exp(beta * (Math.cos(i * dt) - 1));
    norm += weight[i];
  }
  const power = new Float64Array(steps + 1);
  for (let i = 0; i <= steps; i++) {
    const k = i * h;
    let s = 0;
    for (let j = 0; j <= nodes; j++) s += weight[j] * Math.cos(k * j * dt);
    power[i] = (s / norm) ** V;
  }
  const weights: number[] = [];
  for (let q = -qMax; q <= qMax; q++) {
    let s = 0;
    for (let i = 0; i <= steps; i++) {
      const c = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2;
      s += c * power[i] * Math.cos(2 * Math.PI * i * h * q);
    }
    // ∫ over all k is twice the integral over k ≥ 0.
    weights.push(Math.max(0, (2 * s * h) / 3));
  }
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const probability = weights.map((w) => w / weightSum);
  let meanSquare = 0;
  probability.forEach((p, i) => {
    meanSquare += p * (i - qMax) ** 2;
  });
  return { qMax, probability, weightSum, meanSquare, susceptibility: meanSquare / V };
}

export interface Autocorrelation {
  /** Integrated autocorrelation time in units of one measurement; 0.5 means independent samples. */
  tau: number;
  /** Its statistical error (Madras–Sokal estimate). */
  error: number;
  /** False if the series is constant or the time is too long to measure from a series this short. */
  measurable: boolean;
}

/**
 * Integrated autocorrelation time of a long series, with the self-consistent
 * window (stop at lag 6τ), using a fast Fourier transform for the correlations.
 * If the window would exceed a tenth of the series the result is only a lower
 * bound and `measurable` is false.
 */
export function integratedAutocorrelation(xs: ArrayLike<number>): Autocorrelation {
  const n = xs.length;
  if (n < 20) return { tau: NaN, error: NaN, measurable: false };
  let m = 0;
  for (let i = 0; i < n; i++) m += xs[i];
  m /= n;
  let size = 1;
  while (size < 2 * n) size *= 2;
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let i = 0; i < n; i++) re[i] = xs[i] - m;
  fft(re, im);
  for (let i = 0; i < size; i++) {
    re[i] = re[i] * re[i] + im[i] * im[i];
    im[i] = 0;
  }
  fft(re, im, true);
  const c0 = re[0] / n;
  if (!(c0 > 1e-300)) return { tau: NaN, error: NaN, measurable: false };
  let tau = 0.5;
  let window = 0;
  const limit = Math.floor(n / 10);
  for (let lag = 1; lag <= limit; lag++) {
    tau += re[lag] / (n - lag) / c0;
    window = lag;
    if (lag >= 6 * tau) {
      tau = Math.max(tau, 0.5);
      return { tau, error: tau * Math.sqrt((4 * window + 2) / n), measurable: true };
    }
  }
  tau = Math.max(tau, 0.5);
  return { tau, error: tau * Math.sqrt((4 * window + 2) / n), measurable: false };
}

// ───────────────────────── 2. Fermions on a ring ─────────────────────────

export type RingFermion = 'naive' | 'wilson';

export interface RingLevel {
  /** Momentum label: k = 2π (j + ½ + flux)/N, with j from −N/2 to N/2 − 1 at zero flux. */
  j: number;
  /** Which of the two branches: +1 or −1. */
  branch: 1 | -1;
  k: number;
  energy: number;
  /** ⟨σ_z⟩ in the eigenstate: +1 is a pure right-mover component, −1 a pure left-mover. */
  chirality: number;
}

/**
 * One level of the ring, followed smoothly as the flux changes. The lattice
 * Hamiltonian is H(k) = σ_z sin k + r σ_x (1 − cos k); naive fermions are
 * r = 0. Branches are labelled so that each is a smooth function of k:
 *   naive:   E = ± sin k, chirality ±1 exactly (σ_z commutes with H);
 *   Wilson:  E = ± 2 sin(k/2) √(cos²(k/2) + r² sin²(k/2)), which equals ± sin k
 *            near k = 0 and ± 2r at k = π.
 * The ring has antiperiodic boundary conditions, so no level sits at zero
 * energy when the flux is a whole number.
 */
export function ringLevel(N: number, flux: number, kind: RingFermion, r: number, j: number, branch: 1 | -1): RingLevel {
  const k = (2 * Math.PI * (j + 0.5 + flux)) / N;
  if (kind === 'naive') return { j, branch, k, energy: branch * Math.sin(k), chirality: branch };
  const s = Math.sin(k / 2);
  const c = Math.cos(k / 2);
  const root = Math.sqrt(c * c + r * r * s * s);
  return { j, branch, k, energy: branch * 2 * s * root, chirality: (branch * c) / root };
}

/** All 2N levels of the ring at a given flux (in flux quanta). N must be even. */
export function ringLevels(N: number, flux: number, kind: RingFermion, r = 1): RingLevel[] {
  const out: RingLevel[] = [];
  for (let j = -N / 2; j < N / 2; j++) {
    out.push(ringLevel(N, flux, kind, r, j, 1));
    out.push(ringLevel(N, flux, kind, r, j, -1));
  }
  return out;
}

/**
 * The same Hamiltonian as a 2N × 2N Hermitian matrix in position space,
 *   H = Σ_x [ −(i/2) ψ†_x σ_z U ψ_{x+1} − (r/2) ψ†_x σ_x U ψ_{x+1} + h.c. ] + r Σ_x ψ†_x σ_x ψ_x,
 * with the whole phase 2π (flux + ½) placed on the one link that closes the
 * ring. Returned as real and imaginary parts, for `hermitianEigenvalues`.
 */
export function ringHamiltonian(N: number, flux: number, kind: RingFermion, r = 1): { re: number[][]; im: number[][] } {
  const w = kind === 'naive' ? 0 : r;
  const n = 2 * N;
  const re = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const im = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const add = (a: number, b: number, x: number, y: number) => {
    // entry (a, b) += x + i y, and its Hermitian conjugate
    re[a][b] += x;
    im[a][b] += y;
    re[b][a] += x;
    im[b][a] -= y;
  };
  for (let x = 0; x < N; x++) {
    const next = (x + 1) % N;
    const phase = x === N - 1 ? 2 * Math.PI * (flux + 0.5) : 0;
    const c = Math.cos(phase);
    const s = Math.sin(phase);
    // −(i/2) σ_z U: (−i/2)(c + i s) = s/2 − i c/2 on the up component, the negative on the down one.
    add(2 * x, 2 * next, s / 2, -c / 2);
    add(2 * x + 1, 2 * next + 1, -s / 2, c / 2);
    // −(r/2) σ_x U
    add(2 * x, 2 * next + 1, (-w * c) / 2, (-w * s) / 2);
    add(2 * x + 1, 2 * next, (-w * c) / 2, (-w * s) / 2);
    // r σ_x on site (added once: `add` supplies the conjugate entry)
    add(2 * x, 2 * x + 1, w, 0);
  }
  return { re, im };
}

export interface RingCounts {
  /** Net right-movers: particles minus holes among levels of positive chirality. */
  right: number;
  /** Net left-movers, likewise for negative chirality. */
  left: number;
  /** The part of right − left carried by levels near k = 0. */
  chiralNearZero: number;
  /** The part of right − left carried by levels near k = π: the doubler. */
  chiralNearPi: number;
}

/** Whether a level is filled: the state starts as the filled Dirac sea at zero flux and is carried along adiabatically. */
export function ringFilled(N: number, kind: RingFermion, r: number, j: number, branch: 1 | -1): boolean {
  return ringLevel(N, 0, kind, r, j, branch).energy < 0;
}

/**
 * Particles and holes at flux Φ, counted against the Dirac sea, for the state
 * that was the filled sea at Φ = 0. A filled level above zero energy is a
 * particle (+1); an empty level below zero is a hole (−1).
 */
export function ringCounts(N: number, flux: number, kind: RingFermion, r = 1): RingCounts {
  const counts: RingCounts = { right: 0, left: 0, chiralNearZero: 0, chiralNearPi: 0 };
  for (let j = -N / 2; j < N / 2; j++) {
    for (const branch of [1, -1] as const) {
      const now = ringLevel(N, flux, kind, r, j, branch);
      const filled = ringFilled(N, kind, r, j, branch);
      const n = filled && now.energy > 0 ? 1 : !filled && now.energy < 0 ? -1 : 0;
      if (n === 0) continue;
      const rightHanded = now.chirality > 0;
      if (rightHanded) counts.right += n;
      else counts.left += n;
      const nearZero = Math.cos(now.k) > 0;
      if (nearZero) counts.chiralNearZero += rightHanded ? n : -n;
      else counts.chiralNearPi += rightHanded ? n : -n;
    }
  }
  return counts;
}

// ───────────────────── 3. The Wilson–Dirac operator in 2D ─────────────────────

/** A dense complex matrix, row-major. */
export interface ComplexMatrix {
  n: number;
  re: Float64Array;
  im: Float64Array;
}

/**
 * The Wilson–Dirac operator minus a mass, D_W − m, on a U(1) background:
 *   (D_W ψ)(x) = 2 ψ(x) − ½ Σ_μ [ (1 − γ_μ) U_μ(x) ψ(x + μ) + (1 + γ_μ) U_μ(x − μ)* ψ(x − μ) ],
 * with γ_1 = σ_x, γ_2 = σ_y and γ5 = σ_z. Index 2 (x + L y) + spin. It obeys
 * γ5 D γ5 = D† (γ5-Hermiticity).
 */
export function wilsonDirac(g: GaugeField, m: number): ComplexMatrix {
  const { L, theta } = g;
  const n = 2 * L * L;
  const re = new Float64Array(n * n);
  const im = new Float64Array(n * n);
  const add = (row: number, col: number, x: number, y: number) => {
    re[row * n + col] += x;
    im[row * n + col] += y;
  };
  // (1 ∓ γ_μ)/2 as [a][b] entries (re, im), for μ = 0 (σ_x) and μ = 1 (σ_y).
  const projector = (mu: number, sign: number): [number, number][][] =>
    mu === 0
      ? [
          [
            [0.5, 0],
            [sign * 0.5, 0],
          ],
          [
            [sign * 0.5, 0],
            [0.5, 0],
          ],
        ]
      : [
          [
            [0.5, 0],
            [0, -sign * 0.5],
          ],
          [
            [0, sign * 0.5],
            [0.5, 0],
          ],
        ];
  for (let y = 0; y < L; y++) {
    for (let x = 0; x < L; x++) {
      const i = x + L * y;
      add(2 * i, 2 * i, 2 - m, 0);
      add(2 * i + 1, 2 * i + 1, 2 - m, 0);
      for (let mu = 0; mu < 2; mu++) {
        const forward = mu === 0 ? ((x + 1) % L) + L * y : x + L * ((y + 1) % L);
        const backward = mu === 0 ? ((x + L - 1) % L) + L * y : x + L * ((y + L - 1) % L);
        const uf = theta[2 * i + mu];
        const ub = -theta[2 * backward + mu];
        const pf = projector(mu, -1);
        const pb = projector(mu, 1);
        for (let a = 0; a < 2; a++) {
          for (let b = 0; b < 2; b++) {
            // −P × e^{iφ}
            const [fr, fi] = pf[a][b];
            add(2 * i + a, 2 * forward + b, -(fr * Math.cos(uf) - fi * Math.sin(uf)), -(fr * Math.sin(uf) + fi * Math.cos(uf)));
            const [br, bi] = pb[a][b];
            add(2 * i + a, 2 * backward + b, -(br * Math.cos(ub) - bi * Math.sin(ub)), -(br * Math.sin(ub) + bi * Math.cos(ub)));
          }
        }
      }
    }
  }
  return { n, re, im };
}

/** The Hermitian Wilson–Dirac operator H(m) = γ5 (D_W − m). */
export function hermitianWilsonDirac(g: GaugeField, m: number): ComplexMatrix {
  const d = wilsonDirac(g, m);
  const { n, re, im } = d;
  for (let row = 1; row < n; row += 2) {
    for (let col = 0; col < n; col++) {
      re[row * n + col] = -re[row * n + col];
      im[row * n + col] = -im[row * n + col];
    }
  }
  return d;
}

/** The largest |H − H†| entry: zero for a Hermitian matrix. */
export function hermiticityDefect(a: ComplexMatrix): number {
  const { n, re, im } = a;
  let worst = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      worst = Math.max(worst, Math.abs(re[i * n + j] - re[j * n + i]), Math.abs(im[i * n + j] + im[j * n + i]));
    }
  }
  return worst;
}

/** A real symmetric tridiagonal matrix: diagonal d, off-diagonal e (length n − 1). */
export interface Tridiagonal {
  d: Float64Array;
  e: Float64Array;
}

/**
 * Reduce a Hermitian matrix to a real symmetric tridiagonal one with the same
 * eigenvalues, by Householder reflections. The matrix is overwritten. This is
 * a generator that yields after every column, so a caller can spread the
 * O(n³) work over animation frames; its return value is the result.
 */
export function* tridiagonaliseSteps(a: ComplexMatrix): Generator<number, Tridiagonal, void> {
  const { n, re, im } = a;
  const d = new Float64Array(n);
  const e = new Float64Array(Math.max(0, n - 1));
  const vr = new Float64Array(n);
  const vi = new Float64Array(n);
  const pr = new Float64Array(n);
  const pi = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    d[k] = re[k * n + k];
    if (k >= n - 1) break;
    let norm2 = 0;
    for (let i = k + 1; i < n; i++) {
      vr[i] = re[i * n + k];
      vi[i] = im[i * n + k];
      norm2 += vr[i] * vr[i] + vi[i] * vi[i];
    }
    const norm = Math.sqrt(norm2);
    e[k] = norm;
    if (k === n - 2 || norm < 1e-300) continue;
    // v = x + phase(x_0) ‖x‖ e_1, normalised.
    const x0 = Math.hypot(vr[k + 1], vi[k + 1]);
    const phr = x0 > 0 ? vr[k + 1] / x0 : 1;
    const phi = x0 > 0 ? vi[k + 1] / x0 : 0;
    vr[k + 1] += phr * norm;
    vi[k + 1] += phi * norm;
    const vnorm = Math.sqrt(2 * norm * (norm + x0));
    for (let i = k + 1; i < n; i++) {
      vr[i] /= vnorm;
      vi[i] /= vnorm;
    }
    // p = A v on the trailing block; K = v† p.
    let K = 0;
    for (let i = k + 1; i < n; i++) {
      let sr = 0;
      let si = 0;
      const row = i * n;
      for (let j = k + 1; j < n; j++) {
        const ar = re[row + j];
        const ai = im[row + j];
        sr += ar * vr[j] - ai * vi[j];
        si += ar * vi[j] + ai * vr[j];
      }
      pr[i] = sr;
      pi[i] = si;
      K += vr[i] * sr + vi[i] * si;
    }
    // w = p − K v;  A ← A − 2 v w† − 2 w v†.
    for (let i = k + 1; i < n; i++) {
      pr[i] -= K * vr[i];
      pi[i] -= K * vi[i];
    }
    for (let i = k + 1; i < n; i++) {
      const row = i * n;
      const vir = vr[i];
      const vii = vi[i];
      const wir = pr[i];
      const wii = pi[i];
      for (let j = k + 1; j < n; j++) {
        // v_i conj(w_j) + w_i conj(v_j)
        re[row + j] -= 2 * (vir * pr[j] + vii * pi[j] + wir * vr[j] + wii * vi[j]);
        im[row + j] -= 2 * (vii * pr[j] - vir * pi[j] + wii * vr[j] - wir * vi[j]);
      }
    }
    yield k;
  }
  return { d, e };
}

/** Run the reduction to completion in one go. */
export function tridiagonalise(a: ComplexMatrix): Tridiagonal {
  const steps = tridiagonaliseSteps(a);
  for (;;) {
    const next = steps.next();
    if (next.done) return next.value;
  }
}

/** The number of eigenvalues of a symmetric tridiagonal matrix below x (a Sturm count). */
export function countBelow(t: Tridiagonal, x: number): number {
  const { d, e } = t;
  let count = 0;
  let q = d[0] - x;
  if (q < 0) count++;
  for (let i = 1; i < d.length; i++) {
    if (q === 0) q = 1e-300;
    q = d[i] - x - (e[i - 1] * e[i - 1]) / q;
    if (q < 0) count++;
  }
  return count;
}

/** The eigenvalue of index `index` (0 = lowest), by bisection on the Sturm count. */
export function tridiagonalEigenvalue(t: Tridiagonal, index: number): number {
  const { d, e } = t;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < d.length; i++) {
    const radius = (i > 0 ? Math.abs(e[i - 1]) : 0) + (i < d.length - 1 ? Math.abs(e[i]) : 0);
    lo = Math.min(lo, d[i] - radius);
    hi = Math.max(hi, d[i] + radius);
  }
  for (let it = 0; it < 60; it++) {
    const mid = 0.5 * (lo + hi);
    if (countBelow(t, mid) > index) hi = mid;
    else lo = mid;
  }
  return 0.5 * (lo + hi);
}

export interface FlowSlice {
  m: number;
  /** The number of negative eigenvalues of H(m). */
  negative: number;
  /** Eigenvalues of index n/2 − window … n/2 + window − 1, where n is the matrix size. */
  central: number[];
}

/** What a tridiagonalised H(m) says: its count of negative eigenvalues and the eigenvalues in the middle of its spectrum. */
export function flowSlice(t: Tridiagonal, m: number, window: number): FlowSlice {
  const half = t.d.length / 2;
  const central: number[] = [];
  for (let i = half - window; i < half + window; i++) {
    central.push(i >= 0 && i < t.d.length ? tridiagonalEigenvalue(t, i) : NaN);
  }
  return { m, negative: countBelow(t, 0), central };
}

/** The mass where the flow is started: below zero, where H(m) has exactly as many negative as positive eigenvalues. */
export const FLOW_START = -0.4;
/** The masses at which the flow is read off; a smooth field gives the same count at all of them. */
export const FLOW_CHECKS = [0.6, 0.9, 1.2];

/** The number of negative eigenvalues of H(m) on this background. */
export function negativeCount(g: GaugeField, m: number): number {
  return countBelow(tridiagonalise(hermitianWilsonDirac(g, m)), 0);
}

export interface SpectralFlow {
  /** Net eigenvalues crossing zero between FLOW_START and each of FLOW_CHECKS, signed so that it equals Q for a smooth field. */
  counts: number[];
  /** True if the counts disagree: the answer depends on where the flow is stopped. */
  ambiguous: boolean;
}

/** Turn counts of negative eigenvalues into a spectral flow. Sign convention: see `spectralFlow`. */
export function flowFromCounts(start: number, checks: number[]): SpectralFlow {
  const counts = checks.map((c) => start - c);
  return { counts, ambiguous: counts.some((c) => c !== counts[0]) };
}

/**
 * The spectral flow of H(m) = γ5 (D_W − m) as m rises from FLOW_START through
 * the FLOW_CHECKS: (eigenvalues crossing zero upwards) − (crossing downwards),
 * which is the fall in the number of negative eigenvalues. With γ5 = σ_z and
 * the conventions of `wilsonDirac` and `topologicalCharge`, this equals +Q for
 * a smooth field (checked in the tests).
 */
export function spectralFlow(g: GaugeField): SpectralFlow {
  return flowFromCounts(
    negativeCount(g, FLOW_START),
    FLOW_CHECKS.map((m) => negativeCount(g, m)),
  );
}

// ───────────────────────── 4. Anomaly arithmetic ─────────────────────────

/** An exact rational number in lowest terms, with a positive denominator. */
export interface Fraction {
  n: number;
  d: number;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function frac(n: number, d = 1): Fraction {
  const s = d < 0 ? -1 : 1;
  const g = gcd(n, d);
  return { n: (s * n) / g, d: (s * d) / g };
}

export const fadd = (a: Fraction, b: Fraction): Fraction => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const fmul = (a: Fraction, b: Fraction): Fraction => frac(a.n * b.n, a.d * b.d);
export const fscale = (a: Fraction, k: number): Fraction => frac(a.n * k, a.d);
export const fvalue = (a: Fraction): number => a.n / a.d;
export const fisZero = (a: Fraction): boolean => a.n === 0;

/** "−1/3", "2", "0", with a true minus sign. */
export function formatFraction(a: Fraction): string {
  const body = a.d === 1 ? String(Math.abs(a.n)) : `${Math.abs(a.n)}/${a.d}`;
  return (a.n < 0 ? '−' : '') + body;
}

export type MultipletId = 'Q' | 'u' | 'd' | 'L' | 'e';

/** A multiplet of chiral fermions: its handedness, how many colours and weak components it has, and its hypercharge. */
export interface ChiralMultiplet {
  id: MultipletId;
  name: string;
  handed: 'left' | 'right';
  coloured: boolean;
  /** 2 for a weak doublet, 1 for a singlet. */
  weak: 1 | 2;
  hypercharge: Fraction;
}

/** One generation of the Standard Model (no right-handed neutrino), with hypercharge normalised so that Q = T_3 + Y. */
export function standardModelGeneration(): ChiralMultiplet[] {
  return [
    { id: 'Q', name: 'left-handed quark doublet', handed: 'left', coloured: true, weak: 2, hypercharge: frac(1, 6) },
    { id: 'u', name: 'right-handed up quark', handed: 'right', coloured: true, weak: 1, hypercharge: frac(2, 3) },
    { id: 'd', name: 'right-handed down quark', handed: 'right', coloured: true, weak: 1, hypercharge: frac(-1, 3) },
    { id: 'L', name: 'left-handed lepton doublet', handed: 'left', coloured: false, weak: 2, hypercharge: frac(-1, 2) },
    { id: 'e', name: 'right-handed electron', handed: 'right', coloured: false, weak: 1, hypercharge: frac(-1) },
  ];
}

export interface AnomalySums {
  /** SU(3)² U(1): Σ over coloured fields of (weak components) × Y, left minus right. */
  colour: Fraction;
  /** SU(2)² U(1): Σ over doublets of (colours) × Y. */
  weak: Fraction;
  /** U(1)³: Σ over every component of Y³, left minus right. */
  cubic: Fraction;
  /** Gravity² U(1): Σ over every component of Y, left minus right. */
  gravitational: Fraction;
}

/**
 * The four anomaly sums that involve hypercharge, for `colours` colours. A
 * right-handed field counts with a minus sign. The two with non-abelian
 * factors are in units of the Dynkin index ½ of the fundamental representation.
 */
export function anomalySums(fields: ChiralMultiplet[], colours: number): AnomalySums {
  let colour = frac(0);
  let weak = frac(0);
  let cubic = frac(0);
  let gravitational = frac(0);
  for (const f of fields) {
    const sign = f.handed === 'left' ? 1 : -1;
    const nc = f.coloured ? colours : 1;
    const y = f.hypercharge;
    if (f.coloured) colour = fadd(colour, fscale(y, sign * f.weak));
    if (f.weak === 2) weak = fadd(weak, fscale(y, sign * nc));
    cubic = fadd(cubic, fscale(fmul(y, fmul(y, y)), sign * nc * f.weak));
    gravitational = fadd(gravitational, fscale(y, sign * nc * f.weak));
  }
  return { colour, weak, cubic, gravitational };
}

/** The number of weak doublets, counting colours. Witten's global SU(2) anomaly (1982) requires it to be even. */
export function doubletCount(fields: ChiralMultiplet[], colours: number): number {
  return fields.reduce((s, f) => s + (f.weak === 2 ? (f.coloured ? colours : 1) : 0), 0);
}

/**
 * The hypercharges that cancel all four anomalies with `colours` colours,
 * assuming every fermion gets its mass from one Higgs doublet of hypercharge ½
 * (so Y_u = Y_Q + ½, Y_d = Y_Q − ½, Y_e = Y_L − ½): the solution is unique,
 * Y_Q = 1/(2 N_c), Y_L = −½.
 */
export function solveHypercharges(colours: number): ChiralMultiplet[] {
  const yQ = frac(1, 2 * colours);
  const values: Record<MultipletId, Fraction> = {
    Q: yQ,
    u: fadd(yQ, frac(1, 2)),
    d: fadd(yQ, frac(-1, 2)),
    L: frac(-1, 2),
    e: frac(-1),
  };
  return standardModelGeneration().map((f) => ({ ...f, hypercharge: values[f.id] }));
}

/**
 * Electric charges that follow from the hypercharges: the right-handed up and
 * down quarks and electron (Q = Y for a weak singlet), and the lightest
 * charged baryon, made of (N_c + 1)/2 up quarks and (N_c − 1)/2 down quarks
 * when N_c is odd (null when it is even).
 */
export function electricCharges(fields: ChiralMultiplet[], colours: number) {
  const y = (id: MultipletId) => fields.find((f) => f.id === id)!.hypercharge;
  const up = y('u');
  const down = y('d');
  const electron = y('e');
  const proton = colours % 2 === 1 ? fadd(fscale(up, (colours + 1) / 2), fscale(down, (colours - 1) / 2)) : null;
  return { up, down, electron, proton, hydrogen: proton ? fadd(proton, electron) : null };
}

// ───────────────────────── The pion and the neutron ─────────────────────────

/** Fine-structure constant (CODATA 2018). */
const ALPHA = 1 / 137.035999084;
/** Neutral pion mass, MeV. */
export const PION_MASS_MEV = 134.9768;
/** Pion decay constant, MeV, in the convention where it is about 92 MeV. */
export const PION_DECAY_CONSTANT_MEV = 92.3;
/** ħ in eV s. */
const HBAR_EV_S = 6.582119569e-16;
/** Measured π⁰ → γγ width, eV: the PrimEx result of 2020, 7.802 ± 0.052 (stat) ± 0.105 (syst). */
export const PION_WIDTH_MEASURED_EV = { value: 7.802, error: 0.117 };

/**
 * The anomaly's prediction for the width of π⁰ → γγ, in eV:
 *   Γ = α² m³ [N_c (Q_u² − Q_d²)]² / (64 π³ f²).
 * With Q_u = 2/3 and Q_d = −1/3 the bracket is N_c/3, which gives the usual
 * α² m³ N_c² / (576 π³ f²).
 */
export function pionTwoPhotonWidth(colours: number, upCharge = 2 / 3, downCharge = -1 / 3): number {
  const amplitude = colours * (upCharge * upCharge - downCharge * downCharge);
  const mev =
    (ALPHA * ALPHA * PION_MASS_MEV ** 3 * amplitude * amplitude) / (64 * Math.PI ** 3 * PION_DECAY_CONSTANT_MEV ** 2);
  return mev * 1e6;
}

/** The fraction of neutral pions that decay to two photons (Particle Data Group); nearly all the rest go to e⁺e⁻γ. */
const PION_TWO_PHOTON_FRACTION = 0.98823;

/** The pion lifetime in seconds implied by a two-photon width: τ = ħ × (two-photon fraction) / Γ. */
export function pionLifetimeSeconds(twoPhotonWidthEv: number): number {
  return (HBAR_EV_S * PION_TWO_PHOTON_FRACTION) / twoPhotonWidthEv;
}

/** Rough size of the neutron's electric dipole moment per unit θ, in e cm (estimates vary by a factor of a few). */
export const NEUTRON_EDM_PER_THETA = 1e-16;
/** Measured bound on |d_n|, e cm, 90% confidence (Abel and colleagues, 2020). */
export const NEUTRON_EDM_BOUND = 1.8e-26;

export function neutronEdm(theta: number): number {
  return NEUTRON_EDM_PER_THETA * Math.abs(theta);
}

/** The largest |θ| the measured bound allows, given the rough estimate above. */
export function thetaBound(): number {
  return NEUTRON_EDM_BOUND / NEUTRON_EDM_PER_THETA;
}
