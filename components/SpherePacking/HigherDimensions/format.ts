/**
 * Number formatting shared by the Higher Dimensions demos.
 *
 * Every quantity in this lesson either underflows or explodes, so the display
 * layer works from base-10 logarithms wherever it can and only exponentiates
 * when the result is safely inside double precision.
 */

const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
  '−': '⁻',
};

/** Render an integer exponent as Unicode superscript digits. */
export function superscript(value: number): string {
  return String(value)
    .split('')
    .map((c) => SUPERSCRIPT_DIGITS[c] ?? c)
    .join('');
}

/**
 * Format a quantity given only its base-10 logarithm. Values that fit
 * comfortably in ordinary notation are printed plainly; everything else comes
 * out as a mantissa times a superscripted power of ten.
 */
export function formatFromLog10(log10Value: number, digits = 3): string {
  if (!Number.isFinite(log10Value)) return '0';

  let exponent = Math.floor(log10Value);
  let mantissa = Math.pow(10, log10Value - exponent);
  // Rounding can push the mantissa to 10; carry it into the exponent.
  if (Number(mantissa.toFixed(2)) >= 10) {
    mantissa /= 10;
    exponent += 1;
  }

  if (exponent >= -3 && exponent <= 4) {
    return Number(Math.pow(10, log10Value).toPrecision(digits)).toString();
  }
  return `${mantissa.toFixed(2)} × 10${superscript(exponent)}`;
}

/** Format a fraction as a percentage, keeping small values readable. */
export function formatPercentFromLog10(log10Value: number): string {
  const log10Percent = log10Value + 2;
  if (log10Percent >= -2) {
    return `${Number(Math.pow(10, log10Percent).toPrecision(3))}%`;
  }
  return `${formatFromLog10(log10Percent, 3)}%`;
}
