'use client';

import { useRef } from 'react';
import { niceStep } from '@/lib/calculus/numeric';
import { clamp, drawScreenText, pointerPos, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import type { LinearDemand, LinearSupply } from '@/lib/economics/supply-and-demand/curves';

/**
 * Supply-and-demand charts on a 2D canvas. The plot sits inside margins that
 * hold the axis labels, quantity along the bottom and price up the side, as
 * economists draw it. Views are calculus PlotViews, so the calculus helpers
 * (drawPoint, drawSegment, drawArrow, drawLabel) work on them unchanged.
 */

export const SMALL_FONT = '11px ui-sans-serif, system-ui, sans-serif';
export const BOLD_FONT = '600 12px ui-sans-serif, system-ui, sans-serif';

const GRID = 'rgba(148, 163, 184, 0.10)';
const AXIS = 'rgba(203, 213, 225, 0.55)';

export interface Margins {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

const DEFAULT_MARGINS: Margins = { left: 50, right: 16, top: 16, bottom: 40 };

/** Map quantity [0, qMax] and price [0, pMax] onto the canvas inside the margins. */
export function marketView(width: number, height: number, qMax: number, pMax: number, margins: Partial<Margins> = {}): PlotView {
  const m = { ...DEFAULT_MARGINS, ...margins };
  const scaleX = (width - m.left - m.right) / qMax;
  const scaleY = (height - m.top - m.bottom) / pMax;
  return {
    xMin: 0,
    xMax: qMax,
    yMin: 0,
    yMax: pMax,
    width,
    height,
    scaleX,
    scaleY,
    sx: (q) => m.left + q * scaleX,
    sy: (p) => m.top + (pMax - p) * scaleY,
    wx: (px) => (px - m.left) / scaleX,
    wy: (py) => pMax - (py - m.top) / scaleY,
  };
}

export function clearChart(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = ECON.background;
  ctx.fillRect(0, 0, width, height);
}

/** Format a price: $6.00, or $6 with `digits` 0. Negative amounts get a true minus sign. */
export function money(v: number, digits = 2): string {
  const s = `$${Math.abs(v).toFixed(digits)}`;
  return v < -1e-9 ? `−${s}` : s;
}

/** Format a quantity or plain number with a fixed number of decimals. */
export function num(v: number, digits = 1): string {
  const s = Math.abs(v).toFixed(digits);
  return v < -1e-9 && Number(s) !== 0 ? `−${s}` : s;
}

export function percent(v: number, digits = 0): string {
  return `${num(v * 100, digits)}%`;
}

/** Grid, axes, tick labels and axis titles. */
export function drawMarketAxes(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  {
    xLabel = 'Quantity',
    yLabel = 'Price ($)',
    xStep,
    yStep,
    yPrefix = '$',
  }: { xLabel?: string; yLabel?: string; xStep?: number; yStep?: number; yPrefix?: string } = {}
) {
  const dx = xStep ?? niceStep(view.xMax, Math.max(2, (view.sx(view.xMax) - view.sx(0)) / 70));
  const dy = yStep ?? niceStep(view.yMax, Math.max(2, (view.sy(0) - view.sy(view.yMax)) / 45));
  const x0 = view.sx(0);
  const x1 = view.sx(view.xMax);
  const y0 = view.sy(0);
  const y1 = view.sy(view.yMax);
  ctx.lineWidth = 1;
  ctx.strokeStyle = GRID;
  ctx.beginPath();
  for (let q = dx; q <= view.xMax + 1e-9; q += dx) {
    const px = Math.round(view.sx(q)) + 0.5;
    ctx.moveTo(px, y0);
    ctx.lineTo(px, y1);
  }
  for (let p = dy; p <= view.yMax + 1e-9; p += dy) {
    const py = Math.round(view.sy(p)) + 0.5;
    ctx.moveTo(x0, py);
    ctx.lineTo(x1, py);
  }
  ctx.stroke();
  ctx.strokeStyle = AXIS;
  ctx.beginPath();
  ctx.moveTo(Math.round(x0) + 0.5, y1);
  ctx.lineTo(Math.round(x0) + 0.5, Math.round(y0) + 0.5);
  ctx.lineTo(x1, Math.round(y0) + 0.5);
  ctx.stroke();

  ctx.fillStyle = ECON.muted;
  ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
  const decimals = (step: number) => Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let q = 0; q <= view.xMax + 1e-9; q += dx) ctx.fillText(q.toFixed(decimals(dx)), view.sx(q), y0 + 4);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let p = dy; p <= view.yMax + 1e-9; p += dy) ctx.fillText(`${yPrefix}${p.toFixed(decimals(dy))}`, x0 - 5, view.sy(p));

  ctx.fillStyle = ECON.text;
  ctx.font = SMALL_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(xLabel, (x0 + x1) / 2, view.height - 4);
  ctx.save();
  ctx.translate(12, (y0 + y1) / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = 'middle';
  ctx.fillText(yLabel, 0, 0);
  ctx.restore();
}

/** Clip drawing to the plot rectangle until the returned function is called. */
export function clipToPlot(ctx: CanvasRenderingContext2D, view: PlotView): () => void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(view.sx(0), view.sy(view.yMax), view.sx(view.xMax) - view.sx(0), view.sy(0) - view.sy(view.yMax));
  ctx.clip();
  return () => ctx.restore();
}

