import { superscript } from '@/components/Complexity/shared/canvas';

/** Formatting helpers shared by the Would a Quantum Computer Help? demos. */

export const grouped = (n: number): string => n.toLocaleString('en-US');

/** A positive number given by its base-10 logarithm: "46,341", "3.1 × 10¹⁹". */
export function fromLog10(log10: number): string {
  if (log10 < 6) {
    const value = 10 ** log10;
    return value >= 100 ? grouped(Math.round(value)) : value >= 10 ? value.toFixed(0) : value.toFixed(1);
  }
  const whole = Math.floor(log10);
  const lead = 10 ** (log10 - whole);
  return lead >= 9.95 ? `1.0 × 10${superscript(whole + 1)}` : `${lead.toFixed(1)} × 10${superscript(whole)}`;
}

export const percent = (p: number): string => {
  if (p > 0 && p < 0.001) return '< 0.1%';
  if (p < 1 && p > 0.999) return '> 99.9%';
  return `${(100 * p).toFixed(p < 0.1 || p > 0.99 ? 1 : 0)}%`;
};

export const SECONDS = {
  hour: 3600,
  day: 86400,
  year: 365.25 * 86400,
  /** About 13.8 billion years. */
  universe: 13.8e9 * 365.25 * 86400,
};

/** A duration in everyday units, from the base-10 logarithm of a number of seconds. */
export function durationFromLog10(log10Seconds: number): string {
  if (log10Seconds < -6) return 'under a microsecond';
  const seconds = 10 ** log10Seconds;
  if (seconds < 1e-3) return `${Math.round(seconds * 1e6)} microseconds`;
  if (seconds < 1) return `${Math.round(seconds * 1000)} milliseconds`;
  if (seconds < 120) return `${seconds < 10 ? seconds.toFixed(1) : Math.round(seconds)} seconds`;
  if (seconds < 2 * SECONDS.hour) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 2 * SECONDS.day) return `${Math.round(seconds / SECONDS.hour)} hours`;
  if (seconds < 2 * SECONDS.year) return `${Math.round(seconds / SECONDS.day)} days`;
  const log10Years = log10Seconds - Math.log10(SECONDS.year);
  if (log10Years < 6) return `${grouped(Math.round(10 ** log10Years))} years`;
  return `${fromLog10(log10Years)} years`;
}

/** The bits of item number `index` among 2ⁿ, most significant first. */
export function bitString(index: number, bits: number): string {
  return index.toString(2).padStart(bits, '0');
}
