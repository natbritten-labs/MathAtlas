import { pwtCodes, pwtName, pwtValue, type PwtYear } from './pwt';
import { correlation } from './regression';

/**
 * Easterly, Kremer, Pritchett and Summers (1993), "Good policy or good
 * luck?": a country's growth in one decade says little about its growth in
 * the next, although its policies and characteristics persist.
 */

export const DECADES: [PwtYear, PwtYear][] = [
  [1960, 1970],
  [1970, 1980],
  [1980, 1990],
  [1990, 2000],
  [2000, 2010],
  [2010, 2019],
];

export function decadeGrowth(code: string, [a, b]: [PwtYear, PwtYear]): number | null {
  const y0 = pwtValue(code, 'gdpNA', a);
  const y1 = pwtValue(code, 'gdpNA', b);
  return y0 && y1 ? Math.log(y1 / y0) / (b - a) : null;
}

export interface PersistencePoint {
  code: string;
  name: string;
  x: number;
  y: number;
}

/** Growth in decade i against decade j, for countries with both. */
export function growthPairs(i: number, j: number): PersistencePoint[] {
  return pwtCodes().flatMap((code) => {
    const x = decadeGrowth(code, DECADES[i]);
    const y = decadeGrowth(code, DECADES[j]);
    return x == null || y == null ? [] : [{ code, name: pwtName(code), x, y }];
  });
}

/** Investment share in decade i against decade j. */
export function investmentPairs(i: number, j: number): PersistencePoint[] {
  return pwtCodes().flatMap((code) => {
    const x = pwtValue(code, 'inv', DECADES[i][0]);
    const y = pwtValue(code, 'inv', DECADES[j][0]);
    return x == null || y == null ? [] : [{ code, name: pwtName(code), x, y }];
  });
}

export function pairCorrelation(points: readonly PersistencePoint[]): number {
  return correlation(
    points.map((p) => p.x),
    points.map((p) => p.y),
  );
}


/**
 * The fastest and slowest average growth over any `span`-year window of an
 * annual series (log points per year), with the window's start year.
 */
export function extremeWindows(points: readonly { year: number; value: number }[], span: number): { best: { start: number; rate: number }; worst: { start: number; rate: number } } | null {
  const byYear = new Map(points.map((p) => [p.year, p.value]));
  let best: { start: number; rate: number } | null = null;
  let worst: { start: number; rate: number } | null = null;
  for (const p of points) {
    const end = byYear.get(p.year + span);
    if (end == null) continue;
    const rate = Math.log(end / p.value) / span;
    if (!best || rate > best.rate) best = { start: p.year, rate };
    if (!worst || rate < worst.rate) worst = { start: p.year, rate };
  }
  return best && worst ? { best, worst } : null;
}

/**
 * Square axis limits for a decade-against-decade scatter: the default range,
 * widened in whole steps until every point fits, so no country falls off
 * the chart (Kuwait, Liberia or Equatorial Guinea in their boom and bust
 * decades, for example).
 */
export function pairAxis(points: readonly PersistencePoint[], base: readonly [number, number], step: number): [number, number] {
  let lo = base[0];
  let hi = base[1];
  for (const p of points) {
    if (Math.min(p.x, p.y) < lo) lo = Math.floor(Math.min(p.x, p.y) / step) * step;
    if (Math.max(p.x, p.y) > hi) hi = Math.ceil(Math.max(p.x, p.y) / step) * step;
  }
  return [lo, hi];
}
