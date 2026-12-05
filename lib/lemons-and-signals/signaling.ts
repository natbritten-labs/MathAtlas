/**
 * Spence’s job-market signaling. Workers are either low or high productivity
 * (worth `low` or `high` to any employer); a share `shareHigh` are high.
 * Education adds nothing to productivity but costs `costLow` or `costHigh`
 * per unit, cheaper for the able (costHigh < costLow: single crossing).
 * Competitive employers pay the expected productivity given what they see.
 *
 * In a separating equilibrium only high types reach the requirement e*. The
 * low type must not want to mimic, high − costLow·e* ≤ low, and the high type
 * must want to signal, high − costHigh·e* ≥ low, so e* lies in
 * [Δ/costLow, Δ/costHigh] with Δ = high − low. The least-cost (Riley)
 * equilibrium e* = Δ/costLow is the one that survives the intuitive criterion.
 */

export interface SpenceModel {
  low: number;
  high: number;
  costLow: number;
  costHigh: number;
  shareHigh: number;
}

/** Education levels e* that support a separating equilibrium. */
export function separatingRange(m: SpenceModel): [number, number] {
  const gap = m.high - m.low;
  return [gap / m.costLow, gap / m.costHigh];
}

/** The cheapest separating requirement. */
export function leastCostSeparating(m: SpenceModel): number {
  return (m.high - m.low) / m.costLow;
}

/** The wage when employers cannot tell the types apart. */
export function poolingWage(m: SpenceModel): number {
  return m.low + m.shareHigh * (m.high - m.low);
}

/**
 * Highest common education level in a pooling equilibrium, supported by the
 * belief that anyone with less education is a low type: the low type must
 * still prefer pooling to dropping to zero education at the low wage.
 */
export function poolingMax(m: SpenceModel): number {
  return (poolingWage(m) - m.low) / m.costLow;
}

export type RequirementOutcome = 'separating' | 'everyone' | 'nobody';

/**
 * Suppose employers pay `high` to anyone with education ≥ e* and `low`
 * otherwise. Who meets the requirement? An indifferent high type signals and
 * an indifferent low type does not, the usual convention at the edges of the
 * separating range. Only the separating case confirms the employers’ beliefs.
 */
export function requirementChoices(m: SpenceModel, eStar: number): { high: boolean; low: boolean; outcome: RequirementOutcome } {
  const high = m.high - m.costHigh * eStar >= m.low - 1e-12;
  const low = m.high - m.costLow * eStar > m.low + 1e-12;
  const outcome: RequirementOutcome = high && low ? 'everyone' : high ? 'separating' : 'nobody';
  return { high, low, outcome };
}

/** Each type’s payoff (wage minus education cost) in the separating equilibrium with requirement e*. */
export function separatingPayoffs(m: SpenceModel, eStar: number): { high: number; low: number } {
  return { high: m.high - m.costHigh * eStar, low: m.low };
}

/**
 * The intuitive criterion’s test of a pooling equilibrium at education ep:
 * education levels a low type would never choose even if paid `high`, but a
 * high type would if believed. A non-empty interval breaks the pool.
 */
export function intuitiveDeviation(m: SpenceModel, ep: number): [number, number] {
  const w = poolingWage(m);
  return [ep + (m.high - w) / m.costLow, ep + (m.high - w) / m.costHigh];
}

/**
 * Continuous types, as in a population of peacocks: quality θ uniform on
 * [lo, hi], a display s costs s / θ^γ, and the payoff is perceived quality
 * minus cost. The least-cost fully separating schedule solves s′(θ) = θ^γ with
 * s(lo) = 0, so the weakest bird does not display at all.
 */
export interface DisplayModel {
  lo: number;
  hi: number;
  /** how much faster display costs fall with quality */
  gamma: number;
}

export function displaySchedule(m: DisplayModel, theta: number): number {
  const g = m.gamma + 1;
  return (Math.pow(theta, g) - Math.pow(m.lo, g)) / g;
}

/** What the display costs a bird of quality θ. */
export function displayCost(m: DisplayModel, theta: number): number {
  return displaySchedule(m, theta) / Math.pow(theta, m.gamma);
}

/** Average cost of display across the population (Simpson’s rule). */
export function meanDisplayCost(m: DisplayModel, steps = 200): number {
  const n = steps % 2 ? steps + 1 : steps;
  const h = (m.hi - m.lo) / n;
  let s = displayCost(m, m.lo) + displayCost(m, m.hi);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * displayCost(m, m.lo + i * h);
  return (s * h) / 3 / (m.hi - m.lo);
}
