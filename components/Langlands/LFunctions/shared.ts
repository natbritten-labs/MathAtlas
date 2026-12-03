/** Display helpers and the curve colours shared by the L-functions demos. */

/** A decimal with a real minus sign and a fixed number of places; −0 prints as 0. */
export function formatFixed(v: number, digits: number): string {
  if (!Number.isFinite(v)) return '—';
  const text = Math.abs(v).toFixed(digits);
  return v < 0 && Number(text) !== 0 ? `−${text}` : text;
}

/** A whole number with a real minus sign. */
export function formatSigned(v: number): string {
  return v < 0 ? `−${Math.abs(v)}` : String(Math.abs(v));
}

const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function superscriptDigits(n: number): string {
  return String(Math.abs(n))
    .split('')
    .map((d) => SUPERSCRIPT_DIGITS[Number(d)])
    .join('');
}

/** 3.2e-7 → "3.2 × 10⁻⁷"; ordinary sizes print as decimals. */
export function formatScientific(v: number, digits = 4): string {
  if (!Number.isFinite(v)) return '—';
  const size = Math.abs(v);
  if (size === 0) return '0';
  if (size >= 0.001 && size < 100000) return formatFixed(v, digits);
  const exponent = Math.floor(Math.log10(size));
  const mantissa = (size / 10 ** exponent).toFixed(1);
  return `${v < 0 ? '−' : ''}${mantissa} × 10${exponent < 0 ? '⁻' : ''}${superscriptDigits(exponent)}`;
}

/** 12345 → "12,345". */
export function formatCount(v: number): string {
  return Math.round(v).toLocaleString('en-US');
}

/** A signed logarithmic scale that is linear near zero: sign(v)·ln(1 + |v|). */
export function symlog(v: number): number {
  return Math.sign(v) * Math.log1p(Math.abs(v));
}

/**
 * The four curves of ranks 0, 1, 2, 3 and the colour each keeps in every
 * chart of the third demo. These avoid amber, sky, emerald and rose, which
 * carry the module's two-sides meaning.
 */
export const RANK_CURVES = [
  { label: '11a', rank: 0, colour: '#2dd4bf', swatch: 'bg-teal-400', text: 'text-teal-400' },
  { label: '37a', rank: 1, colour: '#a3e635', swatch: 'bg-lime-400', text: 'text-lime-400' },
  { label: '389a', rank: 2, colour: '#f472b6', swatch: 'bg-pink-400', text: 'text-pink-400' },
  { label: '5077a', rank: 3, colour: '#a78bfa', swatch: 'bg-violet-400', text: 'text-violet-400' },
] as const;
