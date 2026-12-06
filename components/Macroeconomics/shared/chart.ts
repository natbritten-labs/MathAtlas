'use client';

import { useState } from 'react';
import { niceStep } from '@/lib/calculus/numeric';
import { drawScreenText, pointerPos, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { recessions } from '@/lib/macroeconomics/cycles';

/**
 * Charts for the Macroeconomics module: time series with recession bands,
 * scatter plots and simple schematic plots, drawn on 2D canvases inside
 * margins that hold the axis labels. Views are calculus PlotViews, so the
 * calculus helpers (drawPoint, drawSegment, drawArrow) work on them.
 */

export const SMALL_FONT = '11px ui-sans-serif, system-ui, sans-serif';
export const TINY_FONT = '10px ui-sans-serif, system-ui, sans-serif';
export const BOLD_FONT = '600 12px ui-sans-serif, system-ui, sans-serif';

/** Dark text on a coloured bar, without the dark halo drawScreenText adds (which smears on light fills). */
export function drawBarText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number) {
  ctx.font = TINY_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0a0a1a';
  ctx.fillText(text, x, y);
}

const GRID = 'rgba(148, 163, 184, 0.10)';
const AXIS = 'rgba(203, 213, 225, 0.55)';

export interface Margins {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface Box {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

const DEFAULT_MARGINS: Margins = { left: 46, right: 14, top: 14, bottom: 34 };

/** Map a box onto the canvas inside the margins. */
export function chartView(width: number, height: number, box: Box, margins: Partial<Margins> = {}): PlotView {
  const m = { ...DEFAULT_MARGINS, ...margins };
  const xSpan = box.xMax - box.xMin || 1;
  const ySpan = box.yMax - box.yMin || 1;
  const scaleX = Math.max(1e-9, width - m.left - m.right) / xSpan;
  const scaleY = Math.max(1e-9, height - m.top - m.bottom) / ySpan;
  return {
    ...box,
    width,
    height,
    scaleX,
    scaleY,
    sx: (x) => m.left + (x - box.xMin) * scaleX,
    sy: (y) => m.top + (box.yMax - y) * scaleY,
    wx: (px) => box.xMin + (px - m.left) / scaleX,
    wy: (py) => box.yMax - (py - m.top) / scaleY,
  };
}

export function clearChart(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = ECON.background;
  ctx.fillRect(0, 0, width, height);
}

/** Axis labels for whole-number ticks only, so a fine tick step never prints the same integer twice. */
export function intLabel(v: number): string {
  return Math.abs(v - Math.round(v)) < 1e-6 ? fmt(v, 0) : '';
}

/** Format a number with a fixed number of decimals and a true minus sign. */
export function fmt(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '–';
  const s = Math.abs(v).toFixed(digits);
  return v < 0 && Number(s) !== 0 ? `−${s}` : s;
}

/** Signed format: +1.2 or −1.2. */
export function signed(v: number, digits = 1): string {
  const s = fmt(v, digits);
  return v > 0 && Number(Math.abs(v).toFixed(digits)) !== 0 ? `+${s}` : s;
}

/** Dollars from billions: $29.4 trillion, $880 billion. */
export function dollarsFromBillions(b: number): string {
  const sign = b < 0 ? '−' : '';
  const a = Math.abs(b);
  return a >= 1000 ? `${sign}$${(a / 1000).toFixed(a >= 10000 ? 1 : 2)} trillion` : `${sign}$${a.toFixed(0)} billion`;
}

export interface AxisOptions {
  xLabel?: string;
  yLabel?: string;
  /** Format tick labels on the y axis. */
  yFormat?: (v: number) => string;
  xFormat?: (v: number) => string;
  xStep?: number;
  yStep?: number;
  /** Draw a stronger line at y = 0. */
  zeroLine?: boolean;
}

/** Grid, axes, tick labels and axis titles. */
export function drawAxes(ctx: CanvasRenderingContext2D, view: PlotView, o: AxisOptions = {}) {
  const x0 = view.sx(view.xMin);
  const x1 = view.sx(view.xMax);
  const y0 = view.sy(view.yMin);
  const y1 = view.sy(view.yMax);
  const dx = o.xStep ?? niceStep(view.xMax - view.xMin, Math.max(2, (x1 - x0) / 70));
  const dy = o.yStep ?? niceStep(view.yMax - view.yMin, Math.max(2, (y0 - y1) / 40));
  const xs: number[] = [];
  for (let x = Math.ceil(view.xMin / dx - 1e-9) * dx; x <= view.xMax + 1e-9; x += dx) xs.push(x);
  const ys: number[] = [];
  for (let y = Math.ceil(view.yMin / dy - 1e-9) * dy; y <= view.yMax + 1e-9; y += dy) ys.push(y);

  ctx.lineWidth = 1;
  ctx.strokeStyle = GRID;
  ctx.beginPath();
  for (const x of xs) {
    const px = Math.round(view.sx(x)) + 0.5;
    ctx.moveTo(px, y0);
    ctx.lineTo(px, y1);
  }
  for (const y of ys) {
    const py = Math.round(view.sy(y)) + 0.5;
    ctx.moveTo(x0, py);
    ctx.lineTo(x1, py);
  }
  ctx.stroke();
  if (o.zeroLine && view.yMin < 0 && view.yMax > 0) {
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
    ctx.beginPath();
    ctx.moveTo(x0, Math.round(view.sy(0)) + 0.5);
    ctx.lineTo(x1, Math.round(view.sy(0)) + 0.5);
    ctx.stroke();
  }
  ctx.strokeStyle = AXIS;
  ctx.beginPath();
  ctx.moveTo(Math.round(x0) + 0.5, y1);
  ctx.lineTo(Math.round(x0) + 0.5, Math.round(y0) + 0.5);
  ctx.lineTo(x1, Math.round(y0) + 0.5);
  ctx.stroke();

  const decimals = (step: number) => Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  const xf = o.xFormat ?? ((v: number) => v.toFixed(decimals(dx)));
  const yf = o.yFormat ?? ((v: number) => fmt(v, decimals(dy)));
  ctx.fillStyle = ECON.muted;
  ctx.font = TINY_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const x of xs) ctx.fillText(xf(x), view.sx(x), y0 + 4);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (const y of ys) ctx.fillText(yf(y), x0 - 5, view.sy(y));

