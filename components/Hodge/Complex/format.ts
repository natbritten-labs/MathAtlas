import type { Complex } from '@/lib/hodge/lattice';

/** A number with a fixed count of decimals and a true minus sign; "—" if it is missing or not finite. */
export function fmt(x: number | null | undefined, digits = 3): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  if (/^-0\.?0*$/.test(s)) return s.slice(1);
  return s.replace('-', '−');
}

/** A complex number as "a + bi" with true minus signs; "—" if missing or not finite. */
export function fmtComplex(z: Complex | null | undefined, digits = 3): string {
  if (!z || !Number.isFinite(z.re) || !Number.isFinite(z.im)) return '—';
  const im = fmt(Math.abs(z.im), digits);
  const negative = z.im < 0 && im !== fmt(0, digits);
  return `${fmt(z.re, digits)} ${negative ? '−' : '+'} ${im}i`;
}

/** A small size, like a residual, as "3.0 × 10⁻¹²"; exact zero as "0"; "—" if missing. */
export function sci(x: number | null | undefined): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a === 0) return '0';
  if (a >= 0.01) return fmt(x, 3);
  let e = Math.floor(Math.log10(a));
  let m = a / 10 ** e;
  if (m >= 9.95) {
    m /= 10;
    e += 1;
  }
  const sup: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const exp = String(e)
    .split('')
    .map((c) => sup[c])
    .join('');
  return `${x < 0 ? '−' : ''}${m.toFixed(1)} × 10${exp}`;
}
