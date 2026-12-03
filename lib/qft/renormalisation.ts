/**
 * Infinities and renormalisation, as computations (natural units ħ = c = 1).
 *
 *  1. One-loop integrals with a momentum cutoff Λ in d = 1 … 4 Euclidean
 *     dimensions: the tadpole ∫ dᵈp/(2π)ᵈ 1/(p² + m²) and the bubble
 *     ∫ dᵈp/(2π)ᵈ 1/(p² + m²)², numerically and in closed form.
 *  2. The same divergence on a lattice: ⟨φ²⟩ = G(0) against the spacing, and a
 *     Monte Carlo measurement of the first-order mass shift (λ/2) G(0).
 *  3. A particle in two dimensions with the potential −g δ²(x), cut off at
 *     momentum Λ: the bound state, the phase shift, the running coupling and
 *     its beta function.
 *  4. Two-to-two scattering in φ⁴ theory in four dimensions at one loop.
 *  5. Power counting: mass dimensions of couplings and the superficial degree
 *     of divergence.
 */
import { integrate, jackknife, makeRng, type Rng } from './numerics';
import { freePropagator, makeLattice, metropolisSweep, type Lattice, type ScalarParams } from './scalar-lattice';

// ---------------------------------------------------------------------------
// 1. Loop integrals with a cutoff
// ---------------------------------------------------------------------------

export type LoopDimension = 1 | 2 | 3 | 4;

/** Which one-loop integral: one propagator (the mass shift) or two (scattering). */
export type LoopKind = 'tadpole' | 'bubble';

/** Area of the unit sphere in d dimensions divided by (2π)ᵈ: the angular factor of a loop integral. */
export function angularFactor(d: number): number {
  const sphere = [0, 2, 2 * Math.PI, 4 * Math.PI, 2 * Math.PI * Math.PI][d];
  return sphere / (2 * Math.PI) ** d;
}

/**
 * The integrand after the angles are done: the loop integral is ∫₀^Λ of this
 * dp. It is c_d p^(d−1)/(p² + m²)ⁿ with n = 1 (tadpole) or 2 (bubble).
 */
export function loopIntegrand(kind: LoopKind, d: LoopDimension, m: number, p: number): number {
  const prop = 1 / (p * p + m * m);
  return angularFactor(d) * p ** (d - 1) * (kind === 'tadpole' ? prop : prop * prop);
}

/**
 * The loop integral up to the cutoff by quadrature (Simpson's rule in the
 * variable t with p = m sinh t, which spreads the decades of momentum evenly).
 */
export function loopIntegralNumeric(kind: LoopKind, d: LoopDimension, m: number, cutoff: number, n = 2400): number {
  if (!(cutoff > 0)) return 0;
  return integrate(
    (t) => loopIntegrand(kind, d, m, m * Math.sinh(t)) * m * Math.cosh(t),
    0,
    Math.asinh(cutoff / m),
    n,
  );
}

/** The same integral in closed form. */
export function loopIntegralClosed(kind: LoopKind, d: LoopDimension, m: number, cutoff: number): number {
  const L = cutoff;
  const m2 = m * m;
  const L2 = L * L;
  const log = Math.log1p(L2 / m2);
  const arc = Math.atan(L / m);
  if (kind === 'tadpole') {
    if (d === 1) return arc / (Math.PI * m);
    if (d === 2) return log / (4 * Math.PI);
    if (d === 3) return (L - m * arc) / (2 * Math.PI * Math.PI);
    return (L2 - m2 * log) / (16 * Math.PI * Math.PI);
  }
  if (d === 1) return (L / (m2 * (L2 + m2)) + arc / (m2 * m)) / (2 * Math.PI);
  if (d === 2) return L2 / (4 * Math.PI * m2 * (L2 + m2));
  if (d === 3) return (arc / m - L / (L2 + m2)) / (4 * Math.PI * Math.PI);
  return (log - L2 / (L2 + m2)) / (16 * Math.PI * Math.PI);
}

/**
 * Superficial degree of divergence of the one-loop integral: the power of Λ
 * it grows with (0 means a logarithm, negative means it converges).
 */
