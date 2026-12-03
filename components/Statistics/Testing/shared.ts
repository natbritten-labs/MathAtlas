/** Number formatting shared by the hypothesis-testing demos. */

/** 12345 → "12,345". */
export function count(n: number): string {
  return Math.round(n).toLocaleString('en-GB');
}

/** A fixed number of decimals with a real minus sign. */
export function fixed(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  const s = v.toFixed(digits);
  if (Number(s) === 0) return (0).toFixed(digits);
  return s.replace('-', '−');
}

/** As `fixed`, with an explicit + on positive values. */
export function signed(v: number, digits = 2): string {
  const s = fixed(v, digits);
  return v > 0 && Number(s) !== 0 ? `+${s}` : s;
}

/** A fraction as a percentage: 0.6123 → "61.2%". */
export function percent(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  return `${(100 * v).toFixed(digits)}%`;
}

/** A p-value: three decimals, four when small, and never a bare zero. */
export function pText(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p < 0.0001) return '< 0.0001';
  return p < 0.01 ? p.toFixed(4) : p.toFixed(3);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
