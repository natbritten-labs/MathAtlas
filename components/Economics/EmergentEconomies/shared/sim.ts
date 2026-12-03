'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { drawScreenText, pointerPos } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';

/**
 * Shared pieces for the Emergent Economies simulations: the module's agent
 * colours, a hook that pauses animation when a demo scrolls off screen, and
 * small chart panels drawn in pixel boxes (time series, Lorenz curve, log
 * histogram) so a single canvas can hold a simulation and its linked charts.
 */

/** The two groups in Schelling's city, and empty lots. Cyan and coral stay distinct for most colour-vision types. */
export const GROUP = { a: '#22d3ee', b: '#fb7185', empty: '#12142c' };

/** Money and wealth: coins, rich agents, the Gini line. */
export const GOLD = '#fbbf24';
export const SUGAR = '#facc15';
export const SPICE = '#f87171';
/** A single neutral series colour that reads on the dark panel. */
export const SERIES = '#e2e8f0';
export const GOOD = '#34d399';
export const BAD = '#f43f5e';

export const FONT = '11px ui-sans-serif, system-ui, sans-serif';
export const TINY = '10px ui-sans-serif, system-ui, sans-serif';

/** True while the element is at least partly on screen. */
export function useOnScreen<T extends Element>(ref: RefObject<T | null>): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '80px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return visible;
}

/**
 * Call `onTick` at most every `seconds`, for throttling React state updates
 * (readouts and callouts) while a simulation animates on canvas at 60 fps.
 */
export function useThrottle(seconds = 0.15) {
  const last = useRef(0);
  return (dt: number, onTick: () => void) => {
    last.current += dt;
    if (last.current >= seconds) {
      last.current = 0;
      onTick();
    }
  };
}

/**
 * Pointer painting on a canvas: `paint(px, py)` on press and while held,
 * for mouse, pen and touch alike.
 */
export function usePaint(paint: (px: number, py: number) => void) {
  const down = useRef(false);
  const handler = useRef(paint);
  handler.current = paint;
  return {
    onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
      down.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      handler.current(...pointerPos(e));
    },
    onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
      if (down.current) handler.current(...pointerPos(e));
    },
    onPointerUp() {
      down.current = false;
    },
    onPointerCancel() {
      down.current = false;
    },
  };
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A dark rounded panel with a title in its top-left corner; returns the inner plotting box. */
export function panel(ctx: CanvasRenderingContext2D, box: Box, title?: string, { padLeft = 30, padBottom = 18 } = {}): Box {
  ctx.fillStyle = 'rgba(148, 163, 184, 0.05)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1, 8);
  ctx.fill();
  ctx.stroke();
  if (title) drawScreenText(ctx, title, box.x + 10, box.y + 7, { color: ECON.text, font: FONT });
  const top = title ? 26 : 10;
  return { x: box.x + padLeft, y: box.y + top, w: box.w - padLeft - 10, h: box.h - top - padBottom };
}

/** Horizontal guide lines with labels on the left of the plotting box. */
export function yTicks(ctx: CanvasRenderingContext2D, b: Box, ticks: readonly number[], lo: number, hi: number, fmt: (v: number) => string, log = false) {
  const map = scaler(b, lo, hi, log);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const t of ticks) {
    const y = Math.round(map(t)) + 0.5;
    ctx.moveTo(b.x, y);
    ctx.lineTo(b.x + b.w, y);
  }
  ctx.stroke();
  for (const t of ticks) drawScreenText(ctx, fmt(t), b.x - 4, map(t), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
}

/** Value → screen y inside a box, optionally on a log scale. */
export function scaler(b: Box, lo: number, hi: number, log = false): (v: number) => number {
  if (log) {
    const a = Math.log(lo);
    const span = Math.log(hi) - a;
    return (v) => b.y + b.h - ((Math.log(Math.max(v, lo * 1e-3)) - a) / span) * b.h;
  }
  return (v) => b.y + b.h - ((v - lo) / (hi - lo)) * b.h;
}

/**
 * A line through `values` spread evenly across the box (or across `slots`
 * positions, so a series can grow from the left), clipped to the box.
 */
