/**
 * The renormalisation group, as things to compute.
 *
 *  - A two-dimensional Ising model with Wolff cluster updates, majority-rule
 *    block spins, and Onsager's exact critical temperature, magnetisation and
 *    energy to check the simulation against.
 *  - Two renormalisation maps in one coupling K = J/T: the exact decimation of
 *    the one-dimensional chain and the Migdal–Kadanoff approximation for the
 *    plane, with fixed points and exponents.
 *  - The one-loop flow of φ⁴ theory in d = 4 − ε dimensions in the plane of
 *    the mass parameter r and the coupling u, with its Gaussian and
 *    Wilson–Fisher fixed points.
 *  - One-loop running of the Standard Model's three gauge couplings, of the
 *    strong coupling for any number of quark flavours, and of the
 *    electromagnetic coupling from the charged leptons alone.
 *
 * Natural units ħ = c = 1; lattice units for the Ising model, with the
 * coupling J = 1 and Boltzmann's constant 1, so temperatures are in units of J.
 */
import type { Rng } from './numerics';

/* ------------------------------------------------------------------ */
/* The two-dimensional Ising model                                     */
/* ------------------------------------------------------------------ */

/** Onsager's critical temperature of the square-lattice Ising model, 2/ln(1 + √2) ≈ 2.269. */
export const ISING_TC = 2 / Math.log(1 + Math.SQRT2);

/** An n × n lattice of spins ±1, stored row-major (index = x + n·y). */
export function makeSpins(n: number, rng?: Rng): Int8Array {
  const spins = new Int8Array(n * n);
  for (let i = 0; i < spins.length; i++) spins[i] = rng && rng.uniform() < 0.5 ? -1 : 1;
  return spins;
}

/**
 * One Wolff cluster update at temperature T on a periodic n × n lattice: grow
 * a cluster of aligned spins from a random seed, adding each aligned
 * neighbour with probability 1 − e^(−2/T), and flip it. `stack` is scratch
 * space of length n². Returns the number of spins flipped.
 */
function wolffUpdate(spins: Int8Array, n: number, T: number, rng: Rng, stack: Int32Array): number {
  const pAdd = 1 - Math.exp(-2 / T);
  const seed = rng.int(n * n);
  const s = spins[seed];
  spins[seed] = -s as -1 | 1;
  let top = 0;
  stack[top++] = seed;
  let size = 1;
  while (top > 0) {
    const i = stack[--top];
    const x = i % n;
    const y = (i - x) / n;
    const right = x + 1 === n ? i + 1 - n : i + 1;
    const left = x === 0 ? i + n - 1 : i - 1;
    const down = y + 1 === n ? x : i + n;
    const up = y === 0 ? i + n * (n - 1) : i - n;
    if (spins[right] === s && rng.uniform() < pAdd) {
      spins[right] = -s;
      stack[top++] = right;
      size++;
    }
    if (spins[left] === s && rng.uniform() < pAdd) {
      spins[left] = -s;
      stack[top++] = left;
      size++;
    }
    if (spins[down] === s && rng.uniform() < pAdd) {
      spins[down] = -s;
      stack[top++] = down;
      size++;
    }
    if (spins[up] === s && rng.uniform() < pAdd) {
      spins[up] = -s;
      stack[top++] = up;
      size++;
    }
  }
  return size;
}

/**
 * Wolff updates until at least n² spins have been flipped in total, for
 * warming a lattice up. Returns the number of clusters and of spins flipped.
 *
 * Not for taking measurements: stopping once n² spins have been flipped stops
 * more often just after a large cluster, so samples taken at those moments
 * favour ordered configurations, badly so on a small lattice. Measure after a
 * number of clusters fixed beforehand, with `clustersPerSweep` and
 * `wolffClusters`.
 */
export function wolffWarmUp(
  spins: Int8Array,
  n: number,
  T: number,
  rng: Rng,
  stack: Int32Array,
): { clusters: number; flipped: number } {
  let flipped = 0;
  let clusters = 0;
  while (flipped < n * n) {
    flipped += wolffUpdate(spins, n, T, rng, stack);
    clusters++;
  }
  return { clusters, flipped };
}

/** How many clusters flip about n² spins, judged from a warm-up that flipped `flipped` spins in `clusters` clusters. */
export function clustersPerSweep(n: number, { clusters, flipped }: { clusters: number; flipped: number }): number {
  return Math.max(1, Math.round((n * n * clusters) / flipped));
}

/** A fixed number of Wolff updates. */
export function wolffClusters(
  spins: Int8Array,
  n: number,
  T: number,
  clusters: number,
  rng: Rng,
  stack: Int32Array,
): void {
  for (let i = 0; i < clusters; i++) wolffUpdate(spins, n, T, rng, stack);
}

