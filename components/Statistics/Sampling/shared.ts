/** Number formatting shared by the sampling demos. */

/** 12345 → "12,345". */
export function count(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/** A fixed number of decimals with a real minus sign. */
export function fixed(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  return v.toFixed(digits).replace('-', '−');
}

/** A fraction as a percentage: 0.6123 → "61.2%". */
export function percent(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  return `${(100 * v).toFixed(digits).replace('-', '−')}%`;
}

/** A fraction as percentage points with an explicit sign: −0.172 → "−17.2". */
export function signedPoints(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  const s = (100 * Math.abs(v)).toFixed(digits);
  return `${v < 0 ? '−' : '+'}${s}`;
}

/** Large round numbers in words: 2400000 → "2.4 million". */
export function approxCount(n: number): string {
  if (n >= 1e6) {
    const m = n / 1e6;
    return `${m >= 100 ? Math.round(m) : parseFloat(m.toPrecision(2))} million`;
  }
  return count(n);
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
