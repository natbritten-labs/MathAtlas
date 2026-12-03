/** Formatting and small drawing helpers shared by the Bayesian Statistics demos. */

/** A number to fixed decimals with a real minus sign; −0 prints as 0. */
export function fixed(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  const s = Math.abs(x).toFixed(digits);
  return x < 0 && Number(s) !== 0 ? `−${s}` : s;
}

/** A batting average the way they are written: 0.2653 → ".265". */
export function average(x: number): string {
  if (!Number.isFinite(x)) return '—';
  return x.toFixed(3).replace(/^0/, '');
}

/** A probability as a percentage, keeping "more than 99.9%" honest. */
export function percent(x: number, digits = 1): string {
  if (!Number.isFinite(x)) return '—';
  if (x > 0.9995 && x < 1) return '> 99.9%';
  if (x < 0.0005 && x > 0) return '< 0.1%';
  return `${(100 * x).toFixed(digits)}%`;
}

/** 12345 → "12,345". */
export function count(n: number): string {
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

/** A straight line in pixel coordinates, dashed unless `dash` is empty. */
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

/** A hollow circle in pixel coordinates. */
export function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string, width = 1.5) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}
