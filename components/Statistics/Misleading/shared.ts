/** Formatting shared by the demos of "When Tests Mislead". */

/** A number to fixed decimals with a real minus sign. */
export function fixed(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  if (Number(s) === 0) return (0).toFixed(digits);
  return s.replace('-', '−');
}

/** A fraction as a percentage: 0.6123 → "61.2%". */
export function percent(x: number, digits = 1): string {
  if (!Number.isFinite(x)) return '—';
  return `${(100 * x).toFixed(digits)}%`;
}

/** A whole number with thousands separators. */
export function count(n: number): string {
  return Math.round(n).toLocaleString('en-GB');
}

/** A p-value as it is usually printed: three decimals, or "< 0.001". */
export function pValue(p: number): string {
  if (!Number.isFinite(p)) return '—';
  return p < 0.001 ? '< 0.001' : p.toFixed(3);
}

/** "p = 0.031" or "p < 0.001". */
export function pEquals(p: number): string {
  if (!Number.isFinite(p)) return 'p = —';
  return p < 0.001 ? 'p < 0.001' : `p = ${p.toFixed(3)}`;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** A #rrggbb colour with an alpha channel. */
export function withAlpha(hex: string, alpha: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`;
}

/** A vertical dashed line in pixel coordinates. */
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