export function loopDegree(kind: LoopKind, d: number): number {
  return d - (kind === 'tadpole' ? 2 : 4);
}

/** The local growth exponent d ln I / d ln Λ, which is Λ × integrand / integral. */
export function loopGrowthExponent(kind: LoopKind, d: LoopDimension, m: number, cutoff: number): number {
  return (cutoff * loopIntegrand(kind, d, m, cutoff)) / loopIntegralClosed(kind, d, m, cutoff);
}

// ---------------------------------------------------------------------------
// 2. The same divergence on a lattice
// ---------------------------------------------------------------------------

/**
 * ⟨φ²⟩ = G(0) of the free field, exactly, on a periodic N × N lattice that
 * covers a box of fixed physical side `box` (in units of 1/M, M the mass in
 * the action), so the spacing is a = box/N.
 */
export function latticeTadpole(N: number, box: number): number {
  const a = box / N;
  return freePropagator([N, N], a * a, [0, 0]);
}

/**
 * The mass squared a first-order calculation says you would measure, in units
 * of M²: 1 + (λ/2) G(0). In two dimensions λ has the dimensions of M².
 */
export function firstOrderMassSquared(lambda: number, tadpole: number): number {
  return 1 + (lambda / 2) * tadpole;
}

/**
 * A Metropolis move that shifts the field by the same amount at every site.
 * The gradient term does not change, so ΔS comes from the mass and φ⁴ terms
 * alone. Local updates move this zero-momentum mode slowly; this move keeps
 * successive measurements of it nearly independent. Returns whether it was accepted.
 */
export function globalShiftUpdate(phi: Float64Array, p: ScalarParams, rng: Rng, delta: number): boolean {
  const c = delta * (2 * rng.uniform() - 1);
  let dS = 0;
  for (let i = 0; i < phi.length; i++) {
    const f = phi[i];
    const g = f + c;
    dS += 0.5 * p.m2 * (g * g - f * f) + (p.lambda / 24) * (g * g * g * g - f * f * f * f);
  }
  if (dS > 0 && rng.uniform() >= Math.exp(-dS)) return false;
  for (let i = 0; i < phi.length; i++) phi[i] += c;
  return true;
}

/** A running simulation of two-dimensional φ⁴ theory measuring the susceptibility. */
export interface MassShiftRun {
  N: number;
  /** Lattice spacing in units of 1/M. */
  a: number;
  lat: Lattice;
  phi: Float64Array;
  params: ScalarParams;
  rng: Rng;
  /** One entry per measurement: V φ̄², whose average is the susceptibility χ. */
  chi: number[];
  shiftSize: number;
}

export const THERMALISATION_SWEEPS = 300;

/**
 * Set up φ⁴ theory on an N × N lattice covering a box of physical side `box`,
 * with bare mass M = 1 and coupling λ (in units of M²), and thermalise it.
 * In lattice units m² = a² and λ_lattice = λ a².
 */
export function makeMassShiftRun(N: number, box: number, lambda: number, seed: number): MassShiftRun {
  const a = box / N;
  const run: MassShiftRun = {
    N,
    a,
    lat: makeLattice([N, N]),
    phi: new Float64Array(N * N),
    params: { m2: a * a, lambda: lambda * a * a },
    rng: makeRng(seed),
    chi: [],
    shiftSize: 2 / box,
  };
  for (let s = 0; s < THERMALISATION_SWEEPS; s++) updateOnce(run);
  return run;
}

function updateOnce(run: MassShiftRun) {
  metropolisSweep(run.lat, run.phi, run.params, run.rng, 1.5);
  globalShiftUpdate(run.phi, run.params, run.rng, run.shiftSize);
}

/** Do `count` updates (a Metropolis sweep and a global shift each), measuring after every one. */
export function advanceMassShiftRun(run: MassShiftRun, count: number): void {
  const V = run.lat.volume;
  for (let k = 0; k < count; k++) {
    updateOnce(run);
    let s = 0;
    for (let i = 0; i < V; i++) s += run.phi[i];
    run.chi.push((s * s) / V);
  }
}

