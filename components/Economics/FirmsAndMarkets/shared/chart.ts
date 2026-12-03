'use client';

import { useRef } from 'react';
import {
  clear,
  drawAxes,
  drawScreenText,
  makeView,
  pointerPos,
  type PlotBox,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';

/**
 * Small additions to the calculus plot helpers for the Firms and Markets
 * charts: a framed view with room for tick labels, filled rectangles and
 * polygons in world coordinates, a legend row, and pointer dragging that
 * works the same for mouse, pen and touch.
 */

export const CHART_HEIGHT = 340;
export const SMALL_FONT = '11px ui-sans-serif, system-ui, sans-serif';

/**
 * A view whose box starts a little below and left of the origin so the axis
 * labels sit inside the canvas, cleared to the economics background, with
 * axes drawn.
 */
export function econView(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  box: { xMax: number; yMax: number; xMin?: number; yMin?: number },
  labels: { xLabel?: string; yLabel?: string; xStep?: number; yStep?: number } = {}
): PlotView {
  const xMin = box.xMin ?? -box.xMax * 0.07;
  const yMin = box.yMin ?? -box.yMax * 0.08;
  const view = makeView({ xMin, xMax: box.xMax, yMin, yMax: box.yMax } satisfies PlotBox, width, height);
  clear(ctx, view, ECON.background);
  drawAxes(ctx, view, labels);
  return view;
}

/** Fill the world-space rectangle with corners (x0, y0) and (x1, y1). */
export function fillRect(ctx: CanvasRenderingContext2D, view: PlotView, x0: number, y0: number, x1: number, y1: number, color: string) {
  const px = Math.min(view.sx(x0), view.sx(x1));
  const py = Math.min(view.sy(y0), view.sy(y1));
  ctx.fillStyle = color;
  ctx.fillRect(px, py, Math.abs(view.sx(x1) - view.sx(x0)), Math.abs(view.sy(y1) - view.sy(y0)));
}

/** Fill a polygon given in world coordinates. */
export function fillPolygon(ctx: CanvasRenderingContext2D, view: PlotView, points: [number, number][], color: string) {
  if (points.length < 3) return;
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
  ctx.closePath();
  ctx.fill();
}

/** A row of coloured legend entries along the top of a chart, right-aligned. */
export function drawLegend(ctx: CanvasRenderingContext2D, width: number, entries: [string, string][], y = 8) {
  ctx.font = SMALL_FONT;
  let x = width - 10;
  for (let i = entries.length - 1; i >= 0; i--) {
    const [label, color] = entries[i];
    const w = ctx.measureText(label).width;
    drawScreenText(ctx, label, x, y, { color, align: 'right', font: SMALL_FONT });
    ctx.fillStyle = color;
    ctx.fillRect(x - w - 14, y + 4, 9, 3);
    x -= w + 24;
  }
}

/**
 * Pointer handlers for dragging on a canvas: `onDrag(px, py)` fires on
 * press and on every move while held, in CSS pixels relative to the canvas.
 */
export function useCanvasDrag(onDrag: (px: number, py: number) => void, onStart?: (px: number, py: number) => boolean) {
  const dragging = useRef(false);
  const handler = useRef(onDrag);
  handler.current = onDrag;
  return {
    onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
      const [px, py] = pointerPos(e);
      if (onStart && !onStart(px, py)) return;
      dragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      handler.current(px, py);
    },
    onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
      if (dragging.current) handler.current(...pointerPos(e));
    },
    onPointerUp() {
      dragging.current = false;
    },
    onPointerCancel() {
      dragging.current = false;
    },
  };
}

/** Dollars with a sign that reads well: $1,234, −$56, $3.50. */
export function money(v: number, cents = false): string {
  const abs = Math.abs(v);
  const s = cents || (abs < 10 && abs % 1 !== 0) ? abs.toFixed(2) : Math.round(abs).toLocaleString('en-US');
  return `${v < -0.005 ? '−' : ''}$${s}`;
}

/** A number to a fixed number of decimals, dropping a trailing ".0". */
export function num(v: number, digits = 1): string {
  const s = v.toFixed(digits);
  return (s.includes('.') ? s.replace(/\.?0+$/, '') : s).replace('-', '−');
}

/**
 * Colours for production quantities, which the shared palette leaves open.
 * They pair with cost colours in the Costs lesson: marginal product (lime)
 * mirrors marginal cost, average product (amber) mirrors average variable cost.
 */
export const PRODUCT = {
  total: '#f8fafc',
  marginal: '#a3e635',
  marginalSoft: 'rgba(163, 230, 53, 0.55)',
  average: '#fbbf24',
  negative: 'rgba(244, 63, 94, 0.7)',
};

/** Identity colours for rival firms in the oligopoly demos (indigo and pink). */
export const FIRM = ['#818cf8', '#f9a8d4'] as const;