/** Mean spin, between −1 and 1. */
export function magnetisation(spins: Int8Array): number {
  let s = 0;
  for (let i = 0; i < spins.length; i++) s += spins[i];
  return s / spins.length;
}

/**
 * The nearest-neighbour correlation ⟨s s′⟩ of one configuration: the product
 * of neighbouring spins averaged over all 2n² bonds of the periodic lattice.
 * The energy per site is −2 times this.
 */
export function neighbourCorrelation(spins: Int8Array, n: number): number {
  let sum = 0;
  for (let y = 0; y < n; y++) {
    const row = y * n;
    const below = y + 1 === n ? 0 : row + n;
    for (let x = 0; x < n; x++) {
      const s = spins[row + x];
      sum += s * (spins[row + (x + 1 === n ? 0 : x + 1)] + spins[below + x]);
    }
  }
  return sum / (2 * n * n);
}

/**
 * One block-spin step by majority rule: each b × b block (b odd, dividing n)
 * is replaced by the sign of the sum of its spins. Returns an (n/b) × (n/b) lattice.
 */
export function majorityBlock(spins: Int8Array, n: number, b = 3): Int8Array {
  if (b % 2 === 0 || n % b !== 0) throw new Error('majorityBlock: b must be odd and divide n');
  const m = n / b;
  const out = new Int8Array(m * m);
  for (let by = 0; by < m; by++) {
    for (let bx = 0; bx < m; bx++) {
      let s = 0;
      for (let dy = 0; dy < b; dy++) {
        const row = (by * b + dy) * n + bx * b;
        for (let dx = 0; dx < b; dx++) s += spins[row + dx];
      }
      out[by * m + bx] = s > 0 ? 1 : -1;
    }
  }
  return out;
}

/** The lattice and its successive block-spin images: levels[0] is the original. */
export function blockLevels(spins: Int8Array, n: number, steps: number, b = 3): { n: number; spins: Int8Array }[] {
  const levels = [{ n, spins }];
  for (let k = 0; k < steps; k++) {
    const last = levels[levels.length - 1];
    levels.push({ n: last.n / b, spins: majorityBlock(last.spins, last.n, b) });
  }
  return levels;
}

/** Onsager and Yang's exact spontaneous magnetisation, (1 − sinh⁻⁴(2/T))^(1/8) below T_c and 0 above. */
export function onsagerMagnetisation(T: number): number {
  if (T >= ISING_TC) return 0;
  return Math.pow(Math.max(0, 1 - Math.pow(Math.sinh(2 / T), -4)), 1 / 8);
}

/** Complete elliptic integral of the first kind K(k), by the arithmetic–geometric mean. */
function ellipticK(k: number): number {
  let a = 1;
  let g = Math.sqrt(1 - k * k);
  for (let i = 0; i < 40 && Math.abs(a - g) > 1e-15 * a; i++) {
    const next = (a + g) / 2;
    g = Math.sqrt(a * g);
    a = next;
  }
  return Math.PI / (2 * a);
}

/**
 * Onsager's exact energy per site of the infinite lattice,
 * −coth(2K) [1 + (2/π)(2 tanh²(2K) − 1) K₁(κ)] with K = 1/T and
 * κ = 2 sinh(2K)/cosh²(2K). The nearest-neighbour correlation is −½ of it.
 */
export function onsagerEnergy(T: number): number {
  const K = 1 / T;
  const coth = 1 / Math.tanh(2 * K);
  const kappa = (2 * Math.sinh(2 * K)) / Math.cosh(2 * K) ** 2;
  const factor = 2 * Math.tanh(2 * K) ** 2 - 1;
  if (1 - kappa < 1e-14) return -coth;
  return -coth * (1 + (2 / Math.PI) * factor * ellipticK(kappa));
}

/* ------------------------------------------------------------------ */
/* Renormalisation maps in one coupling                                */
/* ------------------------------------------------------------------ */

/**
 * Exact decimation of the one-dimensional Ising chain: summing over every
 * other spin leaves a chain with coupling K′ = ½ ln cosh 2K. Equivalently
 * tanh K′ = tanh² K.
 */
export function decimateChain(K: number): number {
  return lnCosh(2 * K) / 2;
}

/**
 * The Migdal–Kadanoff map for the square lattice with scale factor 2: move
 * half the bonds onto the others (K → 2K), then decimate: K′ = ½ ln cosh 4K.
 * An approximation, not an identity.
 */
export function migdalKadanoff(K: number): number {
  return lnCosh(4 * K) / 2;
}