export function series(
  ctx: CanvasRenderingContext2D,
  b: Box,
  values: ArrayLike<number>,
  lo: number,
  hi: number,
  { color = SERIES, width = 1.75, slots, log = false, fill, dash }: { color?: string; width?: number; slots?: number; log?: boolean; fill?: string; dash?: number[] } = {}
) {
  const n = values.length;
  if (n < 1) return;
  const map = scaler(b, lo, hi, log);
  const span = Math.max(1, (slots ?? n) - 1);
  const px = (i: number) => b.x + (i / span) * b.w;
  ctx.save();
  ctx.beginPath();
  ctx.rect(b.x, b.y - 2, b.w, b.h + 4);
  ctx.clip();
  if (fill) {
    ctx.beginPath();
    ctx.moveTo(px(0), b.y + b.h);
    for (let i = 0; i < n; i++) ctx.lineTo(px(i), Math.max(b.y, Math.min(b.y + b.h, map(values[i]))));
    ctx.lineTo(px(n - 1), b.y + b.h);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    if (!Number.isFinite(v)) {
      started = false;
      continue;
    }
    const y = Math.max(b.y, Math.min(b.y + b.h, map(v)));
    if (started) ctx.lineTo(px(i), y);
    else ctx.moveTo(px(i), y);
    started = true;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.setLineDash(dash ?? []);
  ctx.stroke();
  ctx.restore();
}

/** A dashed horizontal reference line across the box with an optional label at its right end. */
export function refLine(ctx: CanvasRenderingContext2D, b: Box, v: number, lo: number, hi: number, color: string, label?: string, log = false) {
  const y = scaler(b, lo, hi, log)(v);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.25;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(b.x, y);
  ctx.lineTo(b.x + b.w, y);
  ctx.stroke();
  ctx.setLineDash([]);
  if (label) drawScreenText(ctx, label, b.x + b.w - 2, y - 3, { color, align: 'right', baseline: 'bottom', font: TINY });
}

/** A Lorenz curve over the equality diagonal, the gap between them shaded. */
export function lorenzChart(ctx: CanvasRenderingContext2D, box: Box, points: readonly [number, number][], color = GOLD, title = 'Lorenz curve') {
  const b = panel(ctx, box, title, { padLeft: 12, padBottom: 12 });
  const side = Math.min(b.w, b.h);
  const ox = b.x + (b.w - side) / 2;
  const oy = b.y + (b.h + side) / 2;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + 0.5, oy - side + 0.5, side, side);
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  ctx.lineTo(ox + side, oy - side);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(ox, oy);
  for (const [x, y] of points) ctx.lineTo(ox + x * side, oy - y * side);
  ctx.lineTo(ox + side, oy - side);
  ctx.closePath();
  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.fill();
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(ox + x * side, oy - y * side) : ctx.moveTo(ox + x * side, oy - y * side)));
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawScreenText(ctx, 'equality', ox + side * 0.52, oy - side * 0.58, { color: ECON.muted, font: TINY, align: 'right' });
  drawScreenText(ctx, 'people, poorest first →', ox + side, oy + 2, { color: ECON.muted, font: TINY, align: 'right' });
}

/**
 * Bars for a log-binned histogram (counts from `logHistogram`), with decade
 * labels along the bottom. `scale` multiplies values for the labels (e.g.
 * wealth relative to the start).
 */
export function logHistogramChart(
  ctx: CanvasRenderingContext2D,
  box: Box,
  counts: Int32Array,
  lo: number,
  hi: number,
  { color = GOLD, title, label = (v: number) => `${v}`, maxCount }: { color?: string; title?: string; label?: (v: number) => string; maxCount?: number } = {}
) {
  const b = panel(ctx, box, title, { padLeft: 12, padBottom: 20 });
  const top = maxCount ?? Math.max(1, ...counts);
  const bw = b.w / counts.length;
  ctx.fillStyle = color;
  for (let i = 0; i < counts.length; i++) {
    if (!counts[i]) continue;
    // square-root heights keep a few rich agents visible next to a crowd of poor ones
    const h = Math.sqrt(counts[i] / top) * b.h;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(b.x + i * bw + 0.5, b.y + b.h - h, Math.max(1, bw - 1), h);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.4)';
  ctx.beginPath();
  ctx.moveTo(b.x, b.y + b.h + 0.5);
  ctx.lineTo(b.x + b.w, b.y + b.h + 0.5);
  ctx.stroke();
  const a = Math.log10(lo);
  const z = Math.log10(hi);
  for (let d = Math.ceil(a); d <= Math.floor(z); d++) {
    const x = b.x + ((d - a) / (z - a)) * b.w;
    drawScreenText(ctx, label(Math.pow(10, d)), x, b.y + b.h + 4, { color: ECON.muted, align: 'center', font: TINY });
  }
}

/** Format a share 0…1 as a whole percentage. */
export const pct = (v: number, digits = 0) => `${(v * 100).toFixed(digits)}%`;
