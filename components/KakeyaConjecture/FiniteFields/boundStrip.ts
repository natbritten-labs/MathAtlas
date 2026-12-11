'use client';

import { INK, disc, label } from '../shared/canvas';

export interface StripMark {
  value: number;
  colour: string;
  text: string;
  /** Draw as a filled bar from 0 instead of a tick. */
  bar?: boolean;
  dashed?: boolean;
}

/**
 * A number line from 0 to `max` with ticks for bounds and a bar for the current size. Labels
 * alternate above and below so that close values stay readable.
 */
export function drawBoundStrip(ctx: CanvasRenderingContext2D, width: number, height: number, max: number, marks: readonly StripMark[]) {
  const left = 14;
  const right = width - 14;
  const mid = height / 2;
  const x = (v: number) => left + (Math.max(0, Math.min(max, v)) / Math.max(1, max)) * (right - left);
  ctx.save();
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(left, mid);
  ctx.lineTo(right, mid);
  ctx.stroke();
  label(ctx, '0', left, mid + 40, INK.dim, 'left');
  label(ctx, String(max), right, mid + 40, INK.dim, 'right');
  const bars = marks.filter((m) => m.bar);
  for (const m of bars) {
    ctx.fillStyle = m.colour;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(left, mid - 5, x(m.value) - left, 10);
    ctx.globalAlpha = 1;
  }
  const ticks = marks.filter((m) => !m.bar).sort((a, b) => a.value - b.value);
  ticks.forEach((m, i) => {
    const px = x(m.value);
    ctx.strokeStyle = m.colour;
    ctx.lineWidth = 2;
    ctx.setLineDash(m.dashed ? [4, 3] : []);
    ctx.beginPath();
    ctx.moveTo(px, mid - 12);
    ctx.lineTo(px, mid + 12);
    ctx.stroke();
    ctx.setLineDash([]);
    disc(ctx, px, mid, 2.5, m.colour);
    const above = i % 2 === 0;
    const align: CanvasTextAlign = px < left + 50 ? 'left' : px > right - 50 ? 'right' : 'center';
    label(ctx, m.text, px, above ? mid - 22 : mid + 22, m.colour, align);
  });
  for (const m of bars) label(ctx, m.text, Math.min(right, Math.max(left, x(m.value))), mid - 40, m.colour, x(m.value) > right - 60 ? 'right' : 'center');
  ctx.restore();
}
