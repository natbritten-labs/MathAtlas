/** Text formatting shared by the Kakeya Conjecture demos. */
export { grouped, num, plural, tenTo } from '@/components/SkolemProblem/shared/format';

/** An area or length to a fixed number of decimals, with a proper minus sign. */
export function fixed(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return '–';
  return x.toFixed(digits).replace(/^-/, '−');
}

/** A percentage, e.g. "12.5%". */
export function percent(x: number, digits = 1): string {
  if (!Number.isFinite(x)) return '–';
  return `${(100 * x).toFixed(digits)}%`;
}

/** Degrees from radians, e.g. "37.5°". */
export function degrees(rad: number, digits = 1): string {
  if (!Number.isFinite(rad)) return '–';
  return `${((rad * 180) / Math.PI).toFixed(digits)}°`;
}