  ctx.fillStyle = ECON.text;
  ctx.font = SMALL_FONT;
  if (o.xLabel) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(o.xLabel, (x0 + x1) / 2, view.height - 3);
  }
  if (o.yLabel) {
    ctx.save();
    ctx.translate(11, (y0 + y1) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(o.yLabel, 0, 0);
    ctx.restore();
  }
}

/** Clip to the plot rectangle until the returned function is called. */
function clipPlot(ctx: CanvasRenderingContext2D, view: PlotView): () => void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(view.sx(view.xMin), view.sy(view.yMax), view.sx(view.xMax) - view.sx(view.xMin), view.sy(view.yMin) - view.sy(view.yMax));
  ctx.clip();
  return () => ctx.restore();
}

/** Grey bands for NBER recessions inside the plot. */
export function shadeRecessions(ctx: CanvasRenderingContext2D, view: PlotView, freq: 4 | 12 = 12) {
  const restore = clipPlot(ctx, view);
  ctx.fillStyle = ECON.recession;
  for (const r of recessions(freq)) {
    if (r.end < view.xMin || r.start > view.xMax) continue;
    const a = view.sx(r.start);
    const b = Math.max(a + 2, view.sx(r.end));
    ctx.fillRect(a, view.sy(view.yMax), b - a, view.sy(view.yMin) - view.sy(view.yMax));
  }
  restore();
}

export interface LineStyle {
  color: string;
  width?: number;
  dash?: number[];
  alpha?: number;
}

/**
 * Stroke a polyline through (x, y) pairs, breaking at null or non-finite
 * values, clipped to the plot.
 */
export function drawPath(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  pts: ArrayLike<readonly [number, number | null]>,
  { color, width = 2, dash, alpha = 1 }: LineStyle
) {
  const restore = clipPlot(ctx, view);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash(dash ?? []);
  ctx.beginPath();
  let pen = false;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    if (y === null || !Number.isFinite(y) || !Number.isFinite(x)) {
      pen = false;
      continue;
    }
    const px = view.sx(x);
    const py = view.sy(Math.max(view.yMin - (view.yMax - view.yMin), Math.min(view.yMax + (view.yMax - view.yMin), y)));
    if (pen) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
    pen = true;
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  restore();
}

/** A horizontal reference line with an optional label at the right. */
export function drawHLine(ctx: CanvasRenderingContext2D, view: PlotView, y: number, color: string, label = '', dash = [4, 4]) {
  if (y < view.yMin || y > view.yMax) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(view.sx(view.xMin), Math.round(view.sy(y)) + 0.5);
  ctx.lineTo(view.sx(view.xMax), Math.round(view.sy(y)) + 0.5);
  ctx.stroke();
  ctx.restore();
  if (label) drawScreenText(ctx, label, view.sx(view.xMax) - 4, view.sy(y) - 3, { color, align: 'right', baseline: 'bottom', font: TINY_FONT });
}

