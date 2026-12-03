'use client';

import React from 'react';
import { CONDITION_CEILING, MAX_DEGREE, type Conditioning, type PolyFit } from '@/lib/linear-algebra/fitting';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * The two small charts under "How flexible?": training and test error against degree, and the
 * condition numbers of A and AᵀA against degree for raw and for scaled years, both on log scales.
 */

const DEGREES = Array.from({ length: MAX_DEGREE + 1 }, (_, d) => d);
const POW = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
const powerLabel = (e: number) => (e === 0 ? '1' : e === 1 ? '10' : `10${e < 0 ? '⁻' : ''}${String(Math.abs(e)).replace(/\d/g, (d) => POW[Number(d)])}`);

const RAW_COLOUR = SERIES[1];
const SCALED_COLOUR = SERIES[0];
const MARGIN = { left: 58, right: 12, top: 14, bottom: 36 };

/** Draw a marker for the selected degree. */
function degreeMarker(ctx: CanvasRenderingContext2D, plot: ReturnType<typeof makePlot>, degree: number) {
  ctx.save();
  ctx.fillStyle = 'rgba(129, 140, 248, 0.14)';
  const w = plot.width / (MAX_DEGREE + 1) / 1.5;
  ctx.fillRect(plot.x(degree) - w / 2, plot.top, w, plot.height);
  ctx.restore();
}

export function ErrorChart({ fits, degree }: { fits: (PolyFit | null)[]; degree: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const values = fits.flatMap((f) => (f ? [f.trainRmse, f.testRmse ?? NaN] : [])).filter((v) => Number.isFinite(v) && v > 0);
      const lo = Math.floor(Math.log10(Math.max(1e-3, Math.min(...values, 1))));
      const hi = Math.max(lo + 2, Math.ceil(Math.log10(Math.max(...values, 10))));
      const plot = makePlot(width, height, [-0.4, MAX_DEGREE + 0.4], [lo, hi], MARGIN);
      const step = hi - lo > 8 ? 2 : 1;
      const yTicks: number[] = [];
      for (let e = lo; e <= hi; e += step) yTicks.push(e);
      degreeMarker(ctx, plot, degree);
      drawAxes(ctx, plot, DEGREES.filter((d) => d % 2 === 0), yTicks, { fmtY: powerLabel, xLabel: 'degree', yLabel: 'RMS error, ppm' });
      const series = (pick: (f: PolyFit) => number | null): [number, number][] =>
        fits.map((f, d) => {
          const v = f ? pick(f) : null;
          return [d, v !== null && v > 0 ? Math.log10(v) : NaN];
        });
      const train = series((f) => f.trainRmse);
      const test = series((f) => f.testRmse);
      drawCurve(ctx, plot, train, INK.projection, 2);
      drawCurve(ctx, plot, test, INK.error, 2);
      for (const [d, v] of train) if (Number.isFinite(v)) disc(ctx, plot.x(d), plot.y(v), 3, INK.projection);
      for (const [d, v] of test) if (Number.isFinite(v)) disc(ctx, plot.x(d), plot.y(v), 3, INK.error);
      if (test.every(([, v]) => !Number.isFinite(v))) {
        label(ctx, 'no later years left to test on', plot.left + plot.width / 2, plot.top + 14, INK.dim, 'center');
      }
    },
    [fits, degree],
  );
  return (
    <div className="space-y-2">
      <canvas
        ref={ref}
        className="h-[230px] w-full"
        aria-label="Training error and test error of the polynomial fit against its degree, on a logarithmic scale."
      />
      <Legend>
        <Key colour={INK.projection}>error on the years fitted</Key>
        <Key colour={INK.error}>error on the later years</Key>
      </Legend>
    </div>
  );
}

export function ConditionChart({ table, degree }: { table: Conditioning[]; degree: number }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const top = Math.log10(CONDITION_CEILING);
      const plot = makePlot(width, height, [-0.4, MAX_DEGREE + 0.4], [0, top + 1.2], MARGIN);
      degreeMarker(ctx, plot, degree);
      drawAxes(ctx, plot, DEGREES.filter((d) => d % 2 === 0), [0, 4, 8, 12, 16], { fmtY: powerLabel, xLabel: 'degree', yLabel: 'condition number' });
      // The ceiling: beyond it the matrix is singular to working precision.
      drawCurve(ctx, plot, [[-0.4, top], [MAX_DEGREE + 0.4, top]], INK.dim, 1, [4, 4]);
      label(ctx, 'singular to working precision', plot.left + 6, plot.y(top) - 9, INK.dim, 'left');
      const curve = (pick: (r: Conditioning) => number, colour: string, dash: number[]) => {
        const pts: [number, number][] = table.map((r) => [r.degree, Math.min(top, Math.log10(Math.max(1, pick(r))))]);
        drawCurve(ctx, plot, pts, colour, 2, dash);
        table.forEach((r) => {
          const v = pick(r);
          const capped = !(v < CONDITION_CEILING);
          const x = plot.x(r.degree);
          const y = plot.y(Math.min(top, Math.log10(Math.max(1, v))));
          if (capped) {
            ctx.save();
            ctx.fillStyle = colour;
            ctx.beginPath();
            ctx.moveTo(x, y - 6);
            ctx.lineTo(x - 4, y + 1);
            ctx.lineTo(x + 4, y + 1);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          } else disc(ctx, x, y, 2.5, colour);
        });
      };
      curve((r) => r.rawNormal, RAW_COLOUR, []);
      curve((r) => r.rawA, RAW_COLOUR, [5, 4]);
      curve((r) => r.scaledNormal, SCALED_COLOUR, []);
      curve((r) => r.scaledA, SCALED_COLOUR, [5, 4]);
    },
    [table, degree],
  );
  return (
    <div className="space-y-2">
      <canvas
        ref={ref}
        className="h-[230px] w-full"
        aria-label="Condition numbers of A and of A transpose A against degree, for raw years and for scaled years, on a logarithmic scale."
      />
      <Legend>
        <Key colour={RAW_COLOUR}>raw years: AᵀA</Key>
        <Key colour={RAW_COLOUR} dashed>
          raw years: A
        </Key>
        <Key colour={SCALED_COLOUR}>scaled years: AᵀA</Key>
        <Key colour={SCALED_COLOUR} dashed>
          scaled years: A
        </Key>
      </Legend>
    </div>
  );
}
