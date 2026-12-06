/**
 * Business cycles: NBER recession dates, rules of thumb for spotting a
 * recession (two negative quarters, the Sahm rule), Okun's law, and the
 * depth of each downturn.
 */

import { NBER_RECESSIONS } from './data/history';
import { REAL_GDP_A } from './data/national-accounts';
import { annualAverage, ols, startYear, timeAt, valueAt, type Fit, type Series } from './series';

export interface Interval {
  start: number;
  end: number;
}

function monthToYear(m: string): number {
  return parseInt(m.slice(0, 4), 10) + (parseInt(m.slice(5, 7), 10) - 1) / 12;
}

function quarterToYear(q: string): number {
  return parseInt(q.slice(0, 4), 10) + (parseInt(q.slice(6), 10) - 1) / 4;
}

/** Recessions as decimal-year intervals from peak to trough, by month or by quarter. */
export function recessions(freq: 4 | 12 = 12): Interval[] {
  return NBER_RECESSIONS.map((r) =>
    freq === 12
      ? { start: monthToYear(r.peak), end: monthToYear(r.trough) }
      : { start: quarterToYear(r.peakQ), end: quarterToYear(r.troughQ) }
  );
}

/** Is decimal year t inside a recession (after the peak, up to and including the trough)? */
export function inRecession(t: number, freq: 4 | 12 = 12): boolean {
  return recessions(freq).some((r) => t > r.start + 1e-6 && t <= r.end + 1e-6);
}

/**
 * The "two consecutive quarters of falling real GDP" rule. Returns each run
 * of two or more negative quarters, from the first falling quarter to the
 * last.
 */
export function twoQuarterRule(gdp: Series): Interval[] {
  const out: Interval[] = [];
  let runStart = -1;
  let runLen = 0;
  for (let i = 1; i <= gdp.values.length; i++) {
    const v = gdp.values[i];
    const prev = gdp.values[i - 1];
    const falling = i < gdp.values.length && v !== null && prev !== null && v < prev;
    if (falling) {
      if (runLen === 0) runStart = i;
      runLen++;
    } else {
      if (runLen >= 2) out.push({ start: timeAt(gdp, runStart), end: timeAt(gdp, runStart + runLen - 1) });
      runLen = 0;
    }
  }
  return out;
}

/**
 * The Sahm rule indicator (Claudia Sahm, 2019): the three-month average
 * unemployment rate minus its lowest three-month average over the previous
 * twelve months. Returned as a monthly series.
 */
export function sahmIndicator(unrate: Series): Series {
  const ma: (number | null)[] = unrate.values.map((_, i) => {
    if (i < 2) return null;
    const w = [unrate.values[i], unrate.values[i - 1], unrate.values[i - 2]];
    if (w.some((x) => x === null)) {
      const ok = w.filter((x): x is number => x !== null);
      return ok.length >= 2 ? ok.reduce((a, b) => a + b, 0) / ok.length : null;
    }
    return ((w[0] as number) + (w[1] as number) + (w[2] as number)) / 3;
  });
  const values = ma.map((v, i) => {
    if (v === null || i < 14) return null;
    let low = Infinity;
    for (let k = i - 12; k < i; k++) {
      const x = ma[k];
      if (x !== null && x < low) low = x;
    }
    return Number.isFinite(low) ? v - low : null;
  });
  return { ...unrate, values };
}

/** Months at which a monthly indicator first crosses `threshold` (after `cooldown` months below it). */
export function triggers(indicator: Series, threshold: number, cooldown = 12): number[] {
  const out: number[] = [];
  let below = cooldown;
  indicator.values.forEach((v, i) => {
    if (v === null) return;
    if (v >= threshold - 1e-9) {
      if (below >= cooldown) out.push(timeAt(indicator, i));
      below = 0;
    } else below++;
  });
  return out;
}

export interface RuleScore {
  /** Recessions the rule flagged (signal between the peak and a year after the trough). */
  caught: number;
  missed: number;
  falseAlarms: number;
  /** Mean months from the NBER peak to the signal, over caught recessions. */
  meanLagMonths: number;
}

/**
 * Score a set of signal dates against the NBER recessions that lie within
 * [from, to). A signal counts for a recession if it falls between its peak
 * and twelve months after its trough.
 */