/** Label rows for vertical lines, so that neighbouring labels stack instead of overlapping. */
export function vLineLabelRows(ctx: CanvasRenderingContext2D, view: PlotView, lines: readonly { x: number; label?: string }[]): number[] {
  ctx.font = TINY_FONT;
  const mid = (view.sx(view.xMin) + view.sx(view.xMax)) / 2;
  const taken: [number, number][][] = [];
  return lines.map((l) => {
    if (!l.label || l.x < view.xMin || l.x > view.xMax) return 0;
    const px = view.sx(l.x);
    const w = ctx.measureText(l.label).width + 8;
    const span: [number, number] = px > mid ? [px - w, px] : [px, px + w];
    let row = 0;
    while ((taken[row] ?? []).some(([a, b]) => span[0] < b && span[1] > a)) row++;
    (taken[row] ??= []).push(span);
    return row;
  });
}

/** A vertical marker line with an optional label at the top (moved down `row` lines). */
export function drawVLine(ctx: CanvasRenderingContext2D, view: PlotView, x: number, color: string, label = '', dash = [3, 4], row = 0) {
  if (x < view.xMin || x > view.xMax) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(Math.round(view.sx(x)) + 0.5, view.sy(view.yMax));
  ctx.lineTo(Math.round(view.sx(x)) + 0.5, view.sy(view.yMin));
  ctx.stroke();
  ctx.restore();
  if (label) {
    const right = view.sx(x) > (view.sx(view.xMin) + view.sx(view.xMax)) / 2;
    drawScreenText(ctx, label, view.sx(x) + (right ? -4 : 4), view.sy(view.yMax) + 2 + row * 12, {
      color,
      align: right ? 'right' : 'left',
      font: TINY_FONT,
    });
  }
}

/** A legend of coloured line swatches, at the top left or top right of the plot. */
export function drawKey(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  items: readonly { color: string; label: string; dash?: boolean }[],
  corner: 'left' | 'right' | number = 'left'
) {
  ctx.font = SMALL_FONT;
  const w = Math.max(0, ...items.map((i) => ctx.measureText(i.label).width)) + 24;
  // A number places the key's left edge at that x value, clamped inside the chart.
  const x =
    typeof corner === 'number'
      ? Math.min(view.sx(view.xMax) - w - 6, Math.max(view.sx(view.xMin) + 8, view.sx(corner)))
      : corner === 'left'
        ? view.sx(view.xMin) + 8
        : view.sx(view.xMax) - w - 6;
  let y = view.sy(view.yMax) + 6;
  for (const item of items) {
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 2.5;
    ctx.setLineDash(item.dash ? [4, 3] : []);
    ctx.beginPath();
    ctx.moveTo(x, y + 7);
    ctx.lineTo(x + 16, y + 7);
    ctx.stroke();
    ctx.setLineDash([]);
    drawScreenText(ctx, item.label, x + 21, y, { color: ECON.text, font: SMALL_FONT });
    y += 16;
  }
}

/**
 * Hover tracking along the x axis of a canvas. Returns the hovered world x
 * (or null) and handlers to spread on the canvas. `getView` supplies the
 * latest view.
 */
export function useHover(getView: () => PlotView | null) {
  const [x, setX] = useState<number | null>(null);
  const handlers = {
    onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
      const view = getView();
      if (!view) return;
      const [px] = pointerPos(e);
      const wx = view.wx(px);
      setX(wx >= view.xMin && wx <= view.xMax ? wx : null);
    },
    onPointerLeave() {
      setX(null);
    },
  };
  return { x, handlers };
}

/** Rounded min and max of a set of values with a margin, for automatic y ranges. */
export function niceRange(values: readonly (number | null)[], pad = 0.08, includeZero = false): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) {
    if (v === null || !Number.isFinite(v)) continue;
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  if (!Number.isFinite(lo)) return [0, 1];
  if (includeZero) {
    lo = Math.min(lo, 0);
    hi = Math.max(hi, 0);
  }
  if (hi - lo < 1e-9) {
    lo -= 1;
    hi += 1;
  }
  const span = hi - lo;
  const step = niceStep(span, 5);
  return [Math.floor((lo - pad * span) / step) * step, Math.ceil((hi + pad * span) / step) * step];
}
