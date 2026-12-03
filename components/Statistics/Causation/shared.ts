/** Formatting and small drawing helpers shared by the demos of "Correlation and Causation". */

/** A number to fixed decimals with a real minus sign. */
export function fixed(x: number, digits = 2): string {
  if (!Number.isFinite(x)) return '—';
  const s = x.toFixed(digits);
  if (Number(s) === 0) return (0).toFixed(digits);
  return s.replace('-', '−');
}

/** Like `fixed`, with an explicit plus sign on positive values. */
export function signed(x: number, digits = 2): string {
  const s = fixed(x, digits);
  return x > 0 && Number(x.toFixed(digits)) !== 0 ? `+${s}` : s;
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

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** A #rrggbb colour with an alpha channel. */
export function withAlpha(hex: string, alpha: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${v >> 16}, ${(v >> 8) & 255}, ${v & 255}, ${alpha})`;
}

/** A blend of two #rrggbb colours. */
export function mix(a: string, b: string, t: number): string {
  const va = parseInt(a.slice(1), 16);
  const vb = parseInt(b.slice(1), 16);
  const ch = (shift: number) => Math.round(lerp((va >> shift) & 255, (vb >> shift) & 255, t));
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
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

/** A repeatable scatter in [−1, 1] for strip plots. */
export function jitter(i: number): number {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return 2 * (x - Math.floor(x)) - 1;
}
