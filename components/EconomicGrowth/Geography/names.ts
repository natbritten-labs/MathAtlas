import { AJR_COLONIES } from '@/lib/economic-growth/data/ajr';
import { MPD_BENCHMARKS } from '@/lib/economic-growth/data/maddison';
import { WDI_COUNTRIES } from '@/lib/economic-growth/data/wdi';

const COLONY_NAMES = Object.fromEntries(AJR_COLONIES.map((c) => [c.code, c.name]));

/** A readable name for an ISO3 code from whichever dataset knows it. */
export function countryName(code: string): string {
  return MPD_BENCHMARKS[code]?.name ?? WDI_COUNTRIES[code]?.name ?? COLONY_NAMES[code] ?? code;
}
