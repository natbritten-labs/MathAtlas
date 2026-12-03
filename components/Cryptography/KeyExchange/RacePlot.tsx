'use client';

import React from 'react';
import { bsgsCost, log2Big } from '@/lib/crypto/discrete-log';
import { INK, arrow, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * Operations against group size on log–log axes (both in powers of two): the lines n (brute force)
 * and √n (baby-step giant-step), the runs measured so far, and an arrow to where a group of order
 * 2²⁰⁴⁸ would be, off the chart.
 */

export interface RaceResult {
  bits: number;
  /** log₂ of the group order n. */
  log2n: number;
  bsgsOps: number;
  /** Tries brute force needed, or null when it stopped without finding x. */
  bruteTries: number | null;
}

const X_MAX = 64;
/** log₂ of the BSGS cost for a group of order 2²⁰⁴⁸, computed rather than typed in. */
const BIG_LOG2 = log2Big(bsgsCost(BigInt(1) << BigInt(2048)));

export function RacePlot({ history, current }: { history: RaceResult[]; current: RaceResult | null }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, X_MAX], [0, X_MAX], { left: 44, right: 14, top: 16, bottom: 40 });
      drawAxes(ctx, plot, [0, 16, 32, 48, 64], [0, 16, 32, 48, 64], {
        xLabel: 'group size n',
        yLabel: 'operations',
        fmtX: (v) => `2^${v}`,
        fmtY: (v) => `2^${v}`,
      });
      drawCurve(
        ctx,
        plot,
        [
          [0, 0],
          [X_MAX, X_MAX],
        ],
        INK.measured,
        1.5,
        [5, 4],
      );
      drawCurve(
        ctx,
        plot,
        [
          [0, 0],
          [X_MAX, X_MAX / 2],
        ],
        INK.attack,
        1.5,
        [5, 4],
      );
      label(ctx, 'n', plot.x(50), plot.y(54), INK.measured, 'right');
      label(ctx, '√n', plot.x(56), plot.y(24), INK.attack, 'left');
      const dot = (x: number, y: number, colour: string, hollow = false) => {
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.fillStyle = colour;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(plot.x(x), plot.y(y), 4.5, 0, 2 * Math.PI);
        if (hollow) ctx.stroke();
        else ctx.fill();
        ctx.restore();
      };
      for (const r of history) {
        if (r.bsgsOps > 0) dot(r.log2n, Math.log2(r.bsgsOps), INK.attack);
        if (r.bruteTries !== null && r.bruteTries > 0) dot(r.log2n, Math.log2(r.bruteTries), INK.measured);
      }
      if (current && current.bsgsOps > 0) dot(current.log2n, Math.log2(current.bsgsOps), INK.attack, true);
      // Off the chart: a group of order 2²⁰⁴⁸.
      const y = plot.y(X_MAX * 0.9);
      arrow(ctx, plot.x(X_MAX * 0.42), y, plot.x(X_MAX) - plot.x(X_MAX * 0.42) - 4, 0, INK.dim, 1.2);
      label(ctx, '2048-bit group →', plot.x(X_MAX * 0.42), y - 12, INK.dim, 'left', '10px ui-sans-serif, system-ui, sans-serif');
      label(ctx, `√n ≈ 2^${Math.round(BIG_LOG2)} steps`, plot.x(X_MAX * 0.42), y + 12, INK.dim, 'left', '10px ui-sans-serif, system-ui, sans-serif');
    },
    [history, current],
  );
  return (
    <canvas
      ref={ref}
      className="h-[280px] w-full bg-background md:h-[340px]"
      role="img"
      aria-label="Operations against group size on logarithmic axes. Brute force follows the line n, baby-step giant-step the line square root of n. A group of 2048 bits is far off the chart to the right, needing about 2 to the 1024 steps."
    />
  );
}
