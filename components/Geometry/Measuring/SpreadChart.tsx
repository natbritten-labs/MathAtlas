'use client';

import React from 'react';
import { INK, drawAxes, label, makePlot, useCanvas } from '../shared/canvas';
import { group } from './format';

/**
 * The spread of each station's distance from the start, one bar per
 * station along the chain, from the simulated surveys. The bar for the
 * station just reached is highlighted.
 */
export function SpreadChart({ sds, names, highlight }: { sds: number[] | null; names: string[]; highlight: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const n = names.length;
      const max = sds ? Math.max(1e-9, ...sds) : 1;
      const yMax = niceMax(max);
      const plot = makePlot(width, height, [-0.5, n - 0.5], [0, yMax], { left: 52, right: 12, top: 10, bottom: 36 });
      drawAxes(ctx, plot, [], [0, yMax / 2, yMax], { fmtY: (v) => group(v, yMax < 4 ? 1 : 0), xLabel: 'station along the chain' });
      for (let i = 0; i < n; i++) {
        const x = plot.x(i);
        label(ctx, names[i], x, plot.top + plot.height + 12, i === highlight ? INK.text : INK.dim, 'center');
        if (!sds) continue;
        const h = plot.y(0) - plot.y(sds[i]);
        const w = Math.min(34, (plot.width / n) * 0.6);
        ctx.fillStyle = i === highlight ? INK.area : i < highlight ? 'rgba(251, 191, 36, 0.55)' : 'rgba(148, 163, 184, 0.35)';
        ctx.fillRect(x - w / 2, plot.y(0) - h, w, h);
      }
      if (!sds) label(ctx, 'Simulating…', plot.left + plot.width / 2, plot.top + plot.height / 2, INK.dim, 'center');
    },
    [sds, names, highlight],
  );
  return (
    <div className="space-y-1">
      <canvas
        ref={ref}
        className="h-[150px] w-full"
        aria-label={sds ? `Spread of each station’s distance from station 1, in metres: ${sds.map((s, i) => `station ${names[i]} ${group(s)}`).join(', ')}.` : 'The spread of each station’s distance, being simulated.'}
      />
      <p className="text-xs text-muted-foreground">Spread (one standard deviation, metres) of each station’s distance from station 1, over the simulated surveys.</p>
    </div>
  );
}

function niceMax(x: number): number {
  const p = 10 ** Math.floor(Math.log10(x));
  return ([1, 2, 5, 10].map((k) => k * p).find((s) => s >= x) ?? 10 * p);
}