/**
 * The measured mass squared in units of M²: 1/(χ a²), where χ = V ⟨φ̄²⟩ is
 * the two-point function at zero momentum. For the free field this is exactly
 * 1; to first order in λ it is 1 + (λ/2) G(0). Jackknife error over `bins` bins.
 */
export function measuredMassSquared(run: MassShiftRun, bins = 20): { value: number; error: number } {
  if (run.chi.length < 2 * bins) return { value: NaN, error: NaN };
  return jackknife([run.chi], ([chi]) => 1 / (chi * run.a * run.a), bins);
}

// ---------------------------------------------------------------------------
// 3. The delta-function potential in two dimensions
//    H = p² − g δ²(x)   (ħ = 1, mass ½, so that E = k²), momenta |k| < Λ.
// ---------------------------------------------------------------------------

/**
 * The bound-state condition with a cutoff. A state of energy −E_b exists when
 * 1 = g ∫_{|k|<Λ} d²k/(2π)² 1/(k² + E_b) = (g/4π) ln(1 + Λ²/E_b); this returns
 * the right-hand side minus one, with the integral done numerically.
 */
export function boundStateResidual(g: number, cutoff: number, bindingEnergy: number): number {
  const kappa = Math.sqrt(bindingEnergy);
  return g * loopIntegralNumeric('tadpole', 2, kappa, cutoff, 4000) - 1;
}

/** Binding energy at fixed bare coupling: E_b = Λ²/(e^(4π/g) − 1). It grows as Λ². */
export function bindingEnergy(g: number, cutoff: number): number {
  return (cutoff * cutoff) / Math.expm1((4 * Math.PI) / g);
}

/** The bare coupling that holds the binding energy fixed: g(Λ) = 4π / ln(1 + Λ²/E_b). */
export function bareCoupling(bindingEnergyValue: number, cutoff: number): number {
  return (4 * Math.PI) / Math.log1p((cutoff * cutoff) / bindingEnergyValue);
}

/** The exact beta function Λ dg/dΛ at fixed physics: −(g²/2π)(1 − e^(−4π/g)). */
export function deltaBetaFunction(g: number): number {
  return (-(g * g) / (2 * Math.PI)) * -Math.expm1((-4 * Math.PI) / g);
}

/**
 * cot δ for s-wave scattering at energy E < Λ² with bare coupling g:
 * cot δ = 4/g − (1/π) ln((Λ² − E)/E), from the exact T matrix
 * T(E) = −g / (1 + g G₀(E)) with G₀ the cut-off free Green function at the origin.
 */
export function cotPhaseShift(g: number, cutoff: number, energy: number): number {
  return 4 / g - Math.log((cutoff * cutoff - energy) / energy) / Math.PI;
}

/** The cutoff-free answer once the binding energy is the input: cot δ = (1/π) ln(E/E_b). */
export function cotPhaseShiftRenormalised(bindingEnergyValue: number, energy: number): number {
  return Math.log(energy / bindingEnergyValue) / Math.PI;
}

/** A phase shift in (0, π) from its cotangent. */
export function phaseFromCot(cot: number): number {
  return Math.atan2(1, cot);
}

/**
 * The s-wave S-matrix element e^(2iδ) = 1 − (i/2) T(E), computed from the T
 * matrix with its real and imaginary parts kept separately (a check that the
 * cut-off theory is unitary and that cotPhaseShift describes it).
 */
export function sMatrix(g: number, cutoff: number, energy: number): { re: number; im: number } {
  // G₀(E + i0) = −(1/4π) [ln((Λ² − E)/E) + iπ];  T = −g/(1 + g G₀).
  const dRe = 1 - (g / (4 * Math.PI)) * Math.log((cutoff * cutoff - energy) / energy);
  const dIm = -g / 4;
  const norm = dRe * dRe + dIm * dIm;
  const tRe = (-g * dRe) / norm;
  const tIm = (g * dIm) / norm;
  return { re: 1 + tIm / 2, im: -tRe / 2 };
}

