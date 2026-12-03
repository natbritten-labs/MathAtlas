import type { Place, Rational } from '@/lib/langlands/local-global';

/*
 * Number formats shared by the three "Every Prime at Once" demos.
 */

/** A whole number with a real minus sign and thousands separators: −1,024. */
export function formatSigned(v: number): string {
  const text = Math.abs(v).toLocaleString('en-US');
  return v < 0 ? `−${text}` : text;
}

/** 3/8, −75/98, or just the numerator when the denominator is 1. */
export function formatRational(x: Rational): string {
  return x.den === 1 ? formatSigned(x.num) : `${formatSigned(x.num)}/${x.den.toLocaleString('en-US')}`;
}

/** A decimal with a real minus sign. */
export function formatFixed(v: number, digits = 3): string {
  const text = Math.abs(v).toFixed(digits);
  return v < 0 && Number(text) !== 0 ? `−${text}` : text;
}

/** "∞" or the prime. */
export function placeName(place: Place): string {
  return place === 'inf' ? '∞' : String(place);
}

/** The completion of Q at a place, in words. */
export function completionName(place: Place): string {
  return place === 'inf' ? 'the real numbers' : `the ${place}-adic numbers`;
}
