/** Formatting and small drawing helpers shared by the demos of "Counts and Chi-Squared". */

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

/** A fraction as a percentage: 0.6123 → "61.2%". */
export function percent(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  return `${(100 * v).toFixed(digits)}%`;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** A p-value: three decimals, and powers of ten once it is too small for that ("2 × 10⁻⁹"). */
export function pText(p: number): string {
  if (!Number.isFinite(p)) return '—';
  if (p >= 0.001) return p.toFixed(3);
  if (p <= 0) return '0';
  let exponent = Math.floor(Math.log10(p));
  let mantissa = p / 10 ** exponent;
  if (mantissa >= 9.95) {
    mantissa = 1;
    exponent++;
  }
  const digits = String(-exponent)
    .split('')
    .map((d) => SUPERSCRIPTS[Number(d)])
    .join('');
  return `${mantissa.toFixed(1)} × 10⁻${digits}`;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** A #rrggbb colour with an alpha channel. */
export function withAlpha(hex: string, alpha: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`;
}

/** A dashed line in pixel coordinates. */
export function dashedLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: string,
  width = 1.5,
  dash: number[] = [5, 4],
) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}

/**
 * A running histogram of a simulated statistic on [0, max): counts per bin,
 * with everything beyond the range gathered in the last bin.
 */
export interface Tally {
  bins: Uint32Array;
  max: number;
  runs: number;
}

export function newTally(binCount: number, max: number): Tally {
  return { bins: new Uint32Array(binCount), max, runs: 0 };
}

export function addToTally(tally: Tally, value: number, min = 0) {
  const b = Math.floor(((value - min) / (tally.max - min)) * tally.bins.length);
  tally.bins[clamp(b, 0, tally.bins.length - 1)]++;
  tally.runs++;
}