/**
 * The cut-off Hamiltonian in the s-wave, discretised on n momenta (midpoint
 * rule in k): H = k² δ_ij − g w_i w_j with w_i² = k_i Δk / (2π). Its lowest
 * eigenvalue should be −E_b; used to check the bound-state formula independently.
 */
export function deltaHamiltonian(g: number, cutoff: number, n: number): number[][] {
  const dk = cutoff / n;
  const k = Array.from({ length: n }, (_, i) => (i + 0.5) * dk);
  const w = k.map((ki) => Math.sqrt((ki * dk) / (2 * Math.PI)));
  return k.map((ki, i) => k.map((_, j) => (i === j ? ki * ki : 0) - g * w[i] * w[j]));
}

// ---------------------------------------------------------------------------
// 4. φ⁴ scattering in four dimensions at one loop
// ---------------------------------------------------------------------------

const SIXTEEN_PI2 = 16 * Math.PI * Math.PI;

function bubbleIntegrand(m: number, q2: number, p: number): number {
  // Angular average over the 3-sphere of 1/((p + q)² + m²) is 2/(A + √(A² − 4p²q²)), A = p² + q² + m².
  const p2 = p * p;
  const A = p2 + q2 + m * m;
  return (p2 * p) / ((p2 + m * m) * (A + Math.sqrt(Math.max(0, A * A - 4 * p2 * q2)))) / (4 * Math.PI * Math.PI);
}

/**
 * The one-loop bubble in four Euclidean dimensions with total momentum squared
 * q² flowing through it, the loop momentum cut off at |p| < Λ:
 * B(q²) = ∫ d⁴p/(2π)⁴ 1/((p² + m²)((p + q)² + m²)).
 * The angles are done exactly; the radial integral is done numerically.
 */
export function bubble4(m: number, q2: number, cutoff: number, n = 1200): number {
  return integrate((t) => bubbleIntegrand(m, q2, m * Math.sinh(t)) * m * Math.cosh(t), 0, Math.asinh(cutoff / m), n);
}

/** B(q₁²) − B(q₂²) at cutoff Λ, integrating the difference so nothing large cancels. */
export function bubble4Difference(m: number, q2a: number, q2b: number, cutoff: number, n = 1200): number {
  return integrate(
    (t) => {
      const p = m * Math.sinh(t);
      return (bubbleIntegrand(m, q2a, p) - bubbleIntegrand(m, q2b, p)) * m * Math.cosh(t);
    },
    0,
    Math.asinh(cutoff / m),
    n,
  );
}

/** The function F(q²) = β ln((β + 1)/(β − 1)), β = √(1 + 4m²/q²); F(0) = 2. */
export function bubbleShape(m: number, q2: number): number {
  const x = q2 / (4 * m * m);
  if (x < 1e-8) return 2 - (4 * x) / 3;
  const beta = Math.sqrt(1 + 1 / x);
  return beta * Math.log((beta + 1) / (beta - 1));
}

/** The bubble for Λ ≫ m, q: (1/16π²) [ln(Λ²/m²) + 1 − F(q²)]. */
export function bubble4Asymptotic(m: number, q2: number, cutoff: number): number {
  return (Math.log((cutoff * cutoff) / (m * m)) + 1 - bubbleShape(m, q2)) / SIXTEEN_PI2;
}

/**
 * Minus the one-loop amplitude with a bare coupling λ₀, at the symmetric
 * Euclidean point where all three channels carry momentum squared q²:
 * λ₀ − (3λ₀²/2) B(q²).
 */
export function bareAmplitude(lambda0: number, m: number, q2: number, cutoff: number): number {
  return lambda0 - 1.5 * lambda0 * lambda0 * bubble4(m, q2, cutoff);
}

/**
 * The bare coupling that makes minus the amplitude at q² = μ² equal λ_R,
 * to one-loop order: λ₀ = λ_R + (3λ_R²/2) B(μ²).
 */
export function bareQuartic(lambdaR: number, m: number, mu2: number, cutoff: number): number {
  return lambdaR + 1.5 * lambdaR * lambdaR * bubble4(m, mu2, cutoff);
}

