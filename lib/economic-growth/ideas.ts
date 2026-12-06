/**
 * Ideas and growth.
 *
 * Romer (1990): ideas are nonrival, so A enters production for everyone at
 * once, and new ideas come from researchers: A' = θ L_A A. Growth of A is
 * θ L_A, proportional to the number of researchers (the "scale effect").
 *
 * Jones (1995): A' = θ L_A^λ A^φ. With φ < 1 ideas get harder to find, and
 * growth on a balanced path is g_A = λ n / (1 − φ): it depends on population
 * growth n, not on the level of research effort.
 */

export interface IdeasParams {
  /** Productivity of research θ. */
  theta: number;
  /** Duplication / stepping-on-toes parameter λ (0–1]. */
  lambda: number;
  /** Knowledge spillover φ: 1 is Romer, below 1 ideas get harder to find. */
  phi: number;
  /** Population growth, per year. */
  n: number;
  /** Share of people doing research. */
  researchShare: number;
  /** Initial population (arbitrary units). */
  L0: number;
}

export const DEFAULT_IDEAS: IdeasParams = { theta: 0.02, lambda: 1, phi: 0.5, n: 0.01, researchShare: 0.05, L0: 1 };

interface IdeasRow {
  t: number;
  logA: number;
  /** Growth rate of A (and of income per person), per year. */
  growth: number;
  logL: number;
}

export interface IdeasRun {
  rows: IdeasRow[];
  /** Year at which growth passed 100% a year, if it did. */
  explodedAt: number | null;
}

/** Long-run growth on the balanced path (finite only when φ < 1). */
export function balancedGrowth(p: IdeasParams): number {
  if (p.phi >= 1) return Infinity;
  return (p.lambda * p.n) / (1 - p.phi);
}

/**
 * Integrate log A forward: d(log A)/dt = θ (s L)^λ A^(φ−1). Stops early
 * if growth passes 100% a year, the sign of a finite-time explosion (φ > 1,
 * or φ = 1 with growing population).
 */
export function simulateIdeas(p: IdeasParams, T: number, logA0 = 0, dt = 0.25): IdeasRun {
  const rows: IdeasRow[] = [];
  let logA = logA0;
  const steps = Math.round(T / dt);
  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    const logL = Math.log(p.L0) + p.n * t;
    const growth = p.theta * Math.exp(p.lambda * (Math.log(p.researchShare) + logL) + (p.phi - 1) * logA);
    rows.push({ t, logA, growth, logL });
    if (!Number.isFinite(growth) || growth > 1) return { rows, explodedAt: t };
    logA += growth * dt;
  }
  return { rows, explodedAt: null };
}

/**
 * Replication with ideas: Y = A^σ K^α L^(1−α). Scaling capital and labour by
 * m multiplies output by m; scaling ideas too multiplies it by m^(1+σ).
 */
export function replicate(m: number, sigma: number, withIdeas: boolean): number {
  return withIdeas ? Math.pow(m, 1 + sigma) : m;
}

/**
 * Invention and market size. Each potential invention i has a fixed cost F_i;
 * once invented it can be sold to all L consumers. With linear demand
 * q = 1 − p per person and marginal cost c, the monopoly price is (1 + c)/2
 * and profit per consumer is (1 − c)²/4, so invention i happens if
 * L (1 − c)²/4 ≥ F_i. Costs are spread evenly on a log scale.
 */
export function inventionsMade(L: number, c: number, costs: readonly number[]): number {
  const perConsumer = ((1 - c) * (1 - c)) / 4;
  return costs.filter((F) => L * perConsumer >= F).length;
}

/** Fixed costs spread log-uniformly from lo to hi. */
export function costLadder(count: number, lo: number, hi: number): number[] {
  return Array.from({ length: count }, (_, i) => lo * Math.pow(hi / lo, count === 1 ? 0 : i / (count - 1)));
}

/**
 * Consumer surplus per person from the goods that exist: each invented good
 * gives (1 − p)²/2 at the monopoly price, and after its patent expires
 * (1 − c)²/2 at marginal cost.
 */
export function surplusPerPerson(made: number, c: number, patentExpired: boolean): number {
  const p = patentExpired ? c : (1 + c) / 2;
  return (made * (1 - p) * (1 - p)) / 2;
}

/**
 * Bloom, Jones, Van Reenen and Webb's (2020) accounting. Research
 * productivity is idea output (a growth rate g) per unit of research effort.
 * If effort rises `multiple`-fold over `years` while g goes from g0 to g1,
 * productivity falls by `factor` = multiple × g0 / g1, at `annual` (log
 * points per year). With constant growth at the average g, Jones's model
 * A′ = θ R^λ A^φ requires (1 − φ) g = λ g_R, so φ = 1 − λ g_R / g.
 */
export function researchProductivity(multiple: number, years: number, g0: number, g1: number, lambda = 1): { factor: number; annual: number; impliedPhi: number } {
  const m = Math.max(1e-9, multiple);
  const y = Math.max(1e-9, years);
  const a = Math.max(1e-9, g0);
  const b = Math.max(1e-9, g1);
  const factor = (m * a) / b;
  const gR = Math.log(m) / y;
  const g = (a + b) / 2;
  return { factor, annual: Math.log(factor) / y, impliedPhi: 1 - (lambda * gR) / g };
}

/**
 * Log-axis range [min, max] that holds all three lines of the research
 * productivity chart, each running from 1 at the start to its end value:
 * effort (multiple), idea output (g1/g0) and research productivity
 * (1/factor). Padded by 1.5× and never narrower than [0.5, 2].
 */
export function researchChartRange(multiple: number, g0: number, g1: number): [number, number] {
  const r = researchProductivity(multiple, 1, g0, g1);
  const ends = [Math.max(1e-9, multiple), Math.max(1e-9, g1) / Math.max(1e-9, g0), 1 / r.factor];
  return [Math.min(0.5, ...ends) / 1.5, Math.max(2, ...ends) * 1.5];
}
