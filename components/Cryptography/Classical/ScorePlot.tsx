'use client';

import React from 'react';
import type { Solver } from '@/lib/crypto/classical';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';

/**
 * The hill-climber's score per quadgram against swaps tried. Each climb rises in steps and flattens at a
 * peak; dashed verticals mark the restarts from a random key; the dashed horizontal line is what
 * ordinary English scores, and once the solver settles a dotted line shows what the true message scores.
 */

const minus = (s: string) => s.replace(/-/g, '−');

/** Round tick spacing for a range: 1, 2 or 5 times a power of ten. */
function niceStep(span: number, target: number): number {
  const raw = span / Math.max(1, target);
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}

function ticks(lo: number, hi: number, step: number): number[] {
  const out: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(Number(t.toPrecision(12)));
  return out;
}

export function ScorePlot({
  solver,
  version,
  englishAverage,
  trueScore,
}: {
  solver: Solver | null;
  version: number;
  englishAverage: number;
  trueScore: number | null;
}) {
  const ref = useCanvas(
    (ctx, w, h) => {
      if (!solver || solver.quadgrams === 0) {
        label(ctx, 'Nothing to score: the text needs at least four letters.', w / 2, h / 2, INK.dim, 'center');
        return;
      }
      const history = solver.history;
      const xMax = Math.max(1000, solver.trials * 1.05);
      let lo = englishAverage;
      let hi = englishAverage;
      for (const p of history) {
        lo = Math.min(lo, p.score);
        hi = Math.max(hi, p.score);
      }
      if (trueScore !== null) {
        lo = Math.min(lo, trueScore);
        hi = Math.max(hi, trueScore);
      }
      lo = Math.floor((lo - 0.1) * 2) / 2;
      hi = Math.ceil((hi + 0.15) * 2) / 2;
      const narrow = w < 460;
      const plot = makePlot(w, h, [0, xMax], [lo, hi], { left: 48, right: 12, top: 14, bottom: 38 });
      const xStep = niceStep(xMax, narrow ? 3 : 6);
      drawAxes(ctx, plot, ticks(0, xMax, xStep), ticks(lo, hi, hi - lo > 2.5 ? 1 : 0.5), {
        xLabel: 'swaps tried',
        yLabel: 'score per quadgram',
        fmtX: (v) => (v >= 1000 ? `${(v / 1000).toLocaleString('en-GB')}k` : String(v)),
        fmtY: (v) => minus(v.toFixed(1)),
      });
      // Restarts.
      ctx.save();
      ctx.strokeStyle = INK.muted;
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1;
      for (const t of solver.restartAt) {
        const x = plot.x(t);
        ctx.beginPath();
        ctx.moveTo(x, plot.top);
        ctx.lineTo(x, plot.top + plot.height);
        ctx.stroke();
      }
      ctx.restore();
      if (solver.restartAt.length > 0) {
        label(ctx, `${solver.restartAt.length} restart${solver.restartAt.length === 1 ? '' : 's'}`, plot.left + 6, plot.top + 10, INK.muted);
      }
      // Reference lines.
      drawCurve(ctx, plot, [[0, englishAverage], [xMax, englishAverage]], INK.plain, 1.5, [6, 4]);
      label(ctx, 'typical English', plot.left + plot.width - 4, plot.y(englishAverage) - 9, INK.plain, 'right');
      if (trueScore !== null) {
        drawCurve(ctx, plot, [[0, trueScore], [xMax, trueScore]], INK.measured, 1.2, [1, 3]);
        label(ctx, 'the true message', plot.left + plot.width - 4, plot.y(trueScore) + 10, INK.measured, 'right');
      }
      // The climbs: a step function, flat between kept swaps, broken at each restart.
      const pts: [number, number][] = [];
      const restarts = new Set(solver.restartAt);
      for (let i = 0; i < history.length; i++) {
        const p = history[i];
        if (i > 0) {
          const prev = history[i - 1];
          if (restarts.has(p.trial) && p.score < prev.score) {
            pts.push([p.trial, prev.score]);
            pts.push([NaN, NaN]);
          } else pts.push([p.trial, prev.score]);
        }
        pts.push([p.trial, p.score]);
      }
      pts.push([solver.trials, solver.score / solver.quadgrams]);
      drawCurve(ctx, plot, pts, INK.attack, 1.8);
      disc(ctx, plot.x(solver.trials), plot.y(solver.score / solver.quadgrams), 4, INK.attack);
    },
    [solver, version, englishAverage, trueScore],
  );

  return (
    <canvas
      ref={ref}
      className="h-[230px] w-full"
      aria-label="The solver’s score per quadgram against swaps tried, with restarts marked and the score of typical English as a dashed line."
    />
  );
}
