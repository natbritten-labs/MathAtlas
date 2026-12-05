import { MPD_BENCHMARKS, MPD_BENCHMARK_YEARS } from './data/maddison';
import { PWT_YEARS, periodAverage, pwtCodes, pwtName, pwtValue, type PwtYear } from './pwt';
import { ols, type OlsFit } from './regression';

/**
 * Convergence regressions: average annual growth over a period against the
 * log of income at its start, with or without controls for the things the
 * Solow model says set each country's own steady state.
 */

export interface CountryObs {
  code: string;
  name: string;
  /** log GDP per person at the start (chained PPPs). */
  logY0: number;
  /** Average annual growth of GDP per person, as a fraction (log points / years). */
  growth: number;
  /** Average investment share of GDP over the period. */
  inv: number | null;
  /** Average annual population growth over the period. */
  popGrowth: number | null;
  /** Human capital index at the start. */
  hc0: number | null;
}

/** Every PWT country with GDP data at both ends of [t0, t1]. */
export function convergenceSample(t0: PwtYear, t1: PwtYear): CountryObs[] {
  const T = t1 - t0;
  const out: CountryObs[] = [];
  for (const code of pwtCodes()) {
    const y0 = pwtValue(code, 'gdpE', t0);
    const a0 = pwtValue(code, 'gdpNA', t0);
    const a1 = pwtValue(code, 'gdpNA', t1);
    if (y0 == null || a0 == null || a1 == null || T <= 0) continue;
    const p0 = pwtValue(code, 'pop', t0);
    const p1 = pwtValue(code, 'pop', t1);
    out.push({
      code,
      name: pwtName(code),
      logY0: Math.log(y0),
      growth: Math.log(a1 / a0) / T,
      inv: periodAverage(code, 'inv', t0, t1),
      popGrowth: p0 && p1 ? Math.log(p1 / p0) / T : null,
      hc0: pwtValue(code, 'hc', t0),
    });
  }
  return out;
}

export type Control = 'inv' | 'popGrowth' | 'hc0';

export interface ConvergenceFit {
  sample: CountryObs[];
  fit: OlsFit;
  /** Coefficient on log initial income. */
  beta: number;
  betaSe: number;
  /** Implied speed of convergence λ (per year) and half-life. */
  lambda: number;
  halfLife: number;
}

/** Turn a growth-on-log-income slope over T years into Barro's λ: β = −(1 − e^(−λT))/T. */
export function impliedLambda(beta: number, T: number): number {
  const inside = 1 + beta * T;
  if (inside <= 0) return Infinity;
  return -Math.log(inside) / T;
}

/**
 * Regress growth on log initial income plus the chosen controls (each
 * entered as in Mankiw, Romer and Weil: log investment share, log(n + 0.05),
 * log human capital). Countries missing a chosen control are dropped.
 */
export function convergenceFit(sample: readonly CountryObs[], controls: readonly Control[], T: number): ConvergenceFit | null {
  const used = sample.filter((c) => controls.every((k) => c[k] != null && (k !== 'popGrowth' || (c.popGrowth as number) + 0.05 > 0)));
  const col = (k: Control) =>
    used.map((c) => (k === 'inv' ? Math.log(c.inv as number) : k === 'popGrowth' ? Math.log((c.popGrowth as number) + 0.05) : Math.log(c.hc0 as number)));
  const fit = ols(
    used.map((c) => c.growth),
    [used.map((c) => c.logY0), ...controls.map(col)],
  );
  if (!fit) return null;
  const beta = fit.coef[1];
  const lambda = impliedLambda(beta, T);
  return { sample: used, fit, beta, betaSe: fit.se[1], lambda, halfLife: lambda > 0 && Number.isFinite(lambda) ? Math.log(2) / lambda : Infinity };
}

/** Baumol's (1986) sixteen rich countries, from Maddison's 1982 list. */
export const BAUMOL_16 = ['AUS', 'AUT', 'BEL', 'CAN', 'DNK', 'FIN', 'FRA', 'DEU', 'ITA', 'JPN', 'NLD', 'NOR', 'SWE', 'CHE', 'GBR', 'USA'];

/**
 * De Long's (1988) sample: countries that looked equally promising in 1870,
 * chosen without knowing how they would turn out. He dropped Japan and added
 * Argentina, Chile, East Germany, Ireland, New Zealand, Portugal and Spain;
 * East Germany has no separate series in the Maddison Project, so it is left out.
 */
export const DE_LONG = [...BAUMOL_16.filter((c) => c !== 'JPN'), 'ARG', 'CHL', 'IRL', 'NZL', 'PRT', 'ESP'];

export interface HistoricObs {
  code: string;
  name: string;
  logY0: number;
  growth: number;
}

/** GDP per capita in 1870 and growth 1870–1980 from the Maddison Project, for a list of countries. */
export function historicSample(codes: readonly string[], from: (typeof MPD_BENCHMARK_YEARS)[number] = 1870, to: (typeof MPD_BENCHMARK_YEARS)[number] = 1980): HistoricObs[] {
  const i0 = MPD_BENCHMARK_YEARS.indexOf(from);
  const i1 = MPD_BENCHMARK_YEARS.indexOf(to);
  return codes.flatMap((code) => {
    const c = MPD_BENCHMARKS[code];
    const a = c?.gdppc[i0];
    const b = c?.gdppc[i1];
    if (a == null || b == null) return [];
    return [{ code, name: c.name, logY0: Math.log(a), growth: Math.log(b / a) / (to - from) }];
  });
}

export { PWT_YEARS };
