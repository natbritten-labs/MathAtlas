import { WDI_COUNTRIES, WDI_VITAL, WDI_VITAL_YEARS, WDI_YEARS } from './data/wdi';
import { ols } from './regression';

/**
 * The demographic transition and the quantity–quality trade-off.
 */

/** Logistic step from `from` to `to`, centred on `mid`, taking about `width` years. */
function logistic(t: number, from: number, to: number, mid: number, width: number): number {
  return from + (to - from) / (1 + Math.exp(-(t - mid) / Math.max(1e-6, width / 4)));
}

export interface TransitionParams {
  /** Year the death rate is halfway down. */
  deathMid: number;
  /** How many years after the death rate the birth rate follows. */
  lag: number;
  /** Years each decline takes (roughly 10% to 90%). */
  width: number;
  /** Starting and finishing rates per thousand. */
  preBirth: number;
  preDeath: number;
  postBirth: number;
  postDeath: number;
}

export const DEFAULT_TRANSITION: TransitionParams = { deathMid: 1900, lag: 60, width: 80, preBirth: 38, preDeath: 35, postBirth: 11, postDeath: 10 };

export interface TransitionRow {
  year: number;
  births: number;
  deaths: number;
  /** Population, starting from 1. */
  pop: number;
}

export function simulateTransition(p: TransitionParams, from: number, to: number): TransitionRow[] {
  const rows: TransitionRow[] = [];
  let pop = 1;
  for (let year = from; year <= to; year++) {
    const births = logistic(year, p.preBirth, p.postBirth, p.deathMid + p.lag, p.width);
    const deaths = logistic(year, p.preDeath, p.postDeath, p.deathMid, p.width);
    rows.push({ year, births, deaths, pop });
    pop *= 1 + (births - deaths) / 1000;
  }
  return rows;
}

/**
 * The quantity–quality trade-off (Becker and Lewis 1973; Galor and Weil 2000).
 * A household spends a share γ of its time on children; each child costs τ
 * of time plus education e, and a child's human capital is (e + θ)^η. It
 * maximises ln n + η ln(e + θ) subject to n (τ + e) = γ, which gives
 *   e* = max(0, (η τ − θ) / (1 − η)),  n* = γ / (τ + e*).
 * At low wages a subsistence need c̃ caps the time parents can spare:
 * γ_eff = min(γ, 1 − c̃ / w), so fertility first rises with income.
 */
export interface QQParams {
  /** Wage (income per unit of time). */
  wage: number;
  /** Return to education η (0–0.95). */
  eta: number;
  gamma: number;
  tau: number;
  theta: number;
  subsistence: number;
}

export const DEFAULT_QQ: QQParams = { wage: 3, eta: 0.3, gamma: 0.4, tau: 0.08, theta: 0.02, subsistence: 1 };

export function quantityQuality(p: QQParams): { children: number; education: number; timeShare: number } {
  const eta = Math.min(0.95, Math.max(0, p.eta));
  const education = Math.max(0, (eta * p.tau - p.theta) / (1 - eta));
  const timeShare = Math.max(0, Math.min(p.gamma, 1 - p.subsistence / Math.max(p.wage, 1e-9)));
  return { children: timeShare / (p.tau + education), education, timeShare };
}

export interface FertilityPoint {
  code: string;
  name: string;
  region: number;
  gdp: number;
  tfr: number;
  le: number | null;
  pop: number | null;
}

/** Countries with GDP and fertility at the given WDI year. */
export function fertilitySnapshot(year: (typeof WDI_YEARS)[number]): FertilityPoint[] {
  const i = WDI_YEARS.indexOf(year);
  return Object.entries(WDI_COUNTRIES).flatMap(([code, c]) => {
    const gdp = c.gdp[i];
    const tfr = c.tfr[i];
    if (gdp == null || tfr == null) return [];
    return [{ code, name: c.name, region: c.region, gdp, tfr, le: c.le[i], pop: c.pop[i] }];
  });
}

/** Elasticity of fertility with respect to income across countries: slope of log TFR on log GDP. */
export function fertilityElasticity(points: readonly FertilityPoint[]): { slope: number; r2: number } | null {
  const fit = ols(points.map((p) => Math.log(p.tfr)), [points.map((p) => Math.log(p.gdp))]);
  return fit ? { slope: fit.coef[1], r2: fit.r2 } : null;
}


/**
 * Root-mean-square miss (per thousand) between the model's birth and death
 * rates and a country's WDI series, 1960–2023, over years with data.
 */
export function transitionMiss(p: TransitionParams, code: string): number | null {
  const v = WDI_VITAL[code];
  if (!v) return null;
  const rows = simulateTransition(p, WDI_VITAL_YEARS.from, WDI_VITAL_YEARS.to);
  let sum = 0;
  let n = 0;
  rows.forEach((r, i) => {
    const b = v.births[i];
    const d = v.deaths[i];
    if (b != null) {
      sum += (r.births - b) ** 2;
      n++;
    }
    if (d != null) {
      sum += (r.deaths - d) ** 2;
      n++;
    }
  });
  return n ? Math.sqrt(sum / n) : null;
}
