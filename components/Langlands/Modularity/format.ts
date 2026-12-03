/** Small display helpers shared by the Modularity demos. */

/** A whole number with a real minus sign: −1, 0, 2. */
export function formatSigned(v: number): string {
  return v < 0 ? `−${Math.abs(v)}` : String(Math.abs(v));
}

/** 1228 → "1,228". */
export function formatCount(v: number): string {
  return v.toLocaleString('en-US');
}

/** A decimal with a real minus sign and a fixed number of places; −0 prints as 0. */
export function formatFixed(v: number, digits: number): string {
  const text = Math.abs(v).toFixed(digits);
  return v < 0 && Number(text) !== 0 ? `−${text}` : text;
}

const SUPERSCRIPT_DIGITS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** p^e with a Unicode exponent, dropping an exponent of 1. */
export function primePower(p: number, e: number): string {
  if (e === 1) return String(p);
  return `${p}${String(e)
    .split('')
    .map((d) => SUPERSCRIPT_DIGITS[Number(d)])
    .join('')}`;
}

/** [[2, 4], [3, 2]] → "2⁴ · 3²"; the empty product is 1. */
export function factorString(factors: ReadonlyArray<readonly [number, number]>): string {
  if (factors.length === 0) return '1';
  return factors.map(([p, e]) => primePower(p, e)).join(' · ');
}

/** 3.2e-12 → "3 × 10⁻¹²"; exact zero prints as 0. */
export function formatSmall(v: number): string {
  const size = Math.abs(v);
  if (size === 0) return '0';
  if (size >= 0.01) return size.toFixed(3);
  const exponent = Math.floor(Math.log10(size));
  const mantissa = Math.min(9, Math.round(size / 10 ** exponent));
  const digits = String(Math.abs(exponent))
    .split('')
    .map((d) => SUPERSCRIPT_DIGITS[Number(d)])
    .join('');
  return `${mantissa} × 10⁻${digits}`;
}

/** A complex number to a few places: 0.6346 + 1.4588i. */
export function formatComplex(z: { re: number; im: number }, digits = 4): string {
  const im = formatFixed(Math.abs(z.im), digits);
  return `${formatFixed(z.re, digits)} ${z.im < 0 && Number(im) !== 0 ? '−' : '+'} ${im}i`;
}
