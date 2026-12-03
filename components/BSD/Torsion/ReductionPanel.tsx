'use client';

import React from 'react';
import type { ReductionRow } from '@/lib/bsd/torsion-families';
import { INK, MONO, label, makePlot, drawAxes, useCanvas } from '../shared/canvas';

/**
 * The bound from reduction: a bar for #E(𝔽_p) at each odd prime of good reduction, cut into blocks
 * the size of the torsion order found by Nagell–Lutz (so the bar is a whole number of blocks exactly
 * when the order divides the count), and the running gcd of the counts as a stepped line.
 */
export function ReductionPanel({ rows, torsionOrder, shown }: { rows: ReductionRow[]; torsionOrder: number | null; shown: number }) {
  const visible = rows.slice(0, shown);
  const ref = useCanvas(
    (ctx, width, height) => {
      if (rows.length === 0) {
        label(ctx, 'no primes of good reduction in range', 12, height / 2, INK.dim);
        return;
      }
      const maxCount = Math.max(...rows.map((r) => r.count));
      const top = Math.max(4, Math.ceil((maxCount * 1.08) / 10) * 10);
      const plot = makePlot(width, height, [0, rows.length], [0, top], { left: 38, right: 10, top: 22, bottom: 30 });
      const yTicks: number[] = [];
      const step = top > 100 ? 25 : top > 50 ? 10 : 5;
      for (let v = 0; v <= top; v += step) yTicks.push(v);
      drawAxes(ctx, plot, [], yTicks);
      const bw = plot.width / rows.length;
      visible.forEach((r, i) => {
        const x0 = plot.left + i * bw + bw * 0.15;
        const w = bw * 0.7;
        const y0 = plot.y(0);
        const y1 = plot.y(r.count);
        ctx.fillStyle = INK.modpSoft;
        ctx.fillRect(x0, y1, w, y0 - y1);
        ctx.strokeStyle = INK.modp;
        ctx.lineWidth = 1;
        ctx.strokeRect(x0, y1, w, y0 - y1);
        // Blocks the size of the torsion order.
        if (torsionOrder && torsionOrder > 1) {
          ctx.save();
          ctx.strokeStyle = INK.torsion;
          ctx.lineWidth = 1;
          for (let m = torsionOrder; m <= r.count; m += torsionOrder) {
            const y = plot.y(m);
            ctx.beginPath();
            ctx.moveTo(x0, y);
            ctx.lineTo(x0 + w, y);
            ctx.stroke();
          }
          ctx.restore();
        }
        if (bw > 16 || i % 2 === 0) label(ctx, String(r.p), x0 + w / 2, height - 18, INK.dim, 'center', MONO);
      });
      // Running gcd, stepped.
      ctx.save();
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      visible.forEach((r, i) => {
        const xa = plot.left + i * bw;
        const y = plot.y(r.gcd);
        if (i === 0) ctx.moveTo(xa, y);
        else ctx.lineTo(xa, y);
        ctx.lineTo(xa + bw, y);
      });
      ctx.stroke();
      ctx.restore();
      if (visible.length > 0) {
        const g = visible[visible.length - 1].gcd;
        label(ctx, `gcd = ${g}`, plot.left + visible.length * bw - 4, plot.y(g) - 9, INK.accent, 'right');
      }
      label(ctx, 'p', plot.left + plot.width, height - 6, INK.dim, 'right');
      label(ctx, '#E(𝔽_p) at each good odd prime', plot.left + 4, 10, INK.dim);
    },
    [rows, torsionOrder, shown],
  );
  return (
    <div className="space-y-2">
      <canvas
        ref={ref}
        className="h-[220px] w-full rounded-lg"
        aria-label="Bars for the number of points modulo each good odd prime, cut into blocks the size of the torsion order, with the running greatest common divisor drawn as a stepped line."
      />
      <div className="relative overflow-x-auto rounded-lg border">
        <table className="w-full text-center font-mono text-xs tabular-nums">
          <tbody>
            <tr className="text-muted-foreground">
              <th className="px-2 py-1 text-left font-sans font-normal">p</th>
              {visible.map((r) => (
                <td key={r.p} className="px-1.5 py-1">
                  {r.p}
                </td>
              ))}
            </tr>
            <tr className="border-t border-border/50">
              <th className="whitespace-nowrap px-2 py-1 text-left font-sans font-normal text-muted-foreground">#E(𝔽<sub>p</sub>)</th>
              {visible.map((r) => (
                <td key={r.p} className="px-1.5 py-1" style={{ color: INK.modp }}>
                  {r.count}
                </td>
              ))}
            </tr>
            <tr className="border-t border-border/50">
              <th className="px-2 py-1 text-left font-sans font-normal text-muted-foreground">gcd</th>
              {visible.map((r) => (
                <td key={r.p} className="px-1.5 py-1" style={{ color: INK.accent }}>
                  {r.gcd}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
