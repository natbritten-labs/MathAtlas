import { MPD_BENCHMARKS, MPD_BENCHMARK_YEARS, MPD_SERIES, MPD_WORLD } from './data/maddison';

/**
 * Reading the Maddison Project data: long series as (year, value) points,
 * annual growth rates between two dates, and values at any year by
 * log-linear interpolation between estimates.
 */

export interface Point {
  year: number;
  value: number;
}

/** The long series for a country as points, in year order. */
export function seriesPoints(code: string): Point[] {
  const s = MPD_SERIES[code];
  if (!s) return [];
  const out: Point[] = [];
  s.early.forEach((year, i) => {
    const v = s.gdppc[i];
    if (v != null) out.push({ year, value: v });
  });
  for (let year = 1950; year <= 2022; year++) {
    const v = s.gdppc[s.early.length + year - 1950];
    if (v != null) out.push({ year, value: v });
  }
  return out;
}

/** World GDP per capita from the database's own aggregates (1820 on). */
export function worldPoints(): Point[] {
  return MPD_WORLD.years.flatMap((year, i) => {
    const v = MPD_WORLD.gdppc[i];
    return v == null ? [] : [{ year, value: v }];
  });
}

/** Average annual growth rate (as a fraction) from v0 to v1 over the years between. */
export function annualGrowth(v0: number, v1: number, years: number): number {
  if (!(v0 > 0) || !(v1 > 0) || !(years > 0)) return 0;
  return Math.pow(v1 / v0, 1 / years) - 1;
}

/**
 * The value at `year`, interpolating log-linearly between the nearest
 * estimates on either side. Null outside the series.
 */
export function valueAt(points: readonly Point[], year: number): number | null {
  if (points.length === 0 || year < points[0].year || year > points[points.length - 1].year) return null;
  let lo = 0;
  let hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (points[mid].year <= year) lo = mid;
    else hi = mid;
  }
  const a = points[lo];
  const b = points[hi];
  if (a.year === year) return a.value;
  if (b.year === year) return b.value;
  const t = (year - a.year) / (b.year - a.year);
  return Math.exp(Math.log(a.value) + t * (Math.log(b.value) - Math.log(a.value)));
}

/** A country's benchmark GDP per capita, or null. */
export function benchmark(code: string, year: (typeof MPD_BENCHMARK_YEARS)[number]): number | null {
  const c = MPD_BENCHMARKS[code];
  if (!c) return null;
  return c.gdppc[MPD_BENCHMARK_YEARS.indexOf(year)] ?? null;
}

/** A country's benchmark population (thousands), or null. */
export function benchmarkPop(code: string, year: (typeof MPD_BENCHMARK_YEARS)[number]): number | null {
  const c = MPD_BENCHMARKS[code];
  if (!c) return null;
  return c.pop[MPD_BENCHMARK_YEARS.indexOf(year)] ?? null;
}

export interface Ranked {
  code: string;
  name: string;
  value: number;
}

/** Countries with an estimate at a benchmark year, richest first. */
export function ranking(year: (typeof MPD_BENCHMARK_YEARS)[number]): Ranked[] {
  return Object.entries(MPD_BENCHMARKS)
    .flatMap(([code, c]) => {
      const v = c.gdppc[MPD_BENCHMARK_YEARS.indexOf(year)];
      return v == null ? [] : [{ code, name: c.name, value: v }];
    })
    .sort((a, b) => b.value - a.value);
}

/**
 * Growth over sliding windows: for each window ending at a year in the series,
 * the average annual growth over the preceding `span` years (log-linear
 * interpolation at the window's start).
 */
export function rollingGrowth(points: readonly Point[], span: number, step = 10): Point[] {
  if (points.length < 2) return [];
  const first = points[0].year;
  const last = points[points.length - 1].year;
  const out: Point[] = [];
  for (let end = Math.ceil((first + span) / step) * step; end <= last; end += step) {
    const a = valueAt(points, end - span);
    const b = valueAt(points, end);
    if (a != null && b != null) out.push({ year: end, value: annualGrowth(a, b, span) });
  }
  return out;
}
