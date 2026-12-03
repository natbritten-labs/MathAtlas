import type { Complex } from '@/lib/hodge/lattice';

/** A number with a fixed count of decimals and a true minus sign; "—" if it is missing or not finite. */
export function fmt(x: number | null | undefined, digits = 3): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  if (/^-0\.?0*$/.test(s)) return s.slice(1);
  return s.replace('-', '−');
}

/**
 * A complex number as "a + bi" with true minus signs; "—" if missing or not finite. Values below
 * 10⁻¹² in size are shown as 0, so rounding noise never reaches the page.
 */
export function fmtComplex(z: Complex | null | undefined, digits = 3): string {
  if (!z || !Number.isFinite(z.re) || !Number.isFinite(z.im)) return '—';
  const re = Math.abs(z.re) < 1e-12 ? 0 : z.re;
  const imv = Math.abs(z.im) < 1e-12 ? 0 : z.im;
  if (imv === 0) return fmt(re, digits);
  const im = fmt(Math.abs(imv), digits);
  if (re === 0 && im !== fmt(0, digits)) return `${imv < 0 ? '−' : ''}${im}i`;
  const negative = imv < 0 && im !== fmt(0, digits);
  return `${fmt(re, digits)} ${negative ? '−' : '+'} ${im}i`;
}

const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/**
 * A size such as a residual: "below 10⁻¹²" for rounding-level values (which can differ between machines
 * in the last digit, so they are not printed), "3.0 × 10⁻⁵" for small ones, else fixed decimals.
 */
export function small(x: number | null | undefined): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a < 1e-12) return 'below 10⁻¹²';
  if (a >= 0.01) return fmt(x, 3);
  let e = Math.floor(Math.log10(a));
  let m = a / 10 ** e;
  if (m >= 9.95) {
    m /= 10;
    e += 1;
  }
  const exp = String(e)
    .split('')
    .map((c) => SUP[c])
    .join('');
  return `${x < 0 ? '−' : ''}${m.toFixed(1)} × 10${exp}`;
}
