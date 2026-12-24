'use client';

import React, { useEffect, useRef } from 'react';
import { niceTicks, tickText, useWidth } from '@/components/CollatzConjecture/shared/chart';
import { Axes, linear } from '@/components/Codes/shared/Kit';
import { INK } from './palette';

export { Board, Caption, Key, Panels, TextField, plural } from '@/components/Codes/shared/Kit';
export { PixelSvg, pathThrough, superscript, useLoop } from '@/components/CollatzConjecture/shared/chart';

export const whole = (n: number | bigint): string => n.toLocaleString('en-US');

export interface PlotScale {
  x: (v: number) => number;
  y: (v: number) => number;
  box: { left: number; right: number; top: number; bottom: number };
  w: number;
  h: number;
}

const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹';
/** The font's own superscript digits are too small to read on an axis, so an exponent is set as raised text. */
const tick = (text: string): React.ReactNode => {
  const at = text.search(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]/);
  if (at < 0) return text;
  const exponent = [...text.slice(at)].map((c) => (c === '⁻' ? '−' : RAISED.indexOf(c))).join('');
  return <>{text.slice(0, at)}<tspan dy={-4} fontSize={9.5}>{exponent}</tspan></>;
};

/**
 * A chart in real pixels: axes, an optional canvas layer for large scatters, and SVG children on top.
 * `paint` draws the canvas layer; it runs after every render, so memoise what it reads.
 */
export function Plot({
  height = 320,
  label,
  x: xs,
  y: ys,
  xLabel,
  yLabel,
  xTicks,
  yTicks,
  formatX = tickText,
  formatY = tickText,
  left = 46,
  paint,
  onPoint,
  children,
}: {
  height?: number;
  label: string;
  x: readonly [number, number];
  y: readonly [number, number];
  xLabel?: string;
  yLabel?: string;
  xTicks?: number[];
  yTicks?: number[];
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
  left?: number;
  paint?: (ctx: CanvasRenderingContext2D, s: PlotScale) => void;
  /** Data coordinates of a press or a drag across the plot. */
  onPoint?: (x: number, y: number) => void;
  children?: (s: PlotScale) => React.ReactNode;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const w = Math.max(240, width);
  const box = { left, right: w - 14, top: 26, bottom: height - 38 };
  const x = linear(xs[0], xs[1], box.left, box.right);
  const y = linear(ys[0], ys[1], box.bottom, box.top);
  const scale: PlotScale = { x, y, box, w, h: height };

  useEffect(() => {
    const el = canvas.current;
    if (!el || !paint) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = Math.round(w * dpr);
    el.height = Math.round(height * dpr);
    const ctx = el.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(box.left, box.top, box.right - box.left, box.bottom - box.top);
    ctx.clip();
    paint(ctx, scale);
    ctx.restore();
  });

  const point = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width) return;
    const px = ((e.clientX - r.left) / r.width) * w;
    const py = ((e.clientY - r.top) / r.height) * height;
    const at = (v: number, a: number, b: number, lo: number, hi: number) => lo + (Math.max(0, Math.min(1, (v - a) / (b - a)))) * (hi - lo);
    onPoint?.(at(px, box.left, box.right, xs[0], xs[1]), at(py, box.bottom, box.top, ys[0], ys[1]));
  };

  return (
    <div ref={ref} className="relative w-full">
      {paint && <canvas ref={canvas} aria-hidden className="pointer-events-none absolute left-0 top-0" style={{ width: w, height }} />}
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${w} ${height}`}
        role="img"
        aria-label={label}
        className="relative block"
        style={{ touchAction: onPoint ? 'pan-y pinch-zoom' : undefined, cursor: onPoint ? 'crosshair' : undefined }}
        onPointerDown={onPoint ? point : undefined}
        onPointerMove={onPoint ? (e) => e.buttons > 0 && point(e) : undefined}
      >
        <Axes
          box={box}
          x={x}
          y={y}
          xTicks={xTicks ?? niceTicks(xs[0], xs[1], w < 480 ? 4 : 7)}
          yTicks={yTicks ?? niceTicks(ys[0], ys[1], 5)}
          xLabel={xLabel}
          yLabel={yLabel}
          formatX={(v) => tick(formatX(v))}
          formatY={(v) => tick(formatY(v))}
        />
        {children?.(scale)}
      </svg>
    </div>
  );
}

/** A square dot on a canvas, cheaper than an arc when there are tens of thousands. */
export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** A number in a coloured pill, for sums written out in a board. */
export function Chip({ children, c = INK.prime, solid = false }: { children: React.ReactNode; c?: string; solid?: boolean }) {
  return (
    <span className="inline-block rounded px-1.5 py-0.5 font-mono text-sm font-semibold tabular-nums [overflow-wrap:anywhere]" style={solid ? { background: c, color: INK.background } : { color: c, border: `1px solid ${c}` }}>
      {children}
    </span>
  );
}
