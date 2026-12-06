'use client';

import { useRef } from 'react';
import { drawPoint, drawScreenText, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';
import {
  SMALL_FONT,
  chartView,
  clearChart,
  drawAxes,
  drawHLine,
  drawKey,
  drawPath,
  drawVLine,
  fmt,
  niceRange,
  shadeRecessions,
  useHover,
  vLineLabelRows,
  type Margins,
} from './chart';
import { timeAt, type Series } from '@/lib/macroeconomics/series';

export interface ChartLine {
  pts: readonly (readonly [number, number | null])[];
  color: string;
  label: string;
  dash?: number[];
  width?: number;
  /** Leave out of the legend and the hover readout. */
  quiet?: boolean;
}

export interface TimeChartProps {
  lines: readonly ChartLine[];
  /** x range; defaults to the data's extent. */
  xRange?: [number, number];
  /** y range; defaults to a padded range of the data. */
  yRange?: [number, number];
  includeZero?: boolean;
  yLabel?: string;
  xLabel?: string;
  yFormat?: (v: number) => string;
  xFormat?: (v: number) => string;
  yStep?: number;
  /** Shade NBER recessions (monthly or quarterly dates), or not. */
  recessions?: 4 | 12 | false;
  hLines?: readonly { y: number; color: string; label?: string }[];
  vLines?: readonly { x: number; color: string; label?: string }[];
  /** Coloured spans along x, e.g. a selected window. */
  bands?: readonly { start: number; end: number; color: string }[];
  height?: number;
  legend?: 'left' | 'right' | false;
  /** Format the hovered x for the readout (default: the year). */
  hoverLabel?: (x: number) => string;
  /** Decimals in the hover readout. */
  digits?: number;
  /** Called with the world x when the reader clicks or drags. */
  onPick?: (x: number) => void;
  margins?: Partial<Margins>;
  ariaLabel: string;
}

/** Linear interpolation of a line's value at x (null outside its data or across a gap). */
function lineValueAt(pts: readonly (readonly [number, number | null])[], x: number): number | null {
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    if (x >= x0 && x <= x1) {
      if (y0 === null || y1 === null) return null;
      const f = x1 > x0 ? (x - x0) / (x1 - x0) : 0;
      return y0 + f * (y1 - y0);
    }
  }
  return null;
}

/**
 * A time-series chart: lines, optional recession bands and reference lines,
 * a legend, and a hover readout of every line's value under the pointer.
 */
export function TimeChart({
  lines,
  xRange,
  yRange,
  includeZero = false,
  yLabel,
  xLabel,
  yFormat,
  xFormat,
  yStep,
  recessions = 12,
  hLines = [],
  vLines = [],
  bands = [],
  height = 300,
  legend = 'left',
  hoverLabel,
  digits = 1,
  onPick,
  margins,
  ariaLabel,
}: TimeChartProps) {
  const viewRef = useRef<PlotView | null>(null);
  const hover = useHover(() => viewRef.current);

  const { canvasRef } = useCanvas(
    (ctx, width, h) => {
      let x0 = xRange?.[0] ?? Infinity;
      let x1 = xRange?.[1] ?? -Infinity;
      if (!xRange) {
        for (const l of lines) for (const [x] of l.pts) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
        }
      }
      if (!Number.isFinite(x0) || !Number.isFinite(x1) || x1 <= x0) {
        x0 = 0;
        x1 = 1;
      }
      const ys: number[] = [];
      for (const l of lines) for (const [x, y] of l.pts) if (y !== null && x >= x0 && x <= x1) ys.push(y);
      for (const r of hLines) ys.push(r.y);
      const [lo, hi] = yRange ?? niceRange(ys, 0.06, includeZero);
      const view = chartView(width, h, { xMin: x0, xMax: x1, yMin: lo, yMax: hi }, { left: 44, ...margins });
      viewRef.current = view;
      clearChart(ctx, width, h);
      for (const b of bands) {
        const a = view.sx(Math.max(x0, b.start));
        const c = view.sx(Math.min(x1, b.end));
        if (c > a) {
          ctx.fillStyle = b.color;
          ctx.fillRect(a, view.sy(hi), c - a, view.sy(lo) - view.sy(hi));
        }
      }
      if (recessions) shadeRecessions(ctx, view, recessions);
      drawAxes(ctx, view, { yLabel, xLabel, yFormat, xFormat, yStep, zeroLine: true });
      for (const r of hLines) drawHLine(ctx, view, r.y, r.color, r.label);
      const rows = vLineLabelRows(ctx, view, vLines);
      vLines.forEach((v, k) => drawVLine(ctx, view, v.x, v.color, v.label, undefined, rows[k]));
      for (const l of lines) drawPath(ctx, view, l.pts, { color: l.color, width: l.width ?? 2, dash: l.dash });
      if (legend) drawKey(ctx, view, lines.filter((l) => !l.quiet).map((l) => ({ color: l.color, label: l.label, dash: !!l.dash })), legend);
      const hx = hover.x;
      if (hx !== null) {
        drawVLine(ctx, view, hx, 'rgba(226, 232, 240, 0.45)', '', [2, 3]);
        const rows = lines
          .filter((l) => !l.quiet)
          .map((l) => ({ l, v: lineValueAt(l.pts, hx) }))
          .filter((r): r is { l: ChartLine; v: number } => r.v !== null);
        for (const r of rows) drawPoint(ctx, view, hx, r.v, { color: r.l.color, r: 3.5 });
        const label = hoverLabel ? hoverLabel(hx) : String(Math.floor(hx + 1e-6));
        const right = view.sx(hx) < width * 0.6;
        const px = view.sx(hx) + (right ? 8 : -8);
        let py = view.sy(hi) + 4;
        drawScreenText(ctx, label, px, py, { color: ECON.text, align: right ? 'left' : 'right', font: SMALL_FONT });
        for (const r of rows) {
          py += 15;
          drawScreenText(ctx, `${(yFormat ?? ((v: number) => fmt(v, digits)))(r.v)}`, px, py, {
            color: r.l.color,
            align: right ? 'left' : 'right',
            font: SMALL_FONT,
          });
        }
      }
    },
    [lines, xRange?.[0], xRange?.[1], yRange?.[0], yRange?.[1], hover.x, hLines, vLines, bands, recessions, legend]
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!onPick || !view) return;
    if (e.type === 'pointermove' && e.buttons === 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = view.wx(e.clientX - r.left);
    onPick(Math.max(view.xMin, Math.min(view.xMax, x)));
  };

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full${onPick ? ' cursor-pointer' : ''}`}
      style={{ height, touchAction: onPick ? 'pan-y' : undefined }}
      role="img"
      aria-label={ariaLabel}
      onPointerDown={pick}
      onPointerMove={(e) => {
        hover.handlers.onPointerMove(e);
        pick(e);
      }}
      onPointerLeave={hover.handlers.onPointerLeave}
    />
  );
}

/** Every observation of a series in [from, to) as chart points, keeping missing values as gaps. */
export function seriesPts(s: Series, from = -Infinity, to = Infinity): [number, number | null][] {
  const out: [number, number | null][] = [];
  s.values.forEach((v, i) => {
    const t = timeAt(s, i);
    if (t >= from - 1e-9 && t < to - 1e-9) out.push([t, v]);
  });
  return out;
}
