'use client';

import { ECON } from '@/components/Economics/shared/palette';
import { INK, drawAxes, makeView, type PlotView } from '@/components/Calculus/shared/plot';
import type { Budget } from '@/lib/economics/consumer-choice/budget';
import { indifferenceCurve, type Preference, type PreferenceKind } from '@/lib/economics/consumer-choice/utility';

/**
 * Drawing helpers for the Consumer Choice demos: a goods-space view with room
 * for axis labels, budget lines and sets, indifference curves and maps. The
 * budget is always purple and indifference curves always pink (ECON), the
 * chosen bundle pale gold, and derived demand curves sky blue.
 */

/** The bundle the buyer picks, and paths traced by it. */
export const CHOSEN = ECON.equilibrium;
/** Substitution effect arrows and compensated demand. */
export const SUBSTITUTION = '#2dd4bf';
/** Income effect arrows. */
export const INCOME = '#fbbf24';
export const GOOD = '#34d399';
export const BAD = '#f43f5e';

export interface Good {
  name: string;
  /** plural unit for axis labels, e.g. "cups" */
  unit: string;
}

/** The pair of goods each kind of taste is illustrated with; x is always on the horizontal axis. */
export const GOODS: Record<PreferenceKind, { x: Good; y: Good }> = {
  'cobb-douglas': { x: { name: 'Coffee', unit: 'cups' }, y: { name: 'Books', unit: 'books' } },
  substitutes: { x: { name: 'Coffee', unit: 'cups' }, y: { name: 'Tea', unit: 'cups' } },
  complements: { x: { name: 'Coffee', unit: 'cups' }, y: { name: 'Milk', unit: 'portions' } },
  quasilinear: { x: { name: 'Coffee', unit: 'cups' }, y: { name: 'Everything else', unit: 'dollars' } },
  ces: { x: { name: 'Coffee', unit: 'cups' }, y: { name: 'Other good', unit: 'units' } },
  subsistence: { x: { name: 'Rice', unit: 'kg' }, y: { name: 'Meat', unit: 'kg' } },
};

export const axisLabel = (g: Good) => `${g.name.toLowerCase()} (${g.unit})`;

/** Format a number for readouts: fixed decimals, minus sign, no "-0". */
export function fmt(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '−∞' : '—';
  const s = v.toFixed(digits);
  return (Number(s) === 0 ? (0).toFixed(digits) : s).replace('-', '−');
}

/** Dollars, e.g. $3.50. */
export const money = (v: number, digits = 2) => `$${fmt(v, digits)}`;

/** First quadrant [0, xMax] × [0, yMax] with a margin on the left and bottom for tick labels. */
export function goodsView(width: number, height: number, xMax: number, yMax: number): PlotView {
  return makeView({ xMin: -xMax * 0.07, xMax, yMin: -yMax * 0.09, yMax }, width, height);
}

/** Dark background, grid and axes named after the goods. */
export function drawGoodsAxes(ctx: CanvasRenderingContext2D, view: PlotView, xLabel: string, yLabel: string) {
  ctx.fillStyle = ECON.background;
  ctx.fillRect(0, 0, view.width, view.height);
  drawAxes(ctx, view, { xLabel, yLabel });
}

/** Run `draw` clipped to the first quadrant, so curves never cover the tick labels. */
export function inQuadrant(ctx: CanvasRenderingContext2D, view: PlotView, draw: () => void) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(view.sx(0), 0, view.width - view.sx(0), view.sy(0));
  ctx.clip();
  draw();
  ctx.restore();
}

/** Stroke a polyline given in world coordinates. */
export function strokePath(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  pts: readonly (readonly [number, number])[],
  { color = INK.white, width = 2, dash }: { color?: string; width?: number; dash?: number[] } = {}
) {
  if (pts.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.setLineDash(dash ?? []);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
  ctx.stroke();
  ctx.setLineDash([]);
}

/** Fill a polygon given in world coordinates. */
export function fillPolygon(ctx: CanvasRenderingContext2D, view: PlotView, pts: readonly (readonly [number, number])[], color: string) {
  if (pts.length < 3) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
  ctx.closePath();
  ctx.fill();
}

/** The budget line between its intercepts. */
export function drawBudgetLine(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  { px, py, income }: Budget,
  opts: { color?: string; width?: number; dash?: number[] } = {}
) {
  strokePath(ctx, view, [[0, income / py], [income / px, 0]], { color: ECON.budget, width: 2.5, ...opts });
}

/** Shade the affordable triangle under a budget line. */
export function shadeBudgetSet(ctx: CanvasRenderingContext2D, view: PlotView, { px, py, income }: Budget, color = 'rgba(192, 132, 252, 0.16)') {
  fillPolygon(ctx, view, [[0, 0], [0, income / py], [income / px, 0]], color);
}

/** The indifference curve of level u, clipped to the view. Returns its points. */
export function drawIndifference(
  ctx: CanvasRenderingContext2D,
  view: PlotView,
  pref: Preference,
  u: number,
  { color = ECON.indifference, width = 2.25, dash }: { color?: string; width?: number; dash?: number[] } = {}
): [number, number][] {
  const pts = indifferenceCurve(pref, u, view.xMax, view.yMax * 1.02);
  strokePath(ctx, view, pts, { color, width, dash });
  return pts;
}

/** Faint indifference curves at the given levels. */
export function drawIndifferenceMap(ctx: CanvasRenderingContext2D, view: PlotView, pref: Preference, levels: number[], alpha = 0.28) {
  for (const u of levels) drawIndifference(ctx, view, pref, u, { color: `rgba(240, 171, 252, ${alpha})`, width: 1.25 });
}

/**
 * The region of bundles preferred to those on an indifference curve: the
 * curve's points closed off through the top-right corner of the view.
 */
export function betterThanRegion(view: PlotView, curve: [number, number][]): [number, number][] {
  if (curve.length < 2) return [];
  const first = curve[0];
  const last = curve[curve.length - 1];
  const top = view.yMax * 1.02;
  const poly: [number, number][] = [...curve];
  poly.push(last[1] < 1e-6 ? [view.xMax, 0] : [view.xMax, last[1]]);
  poly.push([view.xMax, top], [first[0], top]);
  return poly;
}

/** A dot with a soft glow, for the chosen bundle. */
export function glowPoint(ctx: CanvasRenderingContext2D, view: PlotView, x: number, y: number, color: string, r = 6) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(view.sx(x), view.sy(y), r, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(view.sx(x), view.sy(y), r, 0, 2 * Math.PI);
  ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** A handle the reader can drag: a ring that fills on hover. */
export function drawHandle(ctx: CanvasRenderingContext2D, px: number, py: number, color: string, active = false) {
  ctx.beginPath();
  ctx.arc(px, py, active ? 9 : 7.5, 0, 2 * Math.PI);
  ctx.fillStyle = active ? color : ECON.background;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = color;
  ctx.stroke();
}

/** Screen distance from a pointer to a world point. */
export function screenDistance(view: PlotView, px: number, py: number, x: number, y: number): number {
  return Math.hypot(view.sx(x) - px, view.sy(y) - py);
}
