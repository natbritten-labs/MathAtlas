import { superscript } from '@/components/Complexity/shared/canvas';

/** Formatting helpers shared by the Does Randomness Help? demos. */

export const grouped = (n: number): string => n.toLocaleString('en-US');

/** A BigInt with thousands separators. */
export function groupedBig(n: bigint): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** A positive number given by its base-10 logarithm, as "46,341", "0.27", "3.1 × 10⁻⁵" or "1.3 × 10¹⁹". */
export function fromLog10(log10: number): string {
  if (log10 === -Infinity) return '0';
  if (log10 >= 7) {
    const whole = Math.floor(log10);
    const lead = 10 ** (log10 - whole);
    return lead >= 9.95 ? `1.0 × 10${superscript(whole + 1)}` : `${lead.toFixed(1)} × 10${superscript(whole)}`;
  }
  if (log10 >= 1) return grouped(Math.round(10 ** log10));
  if (log10 > -3) {
    const value = 10 ** log10;
    return value >= 0.1 ? value.toFixed(2) : value.toFixed(3);
  }
  const exponent = Math.floor(log10);
  const mantissa = 10 ** (log10 - exponent);
  if (mantissa >= 9.95) return `1.0 × 10${superscript(exponent + 1)}`;
  return `${mantissa.toFixed(1)} × 10${superscript(exponent)}`;
}

/** A probability: a percentage when it is large enough to read as one, otherwise in powers of ten. */
export function probability(value: number): string {
  if (value === 0) return '0';
  if (value >= 0.9995) return value === 1 ? '100%' : '> 99.9%';
  if (value >= 0.001) return `${(100 * value).toFixed(value >= 0.1 ? 0 : value >= 0.01 ? 1 : 2)}%`;
  return fromLog10(Math.log10(value));
}

/** A duration in everyday units, from seconds. */
export function duration(seconds: number): string {
  if (seconds < 1e-3) return 'under a millisecond';
  if (seconds < 1) return `${Math.round(seconds * 1000)} milliseconds`;
  if (seconds < 120) return `${Math.round(seconds)} seconds`;
  if (seconds < 7200) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 2 * 86400) return `${Math.round(seconds / 3600)} hours`;
  const years = seconds / (365.25 * 86400);
  if (years < 2) return `${Math.round(seconds / 86400)} days`;
  if (years < 1e6) return `${grouped(Math.round(years))} years`;
  return `${fromLog10(Math.log10(years))} years`;
}

export const MONO_FAMILY = 'ui-monospace, SFMono-Regular, Menlo, monospace';
