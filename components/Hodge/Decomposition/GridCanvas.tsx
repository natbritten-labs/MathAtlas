'use client';

/**
 * One flow on the flat torus drawn as arrows on a square whose opposite edges are glued, optionally
 * over a shaded function (on the vertices or on the cells). Painting is optional: given `onPaint`, the
 * canvas reports pointer presses and drags in grid coordinates (y up, wrapped into [0, n)).
 */
import React, { useRef } from 'react';
import { vertexVector, type GridFlow } from '@/lib/hodge/grid-flow';
import { INK, arrow, label, pointerPos, useCanvas } from '../shared/canvas';
import { divergingRgb } from './shared';

export interface PaintEvent {
  x: number;
  y: number;
  /** the movement since the last event, in grid units (zero on the first press) */
  dx: number;
  dy: number;
  first: boolean;
}

/** Arrows are drawn at every `ARROW_STEP`-th vertex in each direction. */
const ARROW_STEP = 3;

/** The largest arrow, in flow units, over the vertices where arrows are drawn. */
export function largestArrow(w: GridFlow): number {
  let m = 0;
  for (let j = 0; j < w.n; j += ARROW_STEP)
    for (let i = 0; i < w.n; i += ARROW_STEP) {
      const [x, y] = vertexVector(w, i, j);
      m = Math.max(m, Math.hypot(x, y));
    }
  return m;
}

function square(width: number, height: number) {
  const side = Math.max(40, Math.min(width, height) - 16);
  return { side, left: (width - side) / 2, top: (height - side) / 2 };
}

export function GridCanvas({
  flow,
  colour,
  shade,
  shadeOn = 'cells',
  scale,
  onPaint,
  onPaintEnd,
  ariaLabel,
  caption,
}: {
  flow: GridFlow;
  colour: string;
  /** a value per vertex or per cell, shaded on the diverging scale (emerald positive, rose negative) */
  shade?: ArrayLike<number> | null;
  shadeOn?: 'vertices' | 'cells';
  /** the flow size that gets the longest arrow; shared by all four pictures */
  scale: number;
  onPaint?: (e: PaintEvent) => void;
  onPaintEnd?: () => void;
  ariaLabel: string;
  /** a short label drawn in the corner */
  caption: string;
}) {
  const n = flow.n;
  const ref = useCanvas(
    (ctx, width, height) => {
      const { side, left, top } = square(width, height);
      const cell = side / n;
      const X = (x: number) => left + x * cell;
      const Y = (y: number) => top + side - y * cell;
      // Shading.
      if (shade) {
        let max = 0;
        for (let k = 0; k < shade.length; k++) max = Math.max(max, Math.abs(shade[k]));
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            let v: number;
            if (shadeOn === 'cells') v = shade[i + n * j];
            else {
              const i1 = (i + 1) % n;
              const j1 = (j + 1) % n;
              v = (shade[i + n * j] + shade[i1 + n * j] + shade[i + n * j1] + shade[i1 + n * j1]) / 4;
            }
            ctx.fillStyle = divergingRgb(max > 1e-12 ? v / max : 0);
            ctx.fillRect(X(i) - 0.25, Y(j + 1) - 0.25, cell + 0.5, cell + 0.5);
          }
      } else {
        ctx.fillStyle = INK.panel;
        ctx.fillRect(left, top, side, side);
      }
      // Faint grid every 8 cells, and the glued border.
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let k = 8; k < n; k += 8) {
        ctx.moveTo(X(k), Y(0));
        ctx.lineTo(X(k), Y(n));
        ctx.moveTo(X(0), Y(k));
        ctx.lineTo(X(n), Y(k));
      }
      ctx.stroke();
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = INK.muted;
      ctx.strokeRect(left, top, side, side);
      ctx.restore();
      // Arrows.
      const spacing = ARROW_STEP * cell;
      const pxPerUnit = scale > 1e-12 ? (0.95 * spacing) / scale : 0;
      for (let j = 0; j < n; j += ARROW_STEP)
        for (let i = 0; i < n; i += ARROW_STEP) {
          const [vx, vy] = vertexVector(flow, i, j);
          const dx = vx * pxPerUnit;
          const dy = -vy * pxPerUnit;
          if (Math.hypot(dx, dy) < 0.6) continue;
          const cx = X(i + ARROW_STEP / 2) - dx / 2;
          const cy = Y(j + ARROW_STEP / 2) - dy / 2;
          arrow(ctx, cx, cy, dx, dy, colour, 1.4);
        }
      label(ctx, caption, left + 6, top + 14, colour);
    },
    [flow, colour, shade, shadeOn, scale, caption, n],
  );

  const last = useRef<[number, number] | null>(null);
  const toGrid = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const [px, py] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const { side, left, top } = square(r.width, r.height);
    return [((px - left) / side) * n, ((top + side - py) / side) * n];
  };
  const wrap = (x: number) => ((x % n) + n) % n;

  const handlers = onPaint
    ? {
        onPointerDown: (e: React.PointerEvent<HTMLCanvasElement>) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const [x, y] = toGrid(e);
          last.current = [x, y];
          onPaint({ x: wrap(x), y: wrap(y), dx: 0, dy: 0, first: true });
        },
        onPointerMove: (e: React.PointerEvent<HTMLCanvasElement>) => {
          if (!last.current) return;
          const [x, y] = toGrid(e);
          const dx = x - last.current[0];
          const dy = y - last.current[1];
          if (Math.hypot(dx, dy) < 1.5) return;
          last.current = [x, y];
          onPaint({ x: wrap(x), y: wrap(y), dx, dy, first: false });
        },
        onPointerUp: () => {
          if (last.current) onPaintEnd?.();
          last.current = null;
        },
        onPointerCancel: () => {
          last.current = null;
        },
      }
    : {};

  return <canvas ref={ref} {...handlers} className={`h-[270px] w-full ${onPaint ? 'cursor-crosshair touch-none' : ''}`} aria-label={ariaLabel} />;
}
