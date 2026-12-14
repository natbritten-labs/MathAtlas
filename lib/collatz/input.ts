/**
 * Reading numbers typed by the reader, as BigInt, and printing large ones compactly.
 * Spaces, commas and underscores between digits are ignored, so 1,000,000 and 1 000 000 both work.
 * Powers such as 2^100 or 2**100 and the forms 2^100 − 1 or 2^100 + 1 are accepted, because
 * famous starting values are often written that way.
 */

import { ZERO } from './core';

export type IntegerResult = { ok: true; value: bigint } | { ok: false; error: string };

const MINUS = /^[-−]/;

/** Parse an integer of at most `maxDigits` digits, at least `min` (and at most `max`, if given). */
export function parseInteger(
  text: string,
  { min, max, maxDigits = 300 }: { min?: bigint | number; max?: bigint | number; maxDigits?: number } = {},
): IntegerResult {
  const cleaned = text.trim().replace(/[\s,_]/g, '').replace(/−/g, '-').replace(/\*\*/g, '^');
  if (!cleaned) return { ok: false, error: 'type a whole number' };
  let value: bigint;
  const power = /^(-?)(\d{1,4})\^(\d{1,4})([+-]\d{1,6})?$/.exec(cleaned);
  if (power) {
    const base = BigInt(power[2]);
    const exp = Number(power[3]);
    // Reject before computing anything enormous.
    if (base > BigInt(1) && exp * Math.log10(Number(base)) > maxDigits) return { ok: false, error: `numbers are limited to ${maxDigits} digits here` };
    value = base ** BigInt(exp) + (power[4] ? BigInt(power[4]) : ZERO);
    if (power[1]) value = -value;
  } else {
    if (!/^-?\d+$/.test(cleaned)) return { ok: false, error: 'use digits only, with no decimal point, letters or symbols' };
    const digits = cleaned.replace(MINUS, '').replace(/^0+(?=\d)/, '');
    if (digits.length > maxDigits) return { ok: false, error: `numbers are limited to ${maxDigits} digits here` };
    value = BigInt(digits);
    if (MINUS.test(cleaned)) value = -value;
  }
  if (min !== undefined && value < BigInt(min)) return { ok: false, error: `use a whole number of at least ${min}` };
  if (max !== undefined && value > BigInt(max)) return { ok: false, error: `use a whole number of at most ${max}` };
  return { ok: true, value };
}

/** A positive integer start: at least 1, at most `maxDigits` digits. */
export function parseStart(text: string, maxDigits = 300): IntegerResult {
  return parseInteger(text, { min: 1, maxDigits });
}

/** Group digits in threes with commas: 9,232 and 63,728,127. */
export function groupDigits(n: bigint | number): string {
  const s = n.toString();
  const neg = s.startsWith('-');
  const body = neg ? s.slice(1) : s;
  const grouped = body.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '−' : '') + grouped;
}

/** A number for display: grouped digits up to `limit` digits, else its ends and digit count. */
export function shortNumber(n: bigint | number, limit = 24): string {
  const s = n.toString().replace('-', '');
  const sign = n < 0 ? '−' : '';
  if (s.length <= limit) return groupDigits(n);
  return `${sign}${s.slice(0, 6)}…${s.slice(-4)} (${s.length} digits)`;
}
