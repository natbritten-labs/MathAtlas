const SUP: Record<string, string> = { '-': '⁻', '.': '·', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/** Superscript digits, a minus sign and a decimal point. */
export function sup(s: number | string): string {
  return String(s)
    .split('')
    .map((c) => SUP[c] ?? c)
    .join('');
}

/** A number given by its log₁₀, written as “3.2 × 10⁴⁵” or “7.5 × 10⁻¹³” (in full between 0.001 and a million). */
export function sciFromLog10(log10: number, digits = 2): string {
  if (Number.isNaN(log10)) return '–';
  if (!Number.isFinite(log10)) return log10 > 0 ? '∞' : '0';
  if (log10 >= 0 && log10 < 6) return Math.round(10 ** log10).toLocaleString('en-US');
  if (log10 < 0 && log10 >= -3) return (10 ** log10).toPrecision(digits);
  let e = Math.floor(log10);
  let m = Number((10 ** (log10 - e)).toFixed(digits - 1));
  if (m >= 10) {
    m /= 10;
    e += 1;
  }
  return `${m.toFixed(digits - 1)} × 10${sup(e)}`;
}

/** A positive number written as “3.2 × 10⁴⁵” when large. */
export function sci(x: number, digits = 2): string {
  if (!(x > 0)) return '0';
  return sciFromLog10(Math.log10(x), digits);
}

/** “10ᵏ” with a superscript exponent, k rounded to `dp` decimals. */
export function tenTo(k: number, dp = 0): string {
  return `10${sup(Number(k.toFixed(dp)))}`;
}
