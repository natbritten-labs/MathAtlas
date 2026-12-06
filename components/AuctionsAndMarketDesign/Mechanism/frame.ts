'use client';

import { drawScreenText } from '@/components/Calculus/shared/plot';
import { TINY, panel, yTicks, type Box } from '@/components/EmergentEconomies/shared/sim';
import { INK } from '../shared/ink';

/**
 * A titled panel with x and y ticks and world→screen maps, for the
 * mechanism-design charts.
 */
export function chartFrame(
  ctx: CanvasRenderingContext2D,
  box: Box,
  title: string,
  x: { lo: number; hi: number; ticks: number[]; fmt: (v: number) => string; label?: string },
  y: { lo: number; hi: number; ticks: number[]; fmt: (v: number) => string }
) {
  const b = panel(ctx, box, title, { padLeft: 40, padBottom: x.label ? 32 : 20 });
  yTicks(ctx, b, y.ticks, y.lo, y.hi, y.fmt);
  const sx = (v: number) => b.x + ((v - x.lo) / (x.hi - x.lo)) * b.w;
  const sy = (v: number) => b.y + b.h - ((v - y.lo) / (y.hi - y.lo)) * b.h;
  for (const t of x.ticks) drawScreenText(ctx, x.fmt(t), sx(t), b.y + b.h + 4, { color: INK.muted, align: 'center', font: TINY });
  if (x.label) drawScreenText(ctx, x.label, b.x + b.w / 2, b.y + b.h + 17, { color: INK.muted, align: 'center', font: TINY });
  return { b, sx, sy };
}

/** A curve y = f(x) sampled across [lo, hi], clipped to the plot box. */
export function plotCurve(
  ctx: CanvasRenderingContext2D,
  f: { b: Box; sx: (v: number) => number; sy: (v: number) => number },
  fn: (x: number) => number,
  lo: number,
  hi: number,
  color: string,
  width = 2,
  dash: number[] = []
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(f.b.x, f.b.y - 1, f.b.w, f.b.h + 2);
  ctx.clip();
  ctx.beginPath();
  for (let i = 0; i <= 200; i++) {
    const xv = lo + ((hi - lo) * i) / 200;
    const px = f.sx(xv);
    const py = f.sy(fn(xv));
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.restore();
}
