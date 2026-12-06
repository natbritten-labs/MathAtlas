'use client';

/**
 * Small chart helpers for the auction lessons, drawn in pixel boxes on top
 * of the shared panel/yTicks helpers, so one canvas can hold several charts.
 */
import { drawScreenText } from '@/components/Calculus/shared/plot';
import { TINY, type Box } from '@/components/EmergentEconomies/shared/sim';
import { INK } from '../shared/ink';

export interface Axes {
  b: Box;
  xlo: number;
  xhi: number;
  ylo: number;
  yhi: number;
}

export const sx = (a: Axes, x: number) => a.b.x + ((x - a.xlo) / (a.xhi - a.xlo)) * a.b.w;
const sy = (a: Axes, y: number) => a.b.y + a.b.h - ((y - a.ylo) / (a.yhi - a.ylo)) * a.b.h;

/** Tick labels under the box. */
export function xTicks(ctx: CanvasRenderingContext2D, a: Axes, ticks: readonly number[], fmt: (v: number) => string) {
  ctx.strokeStyle = INK.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const t of ticks) {
    const x = Math.round(sx(a, t)) + 0.5;
    ctx.moveTo(x, a.b.y);
    ctx.lineTo(x, a.b.y + a.b.h);
  }
  ctx.stroke();
  for (const t of ticks) drawScreenText(ctx, fmt(t), sx(a, t), a.b.y + a.b.h + 3, { color: INK.muted, align: 'center', font: TINY });
}

/** A function y = f(x) across the box, clipped to it. */
export function curve(
  ctx: CanvasRenderingContext2D,
  a: Axes,
  f: (x: number) => number,
  { color, width = 2, dash, from = a.xlo, to = a.xhi, steps = 200 }: { color: string; width?: number; dash?: number[]; from?: number; to?: number; steps?: number }
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(a.b.x, a.b.y - 1, a.b.w, a.b.h + 2);
  ctx.clip();
  ctx.beginPath();
  let started = false;
  for (let i = 0; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps;
    const y = f(x);
    if (!Number.isFinite(y)) {
      started = false;
      continue;
    }
    if (started) ctx.lineTo(sx(a, x), sy(a, y));
    else ctx.moveTo(sx(a, x), sy(a, y));
    started = true;
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash ?? []);
  ctx.stroke();
  ctx.restore();
}

/** A vertical marker at x with an optional label at the top. */
export function vMark(ctx: CanvasRenderingContext2D, a: Axes, x: number, color: string, label?: string, { dash = [4, 4], align = 'center' as CanvasTextAlign } = {}) {
  if (x < a.xlo || x > a.xhi) return;
  const px = sx(a, x);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(px, a.b.y);
  ctx.lineTo(px, a.b.y + a.b.h);
  ctx.stroke();
  ctx.setLineDash([]);
  if (label) drawScreenText(ctx, label, px, a.b.y + 2, { color, align, font: TINY });
}

/** A filled dot at (x, y) in axis coordinates. */
export function dot(ctx: CanvasRenderingContext2D, a: Axes, x: number, y: number, color: string, r = 4) {
  ctx.beginPath();
  ctx.arc(sx(a, x), sy(a, y), r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

/** Histogram bars over [xlo, xhi] from counts, scaled so `max` reaches the top. */
export function bars(ctx: CanvasRenderingContext2D, a: Axes, counts: readonly number[], max: number, fill: string) {
  const w = a.b.w / counts.length;
  ctx.fillStyle = fill;
  counts.forEach((c, i) => {
    if (c <= 0 || max <= 0) return;
    const h = Math.min(1, c / max) * a.b.h;
    ctx.fillRect(a.b.x + i * w + 0.5, a.b.y + a.b.h - h, Math.max(1, w - 1), h);
  });
}

/** Shade the region between y = lo(x) and y = hi(x) over [from, to]. */
export function band(ctx: CanvasRenderingContext2D, a: Axes, lo: (x: number) => number, hi: (x: number) => number, from: number, to: number, fill: string, steps = 120) {
  if (to <= from) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(a.b.x, a.b.y, a.b.w, a.b.h);
  ctx.clip();
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const x = from + ((to - from) * i) / steps;
    const p = [sx(a, x), sy(a, hi(x))] as const;
    if (i === 0) ctx.moveTo(...p);
    else ctx.lineTo(...p);
  }
  for (let i = steps; i >= 0; i--) {
    const x = from + ((to - from) * i) / steps;
    ctx.lineTo(sx(a, x), sy(a, lo(x)));
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

/** A row of coloured legend entries starting at (x, y). */
export function legend(ctx: CanvasRenderingContext2D, x: number, y: number, items: readonly [string, string][], maxWidth = Infinity) {
  let cx = x;
  let cy = y;
  ctx.font = TINY;
  for (const [color, text] of items) {
    const w = ctx.measureText(text).width + 22;
    if (cx + w > x + maxWidth && cx > x) {
      cx = x;
      cy += 14;
    }
    ctx.fillStyle = color;
    ctx.fillRect(cx, cy + 3, 10, 4);
    drawScreenText(ctx, text, cx + 14, cy, { color: INK.text, font: TINY });
    cx += w;
  }
  return cy + 14;
}
