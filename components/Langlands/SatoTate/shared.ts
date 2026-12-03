/** Small helpers shared by the Sato–Tate demos. */

import { getCurve } from '@/lib/langlands/elliptic';
import { AngleAccumulator } from '@/lib/langlands/sato-tate-sampling';

/** Curves offered in the demos: five without complex multiplication, three with. */
const NON_CM_CURVES = ['11a', '14a', '15a', '37a', '389a'] as const;
const CM_CURVES = ['27a', '32a', '36a'] as const;

export const CURVE_OPTIONS = [
  ...NON_CM_CURVES.map((value) => ({ value: value as string, label: value as string })),
  ...CM_CURVES.map((value) => ({ value: value as string, label: `${value} (CM)` })),
];

export function hasCM(label: string): boolean {
  return getCurve(label).cm !== undefined;
}

/** An accumulator for a catalogue curve with its first `prefill` good primes already in. */
export function startAccumulator(
  label: string,
  limit: number,
  prefill: number,
  options: { historyStride?: number } = {},
): AngleAccumulator {
  const acc = new AngleAccumulator(getCurve(label).curve, limit, options);
  acc.advance(prefill);
  return acc;
}

/** A decimal with a real minus sign and a fixed number of places; −0 prints as 0. */
export function fixed(v: number, digits = 3): string {
  const text = Math.abs(v).toFixed(digits);
  return v < 0 && Number(text) !== 0 ? `−${text}` : text;
}

/** 1228 → "1,228". */
export function count(v: number): string {
  return v.toLocaleString('en-US');
}

/** 0.5012 → "50.1%". */
export function percent(v: number, digits = 1): string {
  return `${(100 * v).toFixed(digits)}%`;
}

/** Eight colours for the symmetric powers k = 1 … 8. */
export const POWER_COLOURS = ['#38bdf8', '#fbbf24', '#a78bfa', '#f472b6', '#a3e635', '#2dd4bf', '#fb923c', '#e2e8f0'];

/** The colour of the second curve in a comparison. */
export const SECOND_CURVE = '#e879f9';
export const SECOND_CURVE_SOFT = 'rgba(232, 121, 249, 0.16)';
