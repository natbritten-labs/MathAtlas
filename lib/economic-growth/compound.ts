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
