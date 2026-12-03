'use client';

import React from 'react';
import type { Plot } from '@/components/Complexity/shared/canvas';

/** A numbered heading for one panel of a demo. */
export function PanelHeading({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <div className="border-t px-4 pb-2 pt-4 first:border-t-0">
      <h4 className="text-sm font-semibold text-foreground">
        <span className="mr-2 font-mono text-xs text-muted-foreground">{step}</span>
        {title}
      </h4>
      <p className="mt-1 text-xs text-muted-foreground">{children}</p>
    </div>
  );
}

export const log10 = (v: number) => (v > 0 ? Math.log10(v) : NaN);

/** A tick label for a logarithmic axis whose plotted values are exponents of ten. */
export const powerOfTen = (v: number) => (v === 0 ? '1' : v === 1 ? '10' : `10^${v}`.replace('-', '−'));

/** Integers from lo to hi in steps of `step`. */
export function integerTicks(lo: number, hi: number, step = 1): number[] {
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(v);
  return out;
}

/** Fill the region under a curve (in plot coordinates) down to the bottom of the plot. */
export function fillUnder(ctx: CanvasRenderingContext2D, plot: Plot, pts: [number, number][], colour: string) {
  if (pts.length < 2) return;
  const bottom = plot.top + plot.height;
  ctx.save();
  ctx.beginPath();
  ctx.rect(plot.left, plot.top, plot.width, plot.height);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(plot.x(pts[0][0]), bottom);
  for (const [x, y] of pts) ctx.lineTo(plot.x(x), plot.y(y));
  ctx.lineTo(plot.x(pts[pts.length - 1][0]), bottom);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

export const UV_SOFT = 'rgba(232, 121, 249, 0.22)';
