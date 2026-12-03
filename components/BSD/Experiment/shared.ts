'use client';

/**
 * Shared pieces for the three "The Experiment" demos: the curves of smallest conductor with
 * ranks 0 to 4, number formatting that never prints NaN, and ticks for axes labelled in X while
 * plotted in log log X.
 */
import { SERIES } from '../shared/canvas';

/** The curves of smallest conductor with ranks 0, 1, 2, 3 and 4 (11a3 shares its counts with 11a1). */
export const RANK_LADDER = ['11a1', '37a1', '389a1', '5077a1', '234446a1'] as const;
export type LadderId = (typeof RANK_LADDER)[number];

/** A colour per rank, so a curve keeps its colour across the three demos. */
export const RANK_COLOUR = [SERIES[0], SERIES[1], SERIES[2], SERIES[3], SERIES[4]];

/** A number to `digits` decimals with a true minus sign, or "—" when it is not finite. */
export function fmt(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  const text = Math.abs(value).toFixed(digits);
  const negative = value < 0 && Number(text) !== 0;
  return `${negative ? '−' : ''}${text}`;
}

/** A signed whole number: +3, −2, 0. */
export function signed(n: number): string {
  return n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0';
}

/** Thousands separators without locale differences between server and browser. */
export function grouped(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** "10³" style labels for powers of ten; plain digits up to 100. */
export function powerOfTen(X: number): string {
  const e = Math.round(Math.log10(X));
  if (Math.abs(10 ** e - X) > 1e-6 * X) return grouped(X);
  if (e <= 2) return String(10 ** e);
  return `10${'⁰¹²³⁴⁵⁶⁷⁸⁹'[e] ?? ''}`;
}

export const loglog = (X: number) => Math.log(Math.log(X));

const SUPER: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/** A small or large positive number as "3 × 10⁻¹²", or "—" when it is not finite. */
export function sci(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(value)));
  const m = Math.round(value / 10 ** e);
  const exponent = String(m === 10 ? e + 1 : e)
    .split('')
    .map((c) => SUPER[c])
    .join('');
  return `${m === 10 ? 1 : m} × 10${exponent}`;
}
