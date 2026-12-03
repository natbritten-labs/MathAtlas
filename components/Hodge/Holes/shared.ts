/** Small formatting helpers for the "Counting Holes" demos. */

const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉';
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** An integer as Unicode subscript digits: 12 → ₁₂. */
const sub = (n: number) => String(n).replace(/\d/g, (d) => SUBSCRIPT[Number(d)]);

const sup = (n: number) =>
  String(n)
    .replace('-', '⁻')
    .replace(/\d/g, (d) => SUPERSCRIPT[Number(d)]);

/** A signed integer with a true minus sign. */
export const signed = (n: number) => (n < 0 ? `−${Math.abs(n)}` : String(n));

/** The names of the standard loops for genus g: a₁, b₁, a₂, b₂, … */
function loopNames(g: number): string[] {
  const out: string[] = [];
  for (let i = 1; i <= g; i++) out.push(`a${sub(i)}`, `b${sub(i)}`);
  return out;
}

/** A class as a combination of the standard loops, zeros included: "1·a₁ + 0·b₁ − 1·a₂ + 2·b₂". */
export function formatClass(coefficients: number[]): string {
  const names = loopNames(coefficients.length / 2);
  return coefficients
    .map((c, i) => {
      const term = `${Math.abs(c)}·${names[i]}`;
      if (i === 0) return c < 0 ? `−${term}` : term;
      return c < 0 ? ` − ${term}` : ` + ${term}`;
    })
    .join('');
}

/** A small positive number in scientific notation with Unicode exponents: 3.2 × 10⁻¹¹. Zero is "0"; non-finite is "—". */
export function sci(x: number, digits = 1): string {
  if (!Number.isFinite(x)) return '—';
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  const m = x / 10 ** e;
  const mant = m.toFixed(digits);
  // Rounding can carry the mantissa to 10.
  if (Math.abs(Number(mant)) >= 10) return sci(Number(mant) * 10 ** e * 1.0000001, digits);
  return `${mant.replace('-', '−')} × 10${sup(e)}`;
}

/** A number to a fixed number of places with a true minus sign, and no "−0.000". */
export function fixed(x: number, places: number): string {
  if (!Number.isFinite(x)) return '—';
  const s = x.toFixed(places);
  return Number(s) === 0 ? (0).toFixed(places) : s.replace('-', '−');
}
