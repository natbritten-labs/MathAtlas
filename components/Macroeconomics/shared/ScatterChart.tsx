'use client';

import { useRef, useState } from 'react';
import { drawScreenText, pointerPos, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import { SMALL_FONT, TINY_FONT, chartView, clearChart, drawAxes, drawKey, drawPath, niceRange, type Margins } from './chart';

export interface ScatterPoint {
  x: number;
  y: number;
  color: string;
  /** Shown on hover. */
  label: string;
  /** A short tag drawn beside the point. */
  tag?: string;
  /** Draw faintly (outside the selected window, say). */
  faint?: boolean;
  /** Draw larger, ringed. */
  highlight?: boolean;
}

export interface ScatterLine {
  slope: number;
  intercept: number;
  color: string;
  label: string;
  dash?: number[];
  from?: number;
  to?: number;
}

/**
 * A scatter plot with fitted lines, an optional path joining the points in
 * order, a legend for the lines, and the nearest point's label on hover.
 */
export function ScatterChart({
  points,
  lines = [],
  connect = false,
  xRange,
  yRange,
  xLabel,
  yLabel,
  height = 320,
  legend = 'right',
  onPick,
  margins,
  ariaLabel,
}: {
  points: readonly ScatterPoint[];
  lines?: readonly ScatterLine[];
  /** Join the points in order with a faint line. */
  connect?: boolean;
  xRange?: [number, number];
  yRange?: [number, number];
  xLabel?: string;
  yLabel?: string;
  height?: number;
  legend?: 'left' | 'right' | false;
  onPick?: (index: number) => void;
  margins?: Partial<Margins>;
  ariaLabel: string;
}) {
  const viewRef = useRef<PlotView | null>(null);
  const [hover, setHover] = useState<number | null>(null);

  const { canvasRef } = useCanvas(
    (ctx, width, h) => {
      const [x0, x1] = xRange ?? niceRange(points.map((p) => p.x), 0.05);
      const [y0, y1] = yRange ?? niceRange(points.map((p) => p.y), 0.08);
      const view = chartView(width, h, { xMin: x0, xMax: x1, yMin: y0, yMax: y1 }, { left: 44, bottom: 38, ...margins });
      viewRef.current = view;
      clearChart(ctx, width, h);
      drawAxes(ctx, view, { xLabel, yLabel, zeroLine: true });
      if (connect && points.length > 1) drawPath(ctx, view, points.filter((p) => !p.faint).map((p) => [p.x, p.y] as [number, number]), { color: 'rgba(226,232,240,0.25)', width: 1 });
      for (const l of lines) {
        const a = Math.max(x0, l.from ?? x0);
        const b = Math.min(x1, l.to ?? x1);
        drawPath(ctx, view, [[a, l.intercept + l.slope * a], [b, l.intercept + l.slope * b]], { color: l.color, width: 2.5, dash: l.dash });
      }
      const order = points.map((_, i) => i).sort((i, j) => Number(!!points[j].faint) - Number(!!points[i].faint));
      for (const i of order) {
        const p = points[i];
        const px = view.sx(p.x);
        const py = view.sy(p.y);
        if (px < view.sx(x0) - 2 || px > view.sx(x1) + 2 || py < view.sy(y1) - 2 || py > view.sy(y0) + 2) continue;
        ctx.globalAlpha = p.faint ? 0.22 : 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.highlight ? 6 : 4, 0, Math.PI * 2);
        ctx.fill();
        if (p.highlight || hover === i) {
          ctx.strokeStyle = ECON.actual;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        if (p.tag && !p.faint) drawScreenText(ctx, p.tag, px + 6, py - 2, { color: ECON.muted, baseline: 'bottom', font: TINY_FONT });
      }
      if (legend && lines.length) drawKey(ctx, view, lines.map((l) => ({ color: l.color, label: l.label, dash: !!l.dash })), legend);
      if (hover !== null && points[hover]) {
        const p = points[hover];
        const px = view.sx(p.x);
        const right = px < width * 0.6;
        drawScreenText(ctx, p.label, px + (right ? 10 : -10), view.sy(p.y) + 4, { color: ECON.text, align: right ? 'left' : 'right', font: SMALL_FONT });
      }
    },
    [points, lines, hover, xRange?.[0], xRange?.[1], yRange?.[0], yRange?.[1]]
  );

  const nearest = (e: React.PointerEvent<HTMLCanvasElement>): number | null => {
    const view = viewRef.current;
    if (!view) return null;
    const [px, py] = pointerPos(e);
    let best: number | null = null;
    let bestD = 18 * 18;
    points.forEach((p, i) => {
      const d = (view.sx(p.x) - px) ** 2 + (view.sy(p.y) - py) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best;
  };

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full${onPick ? ' cursor-pointer' : ''}`}
      style={{ height }}
      role="img"
      aria-label={ariaLabel}
      onPointerMove={(e) => setHover(nearest(e))}
      onPointerLeave={() => setHover(null)}
      onPointerDown={(e) => {
        const i = nearest(e);
        if (i !== null && onPick) onPick(i);
      }}
    />
  );
}

/** A colour for a year on a blue-to-rose ramp by decade, shared by the scatter plots. */
export function decadeColor(year: number): string {
  const palette = ['#60a5fa', '#38bdf8', '#2dd4bf', '#34d399', '#a3e635', '#fbbf24', '#fb923c', '#fb7185', '#f472b6'];
  const k = Math.max(0, Math.min(palette.length - 1, Math.floor((year - 1940) / 10)));
  return palette[k];
}