/** ln cosh x without overflow. */
function lnCosh(x: number): number {
  const a = Math.abs(x);
  return a + Math.log1p(Math.exp(-2 * a)) - Math.LN2;
}

/** Correlation length of the infinite chain in lattice spacings, −1/ln tanh K. Decimation halves it exactly. */
export function chainCorrelationLength(K: number): number {
  return K > 0 ? -1 / Math.log(Math.tanh(K)) : 0;
}

/**
 * An exact sample of an open Ising chain at coupling K: each spin equals its
 * left neighbour with probability e^K/(2 cosh K). Keeping every second spin
 * of the sample gives a sample of the chain at `decimateChain(K)`.
 */
export function sampleChain(length: number, K: number, rng: Rng): Int8Array {
  const spins = new Int8Array(length);
  const same = 1 / (1 + Math.exp(-2 * K));
  spins[0] = rng.uniform() < 0.5 ? 1 : -1;
  for (let i = 1; i < length; i++) spins[i] = rng.uniform() < same ? spins[i - 1] : (-spins[i - 1] as 1 | -1);
  return spins;
}

/** Exact critical coupling of the square-lattice Ising model, ½ ln(1 + √2) = 1/T_c. */
export const ISING_KC = Math.log(1 + Math.SQRT2) / 2;

/**
 * The non-trivial fixed point of the Migdal–Kadanoff map by bisection, the
 * slope of the map there, and the exponent ν = ln 2/ln(slope) of the
 * correlation length (the scale factor is 2).
 */
export function migdalKadanoffFixedPoint(): { K: number; slope: number; nu: number } {
  let lo = 0.1;
  let hi = 1;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (migdalKadanoff(mid) < mid) lo = mid;
    else hi = mid;
  }
  const K = (lo + hi) / 2;
  const slope = 2 * Math.tanh(4 * K);
  return { K, slope, nu: Math.LN2 / Math.log(slope) };
}

/** Iterate a map from K0, returning K0, K1, …, K_steps. */
export function iterateMap(map: (K: number) => number, K0: number, steps: number): number[] {
  const out = [K0];
  for (let i = 0; i < steps; i++) out.push(map(out[out.length - 1]));
  return out;
}

/* ------------------------------------------------------------------ */
/* φ⁴ theory in 4 − ε dimensions                                       */
/* ------------------------------------------------------------------ */

/**
 * One-loop Wilson flow of H = ∫ [½(∇φ)² + ½ r φ² + (u/4!) φ⁴] for a
 * one-component field in d = 4 − ε, integrating out a momentum shell at the
 * cutoff Λ and rescaling by e^l:
 *
 *   dr/dl = 2r + u / (2(1 + r)),      du/dl = εu − 3u² / (2(1 + r)²),
 *
 * with r in units of Λ² and u in units of Λ^ε/K_d, where K_d is the area of
 * the unit sphere divided by (2π)^d (so the u here is the textbook u times
 * 1/8π² at d = 4). This is the n = 1 case of the equations in Wilson and
 * Kogut, Phys. Rep. 12 (1974), and in Goldenfeld's "Lectures on Phase
 * Transitions and the Renormalization Group", ch. 12. They are correct to
 * first order in ε.
 */
export function phi4Flow(r: number, u: number, eps: number): [number, number] {
  const g = 1 + r;
  return [2 * r + u / (2 * g), eps * u - (3 * u * u) / (2 * g * g)];
}

/** The Wilson–Fisher fixed point of `phi4Flow`: r* = −ε/(6 + ε), u* = (2ε/3)(1 + r*)². It merges with the Gaussian one, (0, 0), at ε = 0. */
export function wilsonFisherPoint(eps: number): { r: number; u: number } {
  const r = -eps / (6 + eps);
  return { r, u: ((2 * eps) / 3) * (1 + r) ** 2 };
}

export interface FlowEigen {
  /** Growth rate of the direction: positive is relevant, negative irrelevant, zero marginal. */
  value: number;
  /** Unit vector (dr, du). */
  vector: [number, number];
}

/**
 * Linearisation of `phi4Flow` at the point (r, u): the two eigenvalues, larger
 * first, with their directions in the (r, u) plane.
 */
export function phi4Linearised(r: number, u: number, eps: number): [FlowEigen, FlowEigen] {
  const g = 1 + r;
  const a = 2 - u / (2 * g * g);
  const b = 1 / (2 * g);
  const c = (3 * u * u) / (g * g * g);
  const d = eps - (3 * u) / (g * g);
  const half = (a + d) / 2;
  const root = Math.sqrt(Math.max(0, ((a - d) / 2) ** 2 + b * c));
  const make = (value: number): FlowEigen => {
    // (a − λ) x + b y = 0
    const x = b;
    const y = value - a;
    const norm = Math.hypot(x, y) || 1;
    return { value, vector: [x / norm, y / norm] };
  };
  return [make(half + root), make(half - root)];
}

