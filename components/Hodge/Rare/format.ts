import type { Complex, Quadratic } from '@/lib/hodge/lattice';
import type { ClassVector, Rational } from '@/lib/hodge/hodge-loci';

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

const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

/** A small size, like a residual, as "3.0 × 10⁻¹²"; exact zero as "0"; "—" if missing or not finite. */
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
  const exp = String(e)
    .split('')
    .map((c) => SUP[c])
    .join('');
  return `${x < 0 ? '−' : ''}${m.toFixed(1)} × 10${exp}`;
}

/** Terms "c·t" joined into a signed sum with true minus signs, skipping zeros; "0" if all vanish. */
function signedSum(terms: [number, string][]): string {
  let s = '';
  for (const [c, t] of terms) {
    if (c === 0) continue;
    const size = Math.abs(c);
    const body = t === '' ? `${size}` : size === 1 ? t : `${size}${t}`;
    if (s === '') s = c < 0 ? `−${body}` : body;
    else s += c < 0 ? ` − ${body}` : ` + ${body}`;
  }
  return s || '0';
}

/** The relation n₀₀ + n₀₁τ₂ + n₁₀τ₁ + n₁₁τ₁τ₂ = 0 written out. */
export function fmtRelation(n: ClassVector): string {
  return `${signedSum([
    [n[0], ''],
    [n[1], 'τ₂'],
    [n[2], 'τ₁'],
    [n[3], 'τ₁τ₂'],
  ])} = 0`;
}

/** On E_τ × E_τ (τ₁ = τ₂ = τ) the relation becomes n₁₁τ² + (n₀₁ + n₁₀)τ + n₀₀ = 0. */
export function fmtTauEquation(n: ClassVector): string {
  return `${signedSum([
    [n[3], 'τ²'],
    [n[1] + n[2], 'τ'],
    [n[0], ''],
  ])} = 0`;
}

/** An exact quadratic number (a + b√−D)/c, written simply: i√2, (−1 + i√3)/2, … */
export function fmtQuadratic(q: Quadratic): string {
  const root = q.D === 1 ? 'i' : `i√${q.D}`;
  const imag = q.b === 1 ? root : `${q.b}${root}`;
  const top = q.a === 0 ? imag : `${q.a < 0 ? '−' : ''}${Math.abs(q.a)} + ${imag}`;
  if (q.c === 1) return top;
  return q.a === 0 ? `${top}/${q.c}` : `(${top})/${q.c}`;
}

/** A positive rational p/q, or p when q = 1. */
export function fmtRational(r: Rational): string {
  return r.q === 1 ? `${r.p}` : `${r.p}/${r.q}`;
}
