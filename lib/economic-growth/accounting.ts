import { capitalPerWorker, outputPerWorker, outputPerWorkerPPP, periodAverage, pwtCodes, pwtName, pwtValue, type PwtYear } from './pwt';

/**
 * Growth accounting (Solow 1957) and development accounting (Hall and Jones
 * 1999, Caselli 2005) on the Penn World Table.
 *
 * With Y = A K^α (hL)^(1−α), output per worker y = Y/L grows at
 *   g_y = α g_k + (1 − α) g_h + g_A,
 * where k = K/L and h is human capital per worker. TFP growth g_A is what is
 * left over: the Solow residual.
 */

export interface GrowthAccount {
  code: string;
  name: string;
  t0: PwtYear;
  t1: PwtYear;
  alpha: number;
  /** Average annual growth rates (log points per year). */
  output: number;
  capital: number;
  human: number;
  /** Contributions to output growth, which add up to `output`. */
  fromCapital: number;
  fromHuman: number;
  tfp: number;
}

/**
 * Decompose growth of output per worker for a country between two PWT
 * years. α defaults to one minus the country's average labour share over
 * the period (PWT's labsh); pass a number to override it.
 */
export function growthAccount(code: string, t0: PwtYear, t1: PwtYear, alphaOverride?: number): GrowthAccount | null {
  const T = t1 - t0;
  if (T <= 0) return null;
  const y0 = outputPerWorker(code, t0);
  const y1 = outputPerWorker(code, t1);
  const k0 = capitalPerWorker(code, t0);
  const k1 = capitalPerWorker(code, t1);
  const h0 = pwtValue(code, 'hc', t0);
  const h1 = pwtValue(code, 'hc', t1);
  if (y0 == null || y1 == null || k0 == null || k1 == null || h0 == null || h1 == null) return null;
  const labsh = periodAverage(code, 'labsh', t0, t1);
  const alpha = alphaOverride ?? (labsh != null ? 1 - labsh : 1 / 3);
  const output = Math.log(y1 / y0) / T;
  const capital = Math.log(k1 / k0) / T;
  const human = Math.log(h1 / h0) / T;
  const fromCapital = alpha * capital;
  const fromHuman = (1 - alpha) * human;
  return { code, name: pwtName(code), t0, t1, alpha, output, capital, human, fromCapital, fromHuman, tfp: output - fromCapital - fromHuman };
}

/** PWT's own TFP growth (rtfpna) over the period, for comparison. */
export function pwtTfpGrowth(code: string, t0: PwtYear, t1: PwtYear): number | null {
  const a = pwtValue(code, 'tfpNA', t0);
  const b = pwtValue(code, 'tfpNA', t1);
  return a && b ? Math.log(b / a) / (t1 - t0) : null;
}

export interface LevelAccount {
  code: string;
  name: string;
  /** Output per worker relative to the reference country. */
  output: number;
  /** The three multiplicative factors, each relative to the reference: (K/Y)^(α/(1−α)), h, A. */
  capitalTerm: number;
  humanTerm: number;
  tfpTerm: number;
}

/**
 * Development accounting in the Klenow–Rodríguez-Clare form:
 *   y = (K/Y)^(α/(1−α)) · h · A^(1/(1−α)),
 * so each country's income relative to the reference splits exactly into a
 * capital-intensity term, a schooling term and a productivity term.
 */
export function levelAccount(code: string, ref: string, year: PwtYear, alpha = 1 / 3): LevelAccount | null {
  const parts = (c: string) => {
    const y = outputPerWorkerPPP(c, year);
    const ky = pwtValue(c, 'kyO', year);
    const h = pwtValue(c, 'hc', year);
    if (y == null || ky == null || h == null) return null;
    const capitalTerm = Math.pow(ky, alpha / (1 - alpha));
    return { y, capitalTerm, h, tfpTerm: y / (capitalTerm * h) };
  };
  const a = parts(code);
  const b = parts(ref);
  if (!a || !b) return null;
  return {
    code,
    name: pwtName(code),
    output: a.y / b.y,
    capitalTerm: a.capitalTerm / b.capitalTerm,
    humanTerm: a.h / b.h,
    tfpTerm: a.tfpTerm / b.tfpTerm,
  };
}

/**
 * Caselli's "success" measure: the share of the cross-country variance of
 * log output per worker that capital and schooling alone would produce if
 * every country had the same TFP.
 */
export function factorShareOfVariance(year: PwtYear, alpha = 1 / 3, ref = 'USA'): { success: number; n: number } {
  const rows = pwtCodes().flatMap((c) => {
    const r = levelAccount(c, ref, year, alpha);
    return r ? [r] : [];
  });
  const variance = (xs: number[]) => {
    const m = xs.reduce((s, v) => s + v, 0) / xs.length;
    return xs.reduce((s, v) => s + (v - m) ** 2, 0) / xs.length;
  };
  const logY = rows.map((r) => Math.log(r.output));
  const logKH = rows.map((r) => Math.log(r.capitalTerm * r.humanTerm));
  return { success: variance(logKH) / variance(logY), n: rows.length };
}

/** A country's average labour share over a period (PWT labsh), or null. */
export function periodLabourShare(code: string, t0: PwtYear, t1: PwtYear): number | null {
  return periodAverage(code, 'labsh', t0, t1);
}

/** Level accounts for every country with data, relative to the reference. */
export function allLevelAccounts(year: PwtYear, alpha = 1 / 3, ref = 'USA'): LevelAccount[] {
  return pwtCodes().flatMap((c) => {
    const r = levelAccount(c, ref, year, alpha);
    return r ? [r] : [];
  });
}

/**
 * Which story a growth account tells, for the demo's callout. A fall in
 * output per worker only reads as "inputs grew but the economy got less out
 * of them" when capital and schooling really did contribute positively and
 * the residual is negative.
 */
export type GrowthStory = 'decline-residual' | 'decline' | 'accumulation' | 'residual';

export function growthStory(g: GrowthAccount): GrowthStory {
  if (g.output <= 0) return g.tfp < 0 && g.fromCapital >= 0 && g.fromHuman >= 0 ? 'decline-residual' : 'decline';
  return g.tfp / g.output < 0.25 ? 'accumulation' : 'residual';
}
