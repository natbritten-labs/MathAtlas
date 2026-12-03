/** Number formatting for the "Shapes Made of Equations" demos. */

/** A number to `digits` decimal places with a typographic minus and no "−0", or "—" if it is missing or not finite. */
export function fmt(x: number | null | undefined, digits = 2): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace('-', '−');
}

const SUPERSCRIPT: Record<string, string> = {
  '-': '⁻',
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
};

/** A positive number in plain decimals when it is between 0.01 and 1000, otherwise as m × 10ⁿ; "—" if missing. */
export function sci(x: number | null | undefined, digits = 2): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 0.01 && a < 1000) return fmt(x, a >= 10 ? 1 : digits + 1);
  const [mantissa, exponent] = x.toExponential(digits).split('e');
  const power = String(Number(exponent))
    .split('')
    .map((c) => SUPERSCRIPT[c] ?? c)
    .join('');
  return `${mantissa.replace('-', '−')} × 10${power}`;
}
