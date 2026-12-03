/**
 * Krugman's core–periphery model (1991), in the normalisation of Fujita,
 * Krugman and Venables, The Spatial Economy (1999), chapter 5.
 *
 * Two regions. Farmers (a share 1 − μ of workers) are split evenly and stay
 * put; manufacturing workers (share μ) move toward the higher real wage, and
 * λ is the share of them in region 1. Manufactures come in many varieties
 * with elasticity of substitution σ, and shipping them between regions is an
 * iceberg cost: T ≥ 1 units must be sent for one to arrive.
 *
 * Short run (λ fixed): incomes, price indices and nominal wages solve
 *   Y₁ = μλw₁ + (1 − μ)/2,                     Y₂ = μ(1 − λ)w₂ + (1 − μ)/2,
 *   G₁ = [λw₁^{1−σ} + (1 − λ)(w₂T)^{1−σ}]^{1/(1−σ)},  G₂ likewise,
 *   w₁ = [Y₁G₁^{σ−1} + Y₂G₂^{σ−1}T^{1−σ}]^{1/σ},       w₂ likewise,
 * and the real wage is ωᵢ = wᵢGᵢ^{−μ}. Long run: workers drift toward the
 * region with the higher real wage.
 */

export interface CPParams {
  /** manufacturing share of spending (and of the labour force) */
  mu: number;
  /** elasticity of substitution between varieties */
  sigma: number;
  /** iceberg transport cost, ≥ 1 */
  T: number;
}

/** The parameters behind the FKV figures: σ = 5, μ = 0.4. */
export const FKV: Omit<CPParams, 'T'> = { mu: 0.4, sigma: 5 };

export interface ShortRun {
  w1: number;
  w2: number;
  G1: number;
  G2: number;
  omega1: number;
  omega2: number;
}

/** Solve the short-run equilibrium for a given λ by damped fixed-point iteration on the nominal wages. */
export function shortRun({ mu, sigma, T }: CPParams, lambda: number): ShortRun {
  const e = 1 - sigma;
  const tE = Math.pow(T, e);
  let w1 = 1;
  let w2 = 1;
  let G1 = 1;
  let G2 = 1;
  for (let it = 0; it < 500; it++) {
    const Y1 = mu * lambda * w1 + (1 - mu) / 2;
    const Y2 = mu * (1 - lambda) * w2 + (1 - mu) / 2;
    G1 = Math.pow(lambda * Math.pow(w1, e) + (1 - lambda) * Math.pow(w2, e) * tE, 1 / e);
    G2 = Math.pow(lambda * Math.pow(w1, e) * tE + (1 - lambda) * Math.pow(w2, e), 1 / e);
    const n1 = Math.pow(Y1 * Math.pow(G1, sigma - 1) + Y2 * Math.pow(G2, sigma - 1) * tE, 1 / sigma);
    const n2 = Math.pow(Y1 * Math.pow(G1, sigma - 1) * tE + Y2 * Math.pow(G2, sigma - 1), 1 / sigma);
    const change = Math.abs(n1 - w1) + Math.abs(n2 - w2);
    w1 = 0.5 * w1 + 0.5 * n1;
    w2 = 0.5 * w2 + 0.5 * n2;
    if (change < 1e-12) break;
  }
  return { w1, w2, G1, G2, omega1: w1 * Math.pow(G1, -mu), omega2: w2 * Math.pow(G2, -mu) };
}

/** The real-wage gap ω₁ − ω₂ that drives migration. */
export function wageGap(p: CPParams, lambda: number): number {
  const s = shortRun(p, lambda);
  return s.omega1 - s.omega2;
}

/**
 * The break point: below this transport cost the even split is unstable.
 * FKV eq. 5.28, with ρ = (σ − 1)/σ:  T_B = [(ρ + μ)(1 + μ) / ((ρ − μ)(1 − μ))]^{1/(σ−1)}.
 * Needs ρ > μ (the "no black hole" condition); otherwise industry always agglomerates.
 */
export function breakPoint({ mu, sigma }: Omit<CPParams, 'T'>): number {
  const rho = (sigma - 1) / sigma;
  if (rho <= mu) return Infinity;
  return Math.pow(((rho + mu) * (1 + mu)) / ((rho - mu) * (1 - mu)), 1 / (sigma - 1));
}

/**
 * Real wage a lone worker would earn in the empty region when all industry
 * is in region 1, relative to the core's (which is then 1):
 *   ω₂ = T^{−μ} [((1 + μ)/2) T^{1−σ} + ((1 − μ)/2) T^{σ−1}]^{1/σ}.
 * The core survives while this is at most 1.
 */
export function peripheryWage({ mu, sigma, T }: CPParams): number {
  return Math.pow(T, -mu) * Math.pow(((1 + mu) / 2) * Math.pow(T, 1 - sigma) + ((1 - mu) / 2) * Math.pow(T, sigma - 1), 1 / sigma);
}

/** The sustain point: above this transport cost a full core–periphery split cannot last. Found by bisection. */
export function sustainPoint(base: Omit<CPParams, 'T'>): number {
  // ω₂ < 1 just above T = 1 (if the no-black-hole condition holds) and rises past 1 eventually
  let lo = 1.0001;
  let hi = 1.0001;
  while (peripheryWage({ ...base, T: hi }) < 1 && hi < 50) hi *= 1.1;
  if (hi >= 50) return Infinity;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (peripheryWage({ ...base, T: mid }) < 1) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export interface Equilibrium {
  lambda: number;
  stable: boolean;
}

/**
 * Every long-run equilibrium for a transport cost, in increasing λ. The even
 * split always solves the model, stable when the wage gap falls through it;
 * other interior roots come in mirror-image pairs, found by scanning the left
 * half and bisecting (stable where the gap falls through zero); the corners
 * λ = 0 and 1 count when they are sustainable.
 */
export function equilibria(p: CPParams, samples = 40): Equilibrium[] {
  const left: Equilibrium[] = [];
  const h = 1e-4;
  const xs = Array.from({ length: samples + 1 }, (_, i) => h + ((0.5 - 2 * h) * i) / samples);
  const gs = xs.map((x) => wageGap(p, x));
  for (let i = 0; i < samples; i++) {
    const [a, b] = [gs[i], gs[i + 1]];
    if (a * b >= 0) continue;
    let lo = xs[i];
    let hi = xs[i + 1];
    for (let k = 0; k < 50; k++) {
      const mid = (lo + hi) / 2;
      if (wageGap(p, mid) * a > 0) lo = mid;
      else hi = mid;
    }
    left.push({ lambda: (lo + hi) / 2, stable: a > b });
  }
  const corner = peripheryWage(p) < 1;
  const slope = wageGap(p, 0.5 + h) - wageGap(p, 0.5 - h);
  return [
    ...(corner ? [{ lambda: 0, stable: true }] : []),
    ...left,
    { lambda: 0.5, stable: slope < 0 },
    ...left.map((q) => ({ lambda: 1 - q.lambda, stable: q.stable })).reverse(),
    ...(corner ? [{ lambda: 1, stable: true }] : []),
  ];
}

/** One Euler step of the migration dynamics dλ/dt = γ λ(1 − λ)(ω₁ − ω₂). */
export function migrate(p: CPParams, lambda: number, dt: number, gamma = 30): number {
  const next = lambda + dt * gamma * lambda * (1 - lambda) * wageGap(p, lambda);
  return Math.min(1, Math.max(0, next));
}
