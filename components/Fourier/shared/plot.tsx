'use client';

import React from 'react';
import { INK } from './palette';

/**
 * Small SVG plotting pieces shared by the Fourier demos: a frame that maps data to pixels, a
 * path builder that never emits NaN, tick marks at round numbers, axes, and a pointer-to-data
 * converter for demos the reader draws on. Charts are drawn on the module's dark background.
 */

export interface Frame {
  width: number;
  height: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  xDomain: [number, number];
  yDomain: [number, number];
  /** Data x to pixel x. */
  x: (v: number) => number;
  /** Data y to pixel y (up is positive). */
  y: (v: number) => number;
  /** Pixel x back to data x. */
  invertX: (px: number) => number;
  /** Pixel y back to data y. */
  invertY: (py: number) => number;
}

/** A plotting frame: the data box [x0, x1] × [y0, y1] inside a width × height viewBox with margins. */
export function makeFrame(
  width: number,
  height: number,
  xDomain: [number, number],
  yDomain: [number, number],
  margin: { left?: number; right?: number; top?: number; bottom?: number } = {},
): Frame {
  const left = margin.left ?? 36;
  const right = width - (margin.right ?? 10);
  const top = margin.top ?? 10;
  const bottom = height - (margin.bottom ?? 22);
  const [x0, x1raw] = xDomain;
  const [y0, y1raw] = yDomain;
  // A degenerate domain would divide by zero: widen it a little instead.
  const x1 = x1raw > x0 ? x1raw : x0 + 1;
  const y1 = y1raw > y0 ? y1raw : y0 + 1;
  return {
    width,
    height,
    left,
    right,
    top,
    bottom,
    xDomain: [x0, x1],
    yDomain: [y0, y1],
    x: (v) => left + ((v - x0) / (x1 - x0)) * (right - left),
    y: (v) => bottom - ((v - y0) / (y1 - y0)) * (bottom - top),
    invertX: (px) => x0 + ((px - left) / (right - left)) * (x1 - x0),
    invertY: (py) => y0 + ((bottom - py) / (bottom - top)) * (y1 - y0),
  };
}

const clampPx = (v: number) => Math.max(-1e4, Math.min(1e4, v));

/**
 * An SVG path through the points (xs[i], ys[i]). Non-finite values break the line rather than
 * poisoning the path, and wild values are clamped so the markup stays finite.
 */
export function linePath(xs: ArrayLike<number>, ys: ArrayLike<number>, frame: Frame): string {
  const n = Math.min(xs.length, ys.length);
  let d = '';
  let pen = false;
  for (let i = 0; i < n; i++) {
    const vx = xs[i];
    const vy = ys[i];
    if (!Number.isFinite(vx) || !Number.isFinite(vy)) {
      pen = false;
      continue;
    }
    d += `${pen ? 'L' : 'M'}${clampPx(frame.x(vx)).toFixed(1)},${clampPx(frame.y(vy)).toFixed(1)}`;
    pen = true;
  }
  return d;
}

/** Like linePath for y = f(x) sampled at `count` points across the frame's x domain. */
export function functionPath(f: (x: number) => number, frame: Frame, count = 400): string {
  const [x0, x1] = frame.xDomain;
  const xs = new Float64Array(count);
  const ys = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    xs[i] = x0 + ((x1 - x0) * i) / (count - 1);
    ys[i] = f(xs[i]);
  }
  return linePath(xs, ys, frame);
}

/** Round tick values covering [lo, hi], about `count` of them, on steps of 1, 2 or 5 × 10ᵏ. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi <= lo) return [];
  const raw = (hi - lo) / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const out: number[] = [];
  const first = Math.ceil(lo / step - 1e-9);
  const last = Math.floor(hi / step + 1e-9);
  // Multiples of the step, rounded to its precision so 0.1 × 3 prints as 0.3.
  const digits = Math.max(0, -Math.floor(Math.log10(step)));
  for (let k = first; k <= last && out.length < 50; k++) out.push(k === 0 ? 0 : Number((k * step).toFixed(digits)));
  return out;
}

/** A number for display: '—' if it is not finite, otherwise fixed to `digits` with no "-0". */
export function fmt(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  const s = v.toFixed(digits);
  return /^-0(\.0*)?$/.test(s) ? s.slice(1) : s.replace('-', '−');
}

/** Axes for a frame: a zero line (or the bottom edge), light grid lines and round tick labels. */
export function Axes({
  frame,
  xTicks,
  yTicks,
  xLabel,
  yLabel,
  formatX = (v) => fmt(v, Math.abs(v) < 10 && v % 1 !== 0 ? 1 : 0),
  formatY = (v) => fmt(v, Math.abs(v) < 10 && v % 1 !== 0 ? 1 : 0),
}: {
  frame: Frame;
  xTicks?: number[];
  yTicks?: number[];
  xLabel?: string;
  yLabel?: string;
  formatX?: (v: number) => string;
  formatY?: (v: number) => string;
}) {
  const xs = xTicks ?? niceTicks(frame.xDomain[0], frame.xDomain[1], 6);
  const ys = yTicks ?? niceTicks(frame.yDomain[0], frame.yDomain[1], 4);
  const zeroY = frame.yDomain[0] <= 0 && frame.yDomain[1] >= 0 ? frame.y(0) : frame.bottom;
  return (
    <g fontSize={10} fill={INK.dim}>
      {ys.map((v) => (
        <g key={`y${v}`}>
          <line x1={frame.left} x2={frame.right} y1={frame.y(v)} y2={frame.y(v)} stroke={INK.grid} />
          <text x={frame.left - 4} y={frame.y(v) + 3} textAnchor="end">
            {formatY(v)}
          </text>
        </g>
      ))}
      {xs.map((v) => (
        <text key={`x${v}`} x={frame.x(v)} y={frame.bottom + 13} textAnchor="middle">
          {formatX(v)}
        </text>
      ))}
      <line x1={frame.left} x2={frame.right} y1={zeroY} y2={zeroY} stroke={INK.axis} />
      <line x1={frame.left} x2={frame.left} y1={frame.top} y2={frame.bottom} stroke={INK.axis} />
      {xLabel && (
        <text x={frame.right} y={frame.bottom - 4} textAnchor="end">
          {xLabel}
        </text>
      )}
      {yLabel && (
        <text x={frame.left + 4} y={frame.top + 10}>
          {yLabel}
        </text>
      )}
    </g>
  );
}

/** The point under the pointer in an SVG's viewBox coordinates. */
export function svgPoint(e: { clientX: number; clientY: number }, svg: SVGSVGElement): [number, number] {
  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const w = r.width || 1;
  const h = r.height || 1;
  const vw = vb && vb.width ? vb.width : w;
  const vh = vb && vb.height ? vb.height : h;
  return [((e.clientX - r.left) / w) * vw, ((e.clientY - r.top) / h) * vh];
}
