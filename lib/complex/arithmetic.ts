/** Complex numbers as plain { re, im } pairs, and the operations the module's library is built from. */

export interface Complex {
  re: number;
  im: number;
}

export const cx = (re: number, im = 0): Complex => ({ re, im });
export const ZERO: Complex = cx(0);
export const ONE: Complex = cx(1);
export const I: Complex = cx(0, 1);
export const TAU = 2 * Math.PI;

export const polar = (r: number, theta: number): Complex => ({ re: r * Math.cos(theta), im: r * Math.sin(theta) });
export const add = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
export const sub = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im });
export const mul = (a: Complex, b: Complex): Complex => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re });
export const scale = (a: Complex, k: number): Complex => ({ re: a.re * k, im: a.im * k });
export const neg = (a: Complex): Complex => ({ re: -a.re, im: -a.im });
export const conj = (a: Complex): Complex => ({ re: a.re, im: -a.im });
export const abs = (a: Complex): number => Math.hypot(a.re, a.im);
/** The principal argument, in (−π, π]. Adding 0 turns −0 into 0, so negative reals always get +π. */
export const arg = (a: Complex): number => Math.atan2(a.im + 0, a.re);
export const isFinite2 = (a: Complex): boolean => Number.isFinite(a.re) && Number.isFinite(a.im);

/** a / b by Smith's method, which does not overflow for large b. Dividing by zero gives infinity (or NaN for 0/0). */
export function div(a: Complex, b: Complex): Complex {
  if (b.re === 0 && b.im === 0) return a.re === 0 && a.im === 0 ? cx(NaN, NaN) : cx(Infinity, 0);
  if (Math.abs(b.re) >= Math.abs(b.im)) {
    const r = b.im / b.re;
    const d = b.re + b.im * r;
    return { re: (a.re + a.im * r) / d, im: (a.im - a.re * r) / d };
  }
  const r = b.re / b.im;
  const d = b.re * r + b.im;
  return { re: (a.re * r + a.im) / d, im: (a.im * r - a.re) / d };
}

export const inv = (a: Complex): Complex => div(ONE, a);

export function exp(a: Complex): Complex {
  const m = Math.exp(a.re);
  if (m === 0) return ZERO;
  return a.im === 0 ? cx(m) : { re: m * Math.cos(a.im), im: m * Math.sin(a.im) };
}

/** The principal logarithm: ln|a| + i·Arg a. */
export const log = (a: Complex): Complex => ({ re: Math.log(abs(a)), im: arg(a) });

/** The principal square root (real part ≥ 0). */
export function sqrt(a: Complex): Complex {
  if (a.re === 0 && a.im === 0) return ZERO;
  const m = Math.sqrt((Math.abs(a.re) + abs(a)) / 2);
  if (a.re >= 0) return { re: m, im: a.im / (2 * m) };
  return { re: Math.abs(a.im) / (2 * m), im: a.im < 0 ? -m : m };
}

export function powInt(a: Complex, n: number): Complex {
  if (n < 0) return inv(powInt(a, -n));
  let out = ONE;
  let base = a;
  for (let k = n; k > 0; k = Math.floor(k / 2)) {
    if (k % 2 === 1) out = mul(out, base);
    base = mul(base, base);
  }
  return out;
}

/** The angle difference b − a brought into (−π, π]. */
export function angleStep(a: number, b: number): number {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  else if (d <= -Math.PI) d += TAU;
  return d;
}

/** "2 − 1.5i" with a fixed number of decimals; "—" when it is not finite. */
export function formatComplex(a: Complex, digits = 2): string {
  if (!isFinite2(a)) return '—';
  const clean = (v: number) => {
    const s = Math.abs(v).toFixed(digits);
    return digits > 0 && Number(s) === Math.round(Number(s)) && Math.abs(v - Math.round(v)) < 1e-12 ? String(Math.round(Math.abs(v))) : s;
  };
  const re = clean(a.re);
  const im = clean(a.im);
  const reZero = Number(re) === 0;
  const imZero = Number(im) === 0;
  if (imZero) return `${a.re < 0 && !reZero ? '−' : ''}${re}`;
  const unit = `${im === '1' ? '' : im}i`;
  if (reZero) return `${a.im < 0 ? '−' : ''}${unit}`;
  return `${a.re < 0 ? '−' : ''}${re} ${a.im < 0 ? '−' : '+'} ${unit}`;
}

/** A real number for display: fixed decimals, a true minus sign, "—" when it is not finite. */
export function formatReal(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  const s = v.toFixed(digits);
  return Number(s) === 0 ? s.replace('-', '') : s.replace('-', '−');
}

/** A small number for an error estimate, as "3 × 10⁻⁹"; exact zero and rounding noise read as "below 10⁻¹⁵". */
export function formatTiny(v: number): string {
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) < 1e-15) return 'below 10⁻¹⁵';
  if (Math.abs(v) >= 0.01) return formatReal(v, 3);
  const e = Math.floor(Math.log10(Math.abs(v)));
  const m = Math.round(Math.abs(v) / 10 ** e);
  const [mm, ee] = m === 10 ? [1, e + 1] : [m, e];
  const sup = String(ee).replace(/./g, (c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]));
  return `${v < 0 ? '−' : ''}${mm} × 10${sup}`;
}
