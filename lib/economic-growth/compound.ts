import { MPD_BENCHMARKS } from './data/maddison';
import { benchmark } from './series';

/**
 * Compound growth: doubling times, the rule of 70, and races between
 * economies growing at different rates.
 */

/** Exact years to double at annual rate g (a fraction), compounding yearly. */
export function doublingTime(g: number): number {
  if (!(g > 0)) return Infinity;
  return Math.log(2) / Math.log(1 + g);
}

/** The rule of thumb: 70 divided by the growth rate in percent. */
export function ruleOf(numerator: number, g: number): number {
  if (!(g > 0)) return Infinity;
  return numerator / (100 * g);
}

/** Value after t years at rate g from v0. */
export function compound(v0: number, g: number, t: number): number {
  return v0 * Math.pow(1 + g, t);
}

/**
 * Years until an economy starting at `poor` growing at gPoor overtakes one
 * at `rich` growing at gRich. Infinity if it never does; 0 if already ahead.
 */
export function catchUpYears(poor: number, gPoor: number, rich: number, gRich: number): number {
  if (poor >= rich) return 0;
  if (!(poor > 0) || !(rich > 0)) return Infinity;
  const diff = Math.log(1 + gPoor) - Math.log(1 + gRich);
  if (diff <= 0) return Infinity;
  return Math.log(rich / poor) / diff;
}

/**
 * The constant rate that takes v0 to v1 in t years, and the outcome had the
 * rate been `delta` higher (delta in fractions, e.g. −0.01).
 */
export function counterfactual(v0: number, v1: number, t: number, delta: number): { rate: number; value: number } {
  const rate = Math.pow(v1 / v0, 1 / t) - 1;
  return { rate, value: compound(v0, rate + delta, t) };
}

export interface CountryIncome {
  code: string;
  name: string;
  value: number;
}

/** Countries of over a million people in 2022 with a 2022 Maddison estimate, excluding `exclude`. */
function incomes2022(exclude: string): CountryIncome[] {
  return Object.entries(MPD_BENCHMARKS).flatMap(([code, c]) => {
    const v = benchmark(code, 2022);
    if (v == null || code === exclude || (c.pop[11] ?? 0) < 1000) return [];
    return [{ code, name: c.name, value: v }];
  });
}

/** The country whose 2022 income per person is nearest (in log terms) to `value`. */
export function nearestIncome2022(value: number, exclude = 'USA'): CountryIncome {
  let best: CountryIncome = { code: '', name: '—', value: 0 };
  let bd = Infinity;
  for (const c of incomes2022(exclude)) {
    const d = Math.abs(Math.log(c.value / value));
    if (d < bd) {
      bd = d;
      best = c;
    }
  }
  return best;
}

/** The richest country in 2022 by income per person, among those of over a million people. */
export function richest2022(exclude = 'USA'): CountryIncome {
  return incomes2022(exclude).reduce((a, b) => (b.value > a.value ? b : a), { code: '', name: '—', value: 0 });
}
