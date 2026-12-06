import { PWT, PWT_YEARS, type PwtCountry } from './data/pwt';

/**
 * Reading the Penn World Table extract: a value at a benchmark year, output
 * and capital per worker, and averages of decade figures over a period.
 */

export type PwtYear = (typeof PWT_YEARS)[number];
type Field = Exclude<keyof PwtCountry, 'name' | 'ctfp2019'>;

export function pwtValue(code: string, field: Field, year: PwtYear): number | null {
  const c = PWT[code];
  if (!c) return null;
  return c[field][PWT_YEARS.indexOf(year)] ?? null;
}

/** Real GDP per person engaged, at constant national prices (for growth). */
export function outputPerWorker(code: string, year: PwtYear): number | null {
  const y = pwtValue(code, 'gdpNA', year);
  const pop = pwtValue(code, 'pop', year);
  const emp = pwtValue(code, 'emp', year);
  return y != null && pop != null && emp ? (y * pop) / emp : null;
}

/**
 * PWT 11.0's expenditure-side real GDP for Venezuela falls about sixtyfold
 * between 2010 and 2019 (rgdpe per person from $18,518 to $302), a product of
 * its price data during hyperinflation rather than a real fall of that size,
 * so it is left out of level comparisons in those years.
 */
const IMPLAUSIBLE_PPP_LEVELS: Record<string, readonly number[]> = { VEN: [2019, 2023] };

/** Real GDP per person engaged at chained PPPs (for comparing levels across countries). */
export function outputPerWorkerPPP(code: string, year: PwtYear): number | null {
  if (IMPLAUSIBLE_PPP_LEVELS[code]?.includes(year)) return null;
  const y = pwtValue(code, 'gdpE', year);
  const pop = pwtValue(code, 'pop', year);
  const emp = pwtValue(code, 'emp', year);
  return y != null && pop != null && emp ? (y * pop) / emp : null;
}

/** Capital per person engaged at constant national prices. */
export function capitalPerWorker(code: string, year: PwtYear): number | null {
  const y = outputPerWorker(code, year);
  const ky = pwtValue(code, 'kyNA', year);
  return y != null && ky != null ? y * ky : null;
}

/**
 * Mean of a decade-averaged field over the decades from t0 up to (not
 * including) t1, weighting each by the years it covers.
 */
export function periodAverage(code: string, field: 'inv' | 'labsh', t0: PwtYear, t1: PwtYear): number | null {
  let sum = 0;
  let w = 0;
  for (let i = 0; i < PWT_YEARS.length - 1; i++) {
    const a = PWT_YEARS[i];
    const b = PWT_YEARS[i + 1];
    if (a < t0 || a >= t1) continue;
    const v = pwtValue(code, field, a);
    if (v == null) continue;
    sum += v * (b - a);
    w += b - a;
  }
  return w > 0 ? sum / w : null;
}

export function pwtName(code: string): string {
  return PWT[code]?.name ?? code;
}

export function pwtCodes(): string[] {
  return Object.keys(PWT);
}

export { PWT_YEARS };
