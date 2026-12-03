'use client';

import React from 'react';
import { ssaCases, ssaCount } from '@/lib/geometry/solve';
import { INK, disc, drawAxes, makePlot, useCanvas } from '../shared/canvas';
import { fmt } from '../Similarity/shared';

/**
 * How many triangles SSA allows as the side a opposite the angle grows from
 * zero: none, then one (just touching), then two, then one again from a = b
 * on. For an angle of 90° or more it is none, then one.
 */
export function SsaChart({ A, b, a, max }: { A: number; b: number; a: number; max: number }) {
  const { height, upper, acute } = ssaCases(A, b);
  const breaks = (acute ? [height, upper] : [upper]).filter((x) => x > 0 && x < max);

  const ref = useCanvas(
    (ctx, width, h) => {
      const plot = makePlot(width, h, [0, max], [-0.3, 2.4], { left: 40, right: 14, top: 10, bottom: 34 });
      const ticks: number[] = [];
      for (let x = 0; x <= max + 1e-9; x += max > 6 ? 2 : 1) ticks.push(x);
      drawAxes(ctx, plot, ticks, [0, 1, 2], { xLabel: 'side a (units)', fmtY: (v) => String(v) });
      // Each stretch between the boundaries has one count; each boundary its own.
      const edges = [0, ...breaks, max];
      ctx.save();
      ctx.strokeStyle = INK.result;
      ctx.lineWidth = 3;
      for (let i = 0; i + 1 < edges.length; i++) {
        const mid = (edges[i] + edges[i + 1]) / 2;
        const n = ssaCount(A, b, mid);
        ctx.beginPath();
        ctx.moveTo(plot.x(edges[i]), plot.y(n));
        ctx.lineTo(plot.x(edges[i + 1]), plot.y(n));
        ctx.stroke();
      }
      ctx.restore();
      for (let i = 0; i < breaks.length; i++) {
        const x = breaks[i];
        const before = ssaCount(A, b, (edges[i] + x) / 2);
        const after = ssaCount(A, b, (x + edges[i + 2]) / 2);
        const at = ssaCount(A, b, x);
        for (const n of [before, after]) {
          if (n === at) continue;
          ctx.save();
          ctx.strokeStyle = INK.result;
          ctx.fillStyle = INK.background;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(plot.x(x), plot.y(n), 4.5, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        disc(ctx, plot.x(x), plot.y(at), 4.5, INK.result);
      }
      // The reader's a.
      const n = ssaCount(A, b, a);
      ctx.save();
      ctx.strokeStyle = INK.handle;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(plot.x(a), plot.top);
      ctx.lineTo(plot.x(a), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      disc(ctx, plot.x(a), plot.y(n), 6, INK.handle);
    },
    [A, b, a, max],
  );

  return (
    <div className="space-y-1">
      <canvas
        ref={ref}
        className="h-[150px] w-full"
        aria-label={`The number of triangles as side a grows: ${acute ? `none below ${fmt(height)}, one at ${fmt(height)}, two up to ${fmt(upper)}, and one from ${fmt(upper)} on` : `none up to ${fmt(upper)} and one beyond it`}.`}
      />
      <p className="text-xs text-muted-foreground">
        Number of triangles (0, 1 or 2) as side a varies, with b and A fixed. {acute ? <>The jumps are at the height b sin A = {fmt(height)} and at b = {fmt(upper)}.</> : <>With A at 90° or more, a must be longer than b = {fmt(upper)}.</>}
      </p>
    </div>
  );
}
