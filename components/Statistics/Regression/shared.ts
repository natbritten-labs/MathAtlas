/** Small helpers shared by the Regression demos. */

import type { Line } from '@/lib/statistics/regression';
import type { Plot } from '../shared/canvas';

/** A fixed number of decimals with a real minus sign; −0 prints as 0. */
export function fixed(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  const text = Math.abs(v).toFixed(digits);
  return v < 0 && Number(text) !== 0 ? `−${text}` : text;
}

/** Like `fixed`, with an explicit + on positive values: a change or a deviation. */
export function signed(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  const text = fixed(v, digits);
  return v > 0 && Number(text) !== 0 ? `+${text}` : text;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Round tick values covering [lo, hi], about `target` of them. */
export function niceTicks(lo: number, hi: number, target = 6): number[] {
  const raw = (hi - lo) / target;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let t = Math.ceil(lo / step - 1e-9) * step; t <= hi + 1e-9; t += step) ticks.push(Math.round(t / step) * step);
  return ticks;
}

/** The data-space y of a pixel row: the inverse of plot.y for a plot with the given y range. */
export function yInv(plot: Plot, py: number, yRange: readonly [number, number]): number {
  return yRange[0] + ((plot.top + plot.height - py) / plot.height) * (yRange[1] - yRange[0]);
}

/** Stroke the line y = intercept + slope · x across a plot, clipped to it. */
export function strokeLine(
  ctx: CanvasRenderingContext2D,
  plot: Plot,
  line: Line,
  xRange: readonly [number, number],
  colour: string,
  width = 2,
  dash: number[] = [],
) {
  if (!Number.isFinite(line.slope) || !Number.isFinite(line.intercept)) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(plot.x(xRange[0]), plot.y(line.intercept + line.slope * xRange[0]));
  ctx.lineTo(plot.x(xRange[1]), plot.y(line.intercept + line.slope * xRange[1]));
  ctx.stroke();
  ctx.restore();
}