/**
 * The same with the chain of bubbles summed (the leading logarithms):
 * 1/λ₀ = 1/λ_R − (3/2) B(μ²). It diverges at a finite cutoff, the Landau pole;
 * beyond it this returns NaN.
 */
export function bareQuarticResummed(lambdaR: number, m: number, mu2: number, cutoff: number): number {
  const inverse = 1 / lambdaR - 1.5 * bubble4(m, mu2, cutoff);
  return inverse > 0 ? 1 / inverse : NaN;
}

/** log₁₀(Λ/m) at the Landau pole of the resummed one-loop formula, from the large-Λ form of the bubble. */
export function landauPoleLog10(lambdaR: number, m: number, mu2: number): number {
  const lnRatioSquared = (2 * SIXTEEN_PI2) / (3 * lambdaR) - 1 + bubbleShape(m, mu2);
  return lnRatioSquared / (2 * Math.LN10);
}

/**
 * The renormalised one-loop prediction for minus the amplitude at q², given
 * the measurement λ_R at μ²: λ_R + (3λ_R²/2) [B(μ²) − B(q²)]. Each bubble
 * grows like ln Λ; their difference has a limit.
 */
export function predictedAmplitude(lambdaR: number, m: number, mu2: number, q2: number, cutoff: number): number {
  return lambdaR + 1.5 * lambdaR * lambdaR * bubble4Difference(m, mu2, q2, cutoff);
}

/** The Λ → ∞ limit of the prediction: λ_R + (3λ_R²/32π²) [F(q²) − F(μ²)]. */
export function predictedAmplitudeLimit(lambdaR: number, m: number, mu2: number, q2: number): number {
  return lambdaR + ((1.5 * lambdaR * lambdaR) / SIXTEEN_PI2) * (bubbleShape(m, q2) - bubbleShape(m, mu2));
}

// ---------------------------------------------------------------------------
// 5. Power counting
// ---------------------------------------------------------------------------

export type InteractionId = 'phi3' | 'phi4' | 'phi6' | 'yukawa' | 'fourFermi' | 'gauge' | 'gravity';

export interface Interaction {
  id: InteractionId;
  name: string;
  /** The term in the Lagrangian, in MathText notation. */
  term: string;
  /** Boson and fermion lines meeting at a vertex (gravity: any number of bosons). */
  bosons: number;
  fermions: number;
  /** Powers of momentum carried by the vertex. */
  derivatives: number;
}

export const INTERACTIONS: Interaction[] = [
  { id: 'phi3', name: 'Cubic scalar', term: 'g φ^3', bosons: 3, fermions: 0, derivatives: 0 },
  { id: 'phi4', name: 'Quartic scalar', term: 'λ φ^4', bosons: 4, fermions: 0, derivatives: 0 },
  { id: 'phi6', name: 'Sextic scalar', term: 'g φ^6', bosons: 6, fermions: 0, derivatives: 0 },
  { id: 'yukawa', name: 'Yukawa', term: 'y ψ̄ψφ', bosons: 1, fermions: 2, derivatives: 0 },
  { id: 'fourFermi', name: 'Four-fermion', term: 'G (ψ̄ψ)^2', bosons: 0, fermions: 4, derivatives: 0 },
  { id: 'gauge', name: 'Gauge coupling', term: 'e ψ̄γ^{μ}ψA_μ', bosons: 1, fermions: 2, derivatives: 0 },
  { id: 'gravity', name: 'Gravity', term: 'Newton’s G', bosons: NaN, fermions: 0, derivatives: 2 },
];

export function getInteraction(id: InteractionId): Interaction {
  const found = INTERACTIONS.find((i) => i.id === id);
  if (!found) throw new Error(`unknown interaction ${id}`);
  return found;
}

/** Mass dimension of a scalar, photon or graviton field in d dimensions: (d − 2)/2. */
export function bosonDimension(d: number): number {
  return (d - 2) / 2;
}

/** Mass dimension of a spin-½ field in d dimensions: (d − 1)/2. */
export function fermionDimension(d: number): number {
  return (d - 1) / 2;
}

/**
 * Mass dimension of the coupling in d spacetime dimensions: d minus the
 * dimension of the operator it multiplies. For gravity it is that of
 * Newton's constant, 2 − d.
 */
