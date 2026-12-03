'use client';

import React from 'react';
import { cofactorMultiplications, eliminationOperations, factorial, formatCount } from '@/lib/linear-algebra/determinants';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Operation counts for n = 2 … 20 on a logarithmic scale: the n! products of the Leibniz formula
 * (and the slightly larger number of multiplications in cofactor expansion) against elimination's
 * (n − 1)n(4n + 1)/6 + (n − 1) operations, about 2n³/3. The chosen n is marked.
 */

const N_MAX = 20;
const NS = Array.from({ length: N_MAX - 1 }, (_, i) => i + 2);
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const power = (e: number) => (e === 0 ? '1' : `10${String(e).replace(/\d/g, (d) => SUP[Number(d)])}`);
const FACTORIAL_COLOUR = INK.error;
const COFACTOR_COLOUR = INK.leftNull;
const ELIMINATION_COLOUR = INK.projection;

export function CountChart({ n }: { n: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [2, N_MAX], [0, 19], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [2, 5, 8, 11, 14, 17, 20], [0, 3, 6, 9, 12, 15, 18], { xLabel: 'n (matrix size)', fmtY: power });
      const series = (f: (k: number) => number): [number, number][] => NS.map((k) => [k, Math.log10(Math.max(1, f(k)))]);
      drawCurve(ctx, plot, series(cofactorMultiplications), COFACTOR_COLOUR, 1.5, [5, 4]);
      drawCurve(ctx, plot, series(factorial), FACTORIAL_COLOUR, 2.5);
      drawCurve(ctx, plot, series(eliminationOperations), ELIMINATION_COLOUR, 2.5);

      // The chosen n, and the n = 20 figures at the right-hand end.
      const x = plot.x(n);
      ctx.save();
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.6)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x, plot.top);
      ctx.lineTo(x, plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      const yF = plot.y(Math.log10(factorial(n)));
      const yE = plot.y(Math.log10(Math.max(1, eliminationOperations(n))));
      disc(ctx, x, yF, 4.5, FACTORIAL_COLOUR);
      disc(ctx, x, yE, 4.5, ELIMINATION_COLOUR);
      const right = n > 12;
      // The higher point's label goes above it and the lower one's below, so they never collide.
      const fAbove = yF <= yE;
      label(ctx, `${n}! = ${formatCount(factorial(n))}`, x + (right ? -8 : 8), yF + (fAbove ? -10 : 12), FACTORIAL_COLOUR, right ? 'right' : 'left');
      label(ctx, `${formatCount(eliminationOperations(n))} ops`, x + (right ? -8 : 8), yE + (fAbove ? 12 : -10), ELIMINATION_COLOUR, right ? 'right' : 'left');
      if (n < 17) {
        const x20 = plot.x(N_MAX);
        label(ctx, formatCount(factorial(N_MAX)), x20 - 4, plot.y(Math.log10(factorial(N_MAX))) + 12, FACTORIAL_COLOUR, 'right');
        label(ctx, formatCount(eliminationOperations(N_MAX)), x20 - 4, plot.y(Math.log10(eliminationOperations(N_MAX))) - 12, ELIMINATION_COLOUR, 'right');
      }
    },
    [n],
  );

  return (
    <div className="space-y-2">
      <canvas
        ref={ref}
        className="h-[260px] w-full rounded-lg"
        aria-label={`Operation counts on a logarithmic scale for n from 2 to 20. For n = ${n}: ${formatCount(factorial(n))} Leibniz terms against ${formatCount(eliminationOperations(n))} operations for elimination.`}
      />
      <Legend>
        <Key colour={FACTORIAL_COLOUR}>n! products (Leibniz)</Key>
        <Key colour={COFACTOR_COLOUR} dashed>
          multiplications in cofactor expansion
        </Key>
        <Key colour={ELIMINATION_COLOUR}>elimination, about 2n³/3 operations</Key>
      </Legend>
    </div>
  );
}
