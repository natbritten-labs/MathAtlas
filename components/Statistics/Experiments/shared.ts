/** Formatting and small drawing helpers shared by the Designing Experiments demos. */

/** A number to fixed decimals with a real minus sign; −0 prints as 0. */
export function fixed(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  const s = Math.abs(x).toFixed(digits);
  return x < 0 && Number(s) !== 0 ? `−${s}` : s;
}

/** A signed number: "+0.42" or "−0.42". */
export function signed(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  const s = fixed(x, digits);
  return x > 0 && Number(s) !== 0 ? `+${s}` : s;
}

/** A fraction as a percentage: 0.6123 → "61.2%". */
export function percent(x: number, digits = 1): string {
  if (!Number.isFinite(x)) return '—';
  return `${fixed(100 * x, digits)}%`;
}

/** A whole number with thousands separators. */
export function count(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return Math.round(n).toLocaleString('en-GB');
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** A #rrggbb colour with an alpha channel. */
export function withAlpha(hex: string, alpha: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`;
}

/** A straight line in pixel coordinates, dashed if `dash` is given. */
export function line(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: string,
  width = 1.5,
  dash: number[] = [],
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

export const DASH = [5, 4];