export function couplingDimension(id: InteractionId, d: number): number {
  if (id === 'gravity') return 2 - d;
  const it = getInteraction(id);
  return d - it.bosons * bosonDimension(d) - it.fermions * fermionDimension(d) - it.derivatives;
}

export type Verdict = 'super-renormalisable' | 'renormalisable' | 'non-renormalisable';

export function verdict(dimension: number): Verdict {
  if (dimension > 1e-12) return 'super-renormalisable';
  if (dimension < -1e-12) return 'non-renormalisable';
  return 'renormalisable';
}

export interface DiagramCount {
  /** False when no diagram has these numbers of loops, vertices and external lines. */
  exists: boolean;
  /** Superficial degree of divergence D: the diagram grows like Λ^D (D = 0: a logarithm). */
  degree: number;
  internalBosons: number;
  internalFermions: number;
  externalBosons: number;
  externalFermions: number;
}

/**
 * Count the lines of a connected diagram with L loops and V vertices of one
 * interaction, and its superficial degree of divergence
 * D = d·L − 2·(internal boson lines) − (internal fermion lines) + (derivatives)·V.
 * For Yukawa and gauge vertices the number of external boson lines must be
 * given; for pure-boson and four-fermion interactions it is fixed by L and V.
 * Gravity's vertices have any number of legs and two derivatives each, so
 * D = (d − 2) L + 2 whatever V is, and the leg counts are left as NaN.
 */
export function countDiagram(id: InteractionId, d: number, L: number, V: number, externalBosons = 0): DiagramCount {
  const it = getInteraction(id);
  if (id === 'gravity') {
    return {
      exists: true,
      degree: (d - 2) * L + 2,
      internalBosons: L + V - 1,
      internalFermions: 0,
      externalBosons: NaN,
      externalFermions: 0,
    };
  }
  const internal = L + V - 1;
  let Eb = externalBosons;
  let Ib: number;
  if (it.fermions === 0) {
    Ib = internal;
    Eb = it.bosons * V - 2 * Ib;
  } else {
    Ib = (it.bosons * V - Eb) / 2;
  }
  const If = internal - Ib;
  const Ef = it.fermions * V - 2 * If;
  const exists =
    Number.isInteger(Ib) && Ib >= 0 && If >= 0 && Eb >= 0 && Ef >= 0 && (it.fermions > 0 || If === 0) && V >= 1 && L >= 0;
  return {
    exists,
    degree: d * L - 2 * Ib - If + it.derivatives * V,
    internalBosons: Ib,
    internalFermions: If,
    externalBosons: Eb,
    externalFermions: Ef,
  };
}

/**
 * The same degree written the other way: D = d − [g]·V − Σ (dimension of each
 * external field). With the external lines held fixed, every extra vertex
 * changes D by minus the dimension of the coupling.
 */
export function degreeFromDimensions(id: InteractionId, d: number, V: number, externalBosons: number, externalFermions: number): number {
  return d - couplingDimension(id, d) * V - externalBosons * bosonDimension(d) - externalFermions * fermionDimension(d);
}

/** Fermi's constant in GeV⁻² (to four figures). */
export const FERMI_CONSTANT = 1.166e-5;

/** The energy scale 1/√G_F of the four-fermion weak interaction, in GeV (about 293). */
export function fermiScale(): number {
  return 1 / Math.sqrt(FERMI_CONSTANT);
}

/**
 * Relative size of the n-th tower of contact terms at energy E, for a theory
 * whose coupling is c/M² with coefficients of order one: (E/M)^(2n).
 */
export function contactTermSize(ratio: number, n: number): number {
  return ratio ** (2 * n);
}

/**
 * How many orders of contact terms, each with its own unknown constant, are
 * larger than the wanted relative precision at E/M = ratio. Infinite at E ≥ M.
 */
export function constantsNeeded(ratio: number, precision: number): number {
  if (ratio >= 1) return Infinity;
  if (precision >= 1) return 0;
  return Math.floor(Math.log(precision) / Math.log(ratio * ratio) + 1e-12);
}
