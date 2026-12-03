/** Formatting shared by the Confidence Intervals demos. */

/** A fixed number of decimals with a real minus sign; −0 prints as 0. */
export function fixed(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  const text = Math.abs(v).toFixed(digits);
  return v < 0 && Number(text) !== 0 ? `−${text}` : text;
}

/** 12345 → "12,345". */
export function count(n: number): string {
  return Math.round(n).toLocaleString('en-GB');
}

/** A fraction as a percentage: 0.953 → "95.3%". */
export function percent(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  return `${(100 * v).toFixed(digits)}%`;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** A dashed straight line on a canvas. */
export function dashedLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  colour: string,
  dash: number[] = [6, 5],
  width = 1.5,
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