/** Fill a polygon given in (quantity, price) coordinates, clipped to the plot. */
export function fillPolygon(ctx: CanvasRenderingContext2D, view: PlotView, pts: readonly (readonly [number, number])[], color: string) {
  if (pts.length < 3) return;
  const restore = clipToPlot(ctx, view);
  ctx.fillStyle = color;
  ctx.beginPath();
  pts.forEach(([q, p], i) => (i ? ctx.lineTo(view.sx(q), view.sy(p)) : ctx.moveTo(view.sx(q), view.sy(p))));
  ctx.closePath();
  ctx.fill();
  restore();
}

/**
 * Stroke the line p = intercept + slope·q across the plot and return its
 * visible end points, or null if it misses the plot entirely.
 */
function drawLinear(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  intercept: number,
  slope: number,
  { color, width = 2.5, dash, alpha = 1 }: { color: string; width?: number; dash?: number[]; alpha?: number }
): [[number, number], [number, number]] | null {
  let lo = 0;
  let hi = view.xMax;
  if (Math.abs(slope) > 1e-12) {
    const qa = (0 - intercept) / slope;
    const qb = (view.yMax - intercept) / slope;
    lo = Math.max(lo, Math.min(qa, qb));
    hi = Math.min(hi, Math.max(qa, qb));
  } else if (intercept < 0 || intercept > view.yMax) return null;
  if (hi <= lo) return null;
  const a: [number, number] = [lo, intercept + slope * lo];
  const b: [number, number] = [hi, intercept + slope * hi];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.setLineDash(dash ?? []);
  ctx.beginPath();
  ctx.moveTo(view.sx(a[0]), view.sy(a[1]));
  ctx.lineTo(view.sx(b[0]), view.sy(b[1]));
  ctx.stroke();
  ctx.restore();
  return [a, b];
}

type CurveStyle = { color?: string; width?: number; dash?: number[]; alpha?: number; label?: string };

function labelEnd(ctx: CanvasRenderingContext2D, view: PlotView, end: [number, number] | undefined, text: string, color: string) {
  if (!end || !text) return;
  const px = clamp(view.sx(end[0]) + 6, 0, view.width - 30);
  const py = clamp(view.sy(end[1]), 10, view.height - 10);
  drawScreenText(ctx, text, px, py, { color, baseline: 'middle', font: BOLD_FONT });
}

/** A demand curve, labelled at its lower end. */
export function drawDemandCurve(ctx: CanvasRenderingContext2D, view: PlotView, D: LinearDemand, style: CurveStyle = {}) {
  const color = style.color ?? ECON.demand;
  const ends = drawLinear(ctx, view, D.a, -D.b, { ...style, color });
  if (style.alpha === undefined || style.alpha > 0.6) labelEnd(ctx, view, ends?.[1], style.label ?? 'D', color);
  return ends;
}

/** A supply curve, labelled at its upper end. */
export function drawSupplyCurve(ctx: CanvasRenderingContext2D, view: PlotView, S: LinearSupply, style: CurveStyle = {}) {
  const color = style.color ?? ECON.supply;
  const ends = drawLinear(ctx, view, S.c, S.d, { ...style, color });
  if (style.alpha === undefined || style.alpha > 0.6) labelEnd(ctx, view, ends?.[1], style.label ?? 'S', color);
  return ends;
}

