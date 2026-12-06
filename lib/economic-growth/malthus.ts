/**
 * The Malthusian model. Output comes from a fixed stock of land and labour,
 * so income per person falls as population grows: y = A (X / N)^β with land
 * X = 1 and land's share β. Births rise and deaths fall with income, so
 * population grows whenever income is above the level where they balance.
 *
 * Rates are per thousand people per year:
 *   b(y) = birthScale · B̄ · (y / ȳ)^εb    d(y) = deathScale · D̄ · (y / ȳ)^(−εd)
 * with B̄ = D̄ = 30 at the reference income ȳ.
 */

export const REFERENCE_INCOME = 1200; // 2011 $ a year, about England's level before the Black Death
const BASE_RATE = 30; // births and deaths per thousand at the reference income

export interface MalthusParams {
  /** Productivity A (multiplies output at every population). */
  tech: number;
  /** Land's share of output, β (0.2–0.6). */
  landShare: number;
  /** Elasticity of births with respect to income. */
  birthElasticity: number;
  /** Elasticity of deaths with respect to income (deaths fall as income rises). */
  deathElasticity: number;
  /** Multiplies the birth schedule (later marriage < 1). */
  birthScale: number;
  /** Multiplies the death schedule (a deadlier disease environment > 1). */
  deathScale: number;
  /** Annual growth rate of A, as a fraction. */
  techGrowth: number;
}

export const DEFAULT_MALTHUS: MalthusParams = {
  tech: 1,
  landShare: 0.4,
  birthElasticity: 0.6,
  deathElasticity: 1.0,
  birthScale: 1,
  deathScale: 1,
  techGrowth: 0,
};

export function birthRate(p: MalthusParams, y: number): number {
  return p.birthScale * BASE_RATE * Math.pow(Math.max(y, 1e-9) / REFERENCE_INCOME, p.birthElasticity);
}

export function deathRate(p: MalthusParams, y: number): number {
  return p.deathScale * BASE_RATE * Math.pow(Math.max(y, 1e-9) / REFERENCE_INCOME, -p.deathElasticity);
}

/** Income per person at population N (millions), with A scaled so N = 1 gives ȳ when A = 1. */
export function incomeAt(p: MalthusParams, tech: number, N: number): number {
  return REFERENCE_INCOME * tech * Math.pow(1 / Math.max(N, 1e-9), p.landShare);
}

/** The income at which births equal deaths: ȳ (deathScale / birthScale)^(1/(εb+εd)). */
export function equilibriumIncome(p: MalthusParams): number {
  return REFERENCE_INCOME * Math.pow(p.deathScale / p.birthScale, 1 / (p.birthElasticity + p.deathElasticity));
}

/** The population that the land supports at the equilibrium income, for productivity A. */
export function equilibriumPopulation(p: MalthusParams, tech = p.tech): number {
  const ratio = (REFERENCE_INCOME * tech) / equilibriumIncome(p);
  return Math.pow(ratio, 1 / p.landShare);
}

/**
 * With A growing at g, population ends up growing at g/β and income settles
 * where births exceed deaths by exactly that: solved numerically.
 */
export function movingEquilibriumIncome(p: MalthusParams): number {
  const target = (1000 * p.techGrowth) / p.landShare; // per thousand
  let lo = 1;
  let hi = 1e7;
  for (let i = 0; i < 200; i++) {
    const mid = Math.sqrt(lo * hi);
    if (birthRate(p, mid) - deathRate(p, mid) < target) lo = mid;
    else hi = mid;
  }
  return Math.sqrt(lo * hi);
}

/**
 * Population beyond which the year-by-year demo stops: under sustained
 * progress numbers would otherwise grow until they overflow.
 */
export const POPULATION_CAP = 1e6;

/** Share of the population that survives the demo's plague: a third die. */
export const PLAGUE_SURVIVORS = 2 / 3;

export interface MalthusState {
  year: number;
  tech: number;
  /** Population, in units where N = 1 at the reference income and A = 1. */
  pop: number;
}

export interface MalthusShock {
  year: number;
  /** Fraction of the population killed at once. */
  kill?: number;
  /** Multiply productivity by this factor. */
  techJump?: number;
  /** From this year, multiply the death schedule by this (until `until`). */
  deathScale?: number;
  until?: number;
}

/** Advance one year. Population growth is (b − d)/1000, clamped so it stays positive. */
export function step(p: MalthusParams, s: MalthusState, deathScale = p.deathScale): MalthusState {
  const y = incomeAt(p, s.tech, s.pop);
  const q = { ...p, deathScale };
  const growth = Math.max(-0.5, Math.min(0.5, (birthRate(q, y) - deathRate(q, y)) / 1000));
  return { year: s.year + 1, tech: s.tech * (1 + p.techGrowth), pop: Math.max(1e-6, s.pop * (1 + growth)) };
}

export interface MalthusRow extends MalthusState {
  income: number;
  births: number;
  deaths: number;
}

/** Run from `start` for `years` years, applying shocks in their years. */
export function simulate(p: MalthusParams, start: MalthusState, years: number, shocks: readonly MalthusShock[] = []): MalthusRow[] {
  const rows: MalthusRow[] = [];
  let s = { ...start };
  for (let t = 0; t <= years; t++) {
    let scale = p.deathScale;
    for (const sh of shocks) {
      if (sh.year === s.year) {
        if (sh.kill) s = { ...s, pop: s.pop * (1 - Math.min(0.95, Math.max(0, sh.kill))) };
        if (sh.techJump) s = { ...s, tech: s.tech * sh.techJump };
      }
      if (sh.deathScale && s.year >= sh.year && s.year < (sh.until ?? Infinity)) scale *= sh.deathScale;
    }
    const q = { ...p, deathScale: scale };
    const income = incomeAt(p, s.tech, s.pop);
    rows.push({ ...s, income, births: birthRate(q, income), deaths: deathRate(q, income) });
    if (t < years) s = step(p, s, scale);
  }
  return rows;
}

/** A state sitting at the equilibrium for the given parameters. */
export function equilibriumState(p: MalthusParams, year: number): MalthusState {
  return { year, tech: p.tech, pop: equilibriumPopulation(p) };
}