/** The ε-expansion's correlation-length exponent to first order, ν = ½ + ε/12. */
export function nuFirstOrder(eps: number): number {
  return 0.5 + eps / 12;
}

/** The window of the (r, u) plane in which trajectories are followed. */
export const FLOW_BOX = { rMin: -0.65, rMax: 0.5, uMin: -1e-9, uMax: 3 };

/**
 * A trajectory of `phi4Flow` from (r0, u0) by fourth-order Runge–Kutta, as a
 * list of [l, r, u], stopped when it leaves FLOW_BOX or l reaches maxL.
 */
export function phi4Trajectory(
  r0: number,
  u0: number,
  eps: number,
  { dl = 0.02, maxL = 40 }: { dl?: number; maxL?: number } = {},
): [number, number, number][] {
  const out: [number, number, number][] = [[0, r0, u0]];
  let r = r0;
  let u = u0;
  const steps = Math.round(maxL / dl);
  for (let i = 1; i <= steps; i++) {
    const [k1r, k1u] = phi4Flow(r, u, eps);
    const [k2r, k2u] = phi4Flow(r + (dl / 2) * k1r, u + (dl / 2) * k1u, eps);
    const [k3r, k3u] = phi4Flow(r + (dl / 2) * k2r, u + (dl / 2) * k2u, eps);
    const [k4r, k4u] = phi4Flow(r + dl * k3r, u + dl * k3u, eps);
    r += (dl / 6) * (k1r + 2 * k2r + 2 * k3r + k4r);
    u += (dl / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
    out.push([i * dl, r, u]);
    if (r < FLOW_BOX.rMin || r > FLOW_BOX.rMax || u < FLOW_BOX.uMin || u > FLOW_BOX.uMax) break;
  }
  return out;
}

/**
 * The critical value of r at coupling u: the point on the critical surface,
 * from which the flow runs into a fixed point instead of leaving towards
 * large positive r (the disordered phase) or negative r (the ordered one).
 * Found by bisection on which side a trajectory leaves.
 */
export function criticalR(u: number, eps: number): number {
  const fixedR = wilsonFisherPoint(eps).r;
  let lo = -0.6;
  let hi = 0.45;
  for (let i = 0; i < 44; i++) {
    const mid = (lo + hi) / 2;
    const path = phi4Trajectory(mid, u, eps, { dl: 0.05, maxL: 60 });
    const end = path[path.length - 1];
    if (end[1] > FLOW_BOX.rMax) hi = mid;
    else if (end[1] < FLOW_BOX.rMin) lo = mid;
    else if (end[1] > fixedR) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/* ------------------------------------------------------------------ */
/* Running couplings                                                   */
/* ------------------------------------------------------------------ */

/** Mass of the Z boson in GeV, the scale at which the inputs are given. */
export const M_Z = 91.19;

/** Measured inputs at M_Z (MS-bar scheme): 1/α_em, sin²θ_W and α_s. */
export const INPUTS_AT_MZ = { inverseAlphaEm: 127.95, sin2ThetaW: 0.2312, alphaS: 0.118 };

/**
 * The inverse couplings 1/α₁, 1/α₂, 1/α₃ of U(1), SU(2) and SU(3) at M_Z,
 * from the inputs: α₂ = α_em/sin²θ_W, α₁ = (5/3) α_em/cos²θ_W (the factor 5/3
 * is the SU(5) normalisation of hypercharge) and α₃ = α_s.
 */
export function inverseCouplingsAtMZ(): [number, number, number] {
  const { inverseAlphaEm, sin2ThetaW, alphaS } = INPUTS_AT_MZ;
  return [(3 / 5) * (1 - sin2ThetaW) * inverseAlphaEm, sin2ThetaW * inverseAlphaEm, 1 / alphaS];
}

/** One-loop coefficients b_i of the Standard Model, in d(1/α_i)/d ln μ = −b_i/2π. */
export const SM_BETA: readonly [number, number, number] = [41 / 10, -19 / 6, -7];
/** The same with a superpartner for every particle and a second Higgs doublet (the MSSM). */
export const MSSM_BETA: readonly [number, number, number] = [33 / 5, 1, -3];

export interface RunningOptions {
  /** Add superpartners above `threshold`. */
  superpartners?: boolean;
  /** Mass in GeV at which the superpartners enter; 1 TeV by default. */
  threshold?: number;
}

/**
 * 1/α_i at the scale μ (GeV) by one-loop running from M_Z,
 * 1/α_i(μ) = 1/α_i(M_Z) − (b_i/2π) ln(μ/M_Z), switching to the superpartner
 * coefficients above the threshold if asked.
 */
export function inverseGaugeCoupling(i: 0 | 1 | 2, mu: number, options: RunningOptions = {}): number {
  const start = inverseCouplingsAtMZ()[i];
  const threshold = options.superpartners ? Math.max(M_Z, options.threshold ?? 1000) : Infinity;
  const twoPi = 2 * Math.PI;
  if (mu <= threshold) return start - (SM_BETA[i] / twoPi) * Math.log(mu / M_Z);
  const atThreshold = start - (SM_BETA[i] / twoPi) * Math.log(threshold / M_Z);
  return atThreshold - (MSSM_BETA[i] / twoPi) * Math.log(mu / threshold);
}

/** The scale in GeV above M_Z at which couplings i and j are equal at one loop (NaN if they never meet). */
export function crossingScale(i: 0 | 1 | 2, j: 0 | 1 | 2, options: RunningOptions = {}): number {
  const twoPi = 2 * Math.PI;
  const [a, b] = [inverseCouplingsAtMZ()[i], inverseCouplingsAtMZ()[j]];
  const threshold = options.superpartners ? Math.max(M_Z, options.threshold ?? 1000) : Infinity;
  const below = (twoPi * (a - b)) / (SM_BETA[i] - SM_BETA[j]);
  if (below >= 0 && M_Z * Math.exp(below) <= threshold) return M_Z * Math.exp(below);
  if (!Number.isFinite(threshold)) return NaN;
  const gap = inverseGaugeCoupling(i, threshold, options) - inverseGaugeCoupling(j, threshold, options);
  const above = (twoPi * gap) / (MSSM_BETA[i] - MSSM_BETA[j]);
  return above >= 0 ? threshold * Math.exp(above) : NaN;
}

/** One-loop coefficient of the QCD beta function with n_f quark flavours, b₀ = 11 − 2n_f/3. Positive means asymptotic freedom. */
export function qcdBeta0(nf: number): number {
  return 11 - (2 * nf) / 3;
}

/**
 * The strong coupling at μ (GeV) at one loop with a fixed number of flavours,
 * 1/α_s(μ) = 1/α_s(M_Z) + (b₀/2π) ln(μ/M_Z). Infinite at and beyond the scale
 * Λ where the one-loop formula blows up.
 */
export function alphaStrong(mu: number, nf: number, alphaAtMZ = INPUTS_AT_MZ.alphaS): number {
  const inverse = 1 / alphaAtMZ + (qcdBeta0(nf) / (2 * Math.PI)) * Math.log(mu / M_Z);
  return inverse > 0 ? 1 / inverse : Infinity;
}

/**
 * log₁₀ of the scale Λ in GeV at which the one-loop strong coupling diverges,
 * Λ = M_Z exp(−2π/(b₀ α_s(M_Z))). Below M_Z when b₀ > 0, above when b₀ < 0;
 * returned as a logarithm because for n_f = 17 it is far beyond any double.
 */
export function log10QcdLambda(nf: number, alphaAtMZ = INPUTS_AT_MZ.alphaS): number {
  const b0 = qcdBeta0(nf);
  if (b0 === 0) return NaN;
  return Math.log10(M_Z) - ((2 * Math.PI) / (b0 * alphaAtMZ)) * Math.LOG10E;
}

/** 1/α at zero energy (the fine-structure constant, measured). */
export const INVERSE_ALPHA_0 = 137.036;

/** Charged-lepton masses in GeV: electron, muon, tau. */
export const LEPTON_MASSES: readonly [number, number, number] = [0.000510999, 0.105658, 1.77686];

/**
 * 1/α at the scale μ (GeV) with only the charged leptons in the loop, at one
 * loop: each lepton lowers 1/α by (1/3π)[ln(μ²/m²) − 5/3] once μ is well above
 * its mass m. The term is switched on where it crosses zero, at μ = m e^(5/6).
 * Quarks are left out on purpose: at low energy they are bound in hadrons and
 * their contribution is taken from data, not from this formula.
 */
export function inverseAlphaLeptonic(mu: number): number {
  let inverse = INVERSE_ALPHA_0;
  for (const m of LEPTON_MASSES) {
    const term = Math.log((mu * mu) / (m * m)) - 5 / 3;
    if (term > 0) inverse -= term / (3 * Math.PI);
  }
  return inverse;
}