export function scoreSignals(signals: readonly number[], from: number, to: number): RuleScore {
  const recs = recessions(12).filter((r) => r.start >= from && r.start < to);
  const used = new Set<number>();
  let caught = 0;
  let lagSum = 0;
  for (const r of recs) {
    const idx = signals.findIndex((s, k) => !used.has(k) && s >= r.start - 1e-6 && s <= r.end + 1 + 1e-6);
    if (idx >= 0) {
      used.add(idx);
      caught++;
      lagSum += (signals[idx] - r.start) * 12;
    }
  }
  const inRange = signals.filter((s) => s >= from && s < to);
  const falseAlarms = inRange.filter((s) => !recs.some((r) => s >= r.start - 1e-6 && s <= r.end + 1 + 1e-6)).length;
  return { caught, missed: recs.length - caught, falseAlarms, meanLagMonths: caught ? lagSum / caught : NaN };
}

/**
 * When each rule could first be seen, so the two are compared fairly. A Sahm
 * trigger in month t is known when that month's jobs report comes out, early
 * the next month. Two falling quarters are known when the advance GDP estimate
 * for the second of them is published, about a month after it ends: half a
 * year plus a month after the first falling quarter begins.
 */
export const SAHM_RELEASE_MONTHS = 1;
export const GDP_RELEASE_MONTHS = 1;

export function sahmSignalDates(triggerMonths: readonly number[]): number[] {
  return triggerMonths.map((t) => t + SAHM_RELEASE_MONTHS / 12);
}

export function twoQuarterSignalDates(gdp: Series): number[] {
  return twoQuarterRule(gdp).map((r) => r.start + 0.5 + GDP_RELEASE_MONTHS / 12);
}

/** Turn interval starts into signal dates (for the two-quarter rule). */
export function intervalStarts(intervals: readonly Interval[]): number[] {
  return intervals.map((r) => r.start);
}

export interface OkunPoint {
  year: number;
  growth: number;
  du: number;
}

/**
 * Okun's law: each year's real GDP growth against the change in the annual
 * average unemployment rate, for years in [from, to].
 */
export function okunPoints(unrateMonthly: Series, from: number, to: number): OkunPoint[] {
  const u = annualAverage(unrateMonthly);
  const out: OkunPoint[] = [];
  for (let y = Math.max(from, startYear(u) + 1); y <= to; y++) {
    const g1 = valueAt(REAL_GDP_A, y);
    const g0 = valueAt(REAL_GDP_A, y - 1);
    const u1 = valueAt(u, y);
    const u0 = valueAt(u, y - 1);
    if (g1 === null || g0 === null || u1 === null || u0 === null) continue;
    out.push({ year: y, growth: (g1 / g0 - 1) * 100, du: u1 - u0 });
  }
  return out;
}

/** Fit Δu = a + b·growth; the growth that holds unemployment steady is −a/b. */
export function okunFit(pts: readonly OkunPoint[]): Fit & { stableGrowth: number } {
  const fit = ols(
    pts.map((p) => p.growth),
    pts.map((p) => p.du)
  );
  return { ...fit, stableGrowth: fit.slope !== 0 ? -fit.intercept / fit.slope : NaN };
}

/** Peak-to-trough change (percent) of a quarterly series across each NBER recession it covers. */
export function recessionDepths(gdp: Series): { start: number; end: number; change: number }[] {
  return recessions(4)
    .filter((r) => r.start >= startYear(gdp))
    .map((r) => {
      let peak = -Infinity;
      let low = Infinity;
      // the true peak can sit a quarter off the NBER quarter; search a small window
      for (let t = r.start - 0.25; t <= r.start + 0.25 + 1e-9; t += 0.25) peak = Math.max(peak, valueAt(gdp, t) ?? -Infinity);
      for (let t = r.start; t <= r.end + 0.25 + 1e-9; t += 0.25) low = Math.min(low, valueAt(gdp, t) ?? Infinity);
      return { start: r.start, end: r.end, change: Number.isFinite(peak) && Number.isFinite(low) ? (low / peak - 1) * 100 : NaN };
    })
    .filter((d) => Number.isFinite(d.change));
}
