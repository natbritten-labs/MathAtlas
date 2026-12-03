/** Formatting shared by the Estimation demos. */

/** A number to fixed decimals with a real minus sign. */
export function fixed(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  // avoid "−0.00"
  if (Number(s) === 0) return (0).toFixed(digits);
  return s.replace('-', '−');
}

/** As `fixed`, with an explicit + on positive values (for biases). */
export function signed(x: number, digits = 2): string {
  const s = fixed(x, digits);
  return x > 0 && Number(x.toFixed(digits)) !== 0 ? `+${s}` : s;
}

/** A whole number with thousands separators. */
export function count(n: number): string {
  return Math.round(n).toLocaleString('en-GB');
}