/** A horizontal price line across the plot, with an optional label on the right. */
export function drawPriceLine(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  p: number,
  { color = ECON.price, label, dash = [6, 5], width = 1.5, to = view.xMax }: { color?: string; label?: string; dash?: number[]; width?: number; to?: number } = {}
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(view.sx(0), view.sy(p));
  ctx.lineTo(view.sx(to), view.sy(p));
  ctx.stroke();
  ctx.restore();
  if (label) drawScreenText(ctx, label, view.sx(to) - 4, view.sy(p) - 3, { color, align: 'right', baseline: 'bottom', font: SMALL_FONT });
}

/** Dashed guides from a point down to the quantity axis and across to the price axis. */
export function drawGuides(ctx: CanvasRenderingContext2D, view: PlotView, q: number, p: number, color = 'rgba(226, 232, 240, 0.35)') {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(view.sx(q), view.sy(p));
  ctx.lineTo(view.sx(q), view.sy(0));
  ctx.moveTo(view.sx(q), view.sy(p));
  ctx.lineTo(view.sx(0), view.sy(p));
  ctx.stroke();
  ctx.restore();
}

/**
 * A horizontal double-headed bracket from q0 to q1 at price p, raised `lift`
 * pixels, with a label centred above it: used for shortages and gluts.
 */
export function drawBracket(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  q0: number,
  q1: number,
  p: number,
  { color, label, lift = 12 }: { color: string; label?: string; lift?: number }
) {
  const a = view.sx(Math.min(q0, q1));
  const b = view.sx(Math.max(q0, q1));
  if (b - a < 2) return;
  const y = view.sy(p) - lift;
  const h = Math.min(6, (b - a) / 3);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a + h, y);
  ctx.lineTo(b - h, y);
  ctx.stroke();
  for (const [x, dir] of [[a, 1], [b, -1]] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + dir * h * 1.4, y - h * 0.8);
    ctx.lineTo(x + dir * h * 1.4, y + h * 0.8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  if (label) drawScreenText(ctx, label, (a + b) / 2, y - 4, { color, align: 'center', baseline: 'bottom', font: BOLD_FONT });
}

/** A legend of coloured swatches drawn in the top-right corner of the plot. */
export function drawLegend(ctx: CanvasRenderingContext2D, view: PlotView, items: readonly { color: string; label: string }[]) {
  ctx.font = SMALL_FONT;
  const w = Math.max(...items.map((i) => ctx.measureText(i.label).width)) + 22;
  const x = view.sx(view.xMax) - w - 4;
  let y = view.sy(view.yMax) + 4;
  for (const item of items) {
    ctx.fillStyle = item.color;
    ctx.fillRect(x, y + 2, 11, 11);
    drawScreenText(ctx, item.label, x + 16, y, { color: ECON.text, font: SMALL_FONT });
    y += 17;
  }
}

/**
 * Pointer handlers for dragging on a canvas. `onDrag(px, py, start)` gets
 * CSS-pixel positions; returning false from the first call (start = true)
 * declines the drag, so a demo can react only to presses near a handle.
 */
export function useCanvasDrag(onDrag: (px: number, py: number, start: boolean) => boolean | void) {
  const activeRef = useRef(false);
  const handlerRef = useRef(onDrag);
  handlerRef.current = onDrag;
  return {
    onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
      const [px, py] = pointerPos(e);
      if (handlerRef.current(px, py, true) === false) return;
      activeRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
      if (!activeRef.current) return;
      const [px, py] = pointerPos(e);
      handlerRef.current(px, py, false);
    },
    onPointerUp() {
      activeRef.current = false;
    },
    onPointerCancel() {
      activeRef.current = false;
    },
  };
}

/** Ease `current` towards `target` with time constant 1/rate; snaps when close. */
export function approach(current: number, target: number, dt: number, rate = 6, snap = 1e-3): number {
  const next = current + (target - current) * (1 - Math.exp(-dt * rate));
  return Math.abs(target - next) < snap ? target : next;
}
