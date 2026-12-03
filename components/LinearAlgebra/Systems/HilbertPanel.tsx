'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { formatSig, hilbertRun } from '@/lib/linear-algebra/systems';
import { MatrixView } from '../shared/MatrixView';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Part B of "When rounding bites": the Hilbert matrix Hᵢⱼ = 1/(i + j − 1). For each n from 2 to 12,
 * Hx = b is solved in double precision with partial pivoting, with b chosen so the true x is all
 * ones. The plot shows, on a log scale, the error growing with n alongside the condition number
 * κ(H) and κ times the rounding unit, which is roughly the error any stable method must expect.
 */

const N_MIN = 2;
const N_MAX = 12;
/** The rounding unit of double precision, 2⁻⁵³. */
const UNIT = 2 ** -53;
const SUP: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const pow10 = (e: number) => (e === 0 ? '1' : `10${String(e).replace(/[-0-9]/g, (c) => SUP[c])}`);

const COND = INK.accent;
const ERR = INK.error;
const BOUND = 'rgba(203, 213, 225, 0.7)';

export function HilbertPanel() {
  const [n, setN] = useState(8);
  // Eleven small solves and eigenvalue computations: a few milliseconds, done once.
  const runs = useMemo(() => Array.from({ length: N_MAX - N_MIN + 1 }, (_, k) => hilbertRun(N_MIN + k)), []);
  const run = runs[n - N_MIN];
  const digitsLost = Math.max(0, Math.log10(run.condition));
  const digitsRight = run.error > 0 ? Math.max(0, Math.min(16, -Math.log10(run.error))) : 16;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [N_MIN - 0.3, N_MAX + 0.3], [-17, 18], { left: 48, right: 14, top: 14, bottom: 34 });
      drawAxes(
        ctx,
        plot,
        Array.from({ length: N_MAX - N_MIN + 1 }, (_, k) => N_MIN + k),
        [-16, -12, -8, -4, 0, 4, 8, 12, 16],
        { xLabel: 'n (size of H)', fmtY: pow10 },
      );
      const lg = (v: number) => Math.log10(Math.max(v, 1e-17));
      ctx.save();
      ctx.strokeStyle = 'rgba(129, 140, 248, 0.45)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(plot.x(n), plot.top);
      ctx.lineTo(plot.x(n), plot.top + plot.height);
      ctx.stroke();
      ctx.restore();
      drawCurve(ctx, plot, runs.map((r) => [r.n, lg(r.condition * UNIT)]), BOUND, 1.5, [6, 4]);
      drawCurve(ctx, plot, runs.map((r) => [r.n, lg(r.condition)]), COND, 2.5);
      drawCurve(ctx, plot, runs.map((r) => [r.n, lg(r.error)]), ERR, 2.5);
      for (const r of runs) {
        const sel = r.n === n;
        disc(ctx, plot.x(r.n), plot.y(lg(r.condition)), sel ? 5 : 3, COND);
        disc(ctx, plot.x(r.n), plot.y(lg(r.error)), sel ? 5 : 3, ERR);
      }
      label(ctx, 'κ(H)', plot.x(N_MAX) - 4, plot.y(lg(runs[runs.length - 1].condition)) - 10, COND, 'right');
      label(ctx, 'error', plot.x(N_MAX) - 4, plot.y(lg(runs[runs.length - 1].error)) + 14, ERR, 'right');
      label(ctx, 'κ × rounding unit', plot.x(N_MIN) + 4, plot.y(lg(runs[0].condition * UNIT)) + 16, BOUND, 'left');
    },
    [runs, n],
  );

  const fracs = useMemo(() => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i + j === 0 ? '1' : `1/${i + j + 1}`))), [n]);

  return (
    <>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <canvas
          ref={ref}
          role="img"
          aria-label="Log-scale plot against n of the Hilbert matrix's condition number, the error in solving Hx = b, and the condition number times the rounding unit"
          className="h-[300px] w-full rounded-md"
        />
        <Legend>
          <Key colour={COND}>condition number κ(H)</Key>
          <Key colour={ERR}>error: largest |xᵢ − 1|</Key>
          <Key colour={BOUND} dashed>
            κ × 2⁻⁵³, the error to expect
          </Key>
        </Legend>
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <MatrixView entries={fracs} size="sm" label={`H (${n} × ${n}) =`} />
          <MatrixView
            entries={(run.x ?? []).map((v) => [formatSig(v, 10)])}
            columnColours={[INK.error]}
            size="sm"
            label="computed x ="
            ariaLabel={`The computed solution, which should be all ones: ${(run.x ?? []).map((v) => formatSig(v, 8)).join(', ')}`}
          />
        </div>
      </div>

      <DemoControls>
        <LabeledSlider label="n, the size of the Hilbert matrix" value={n} min={N_MIN} max={N_MAX} step={1} displayValue={`${n} × ${n}`} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={formatSig(run.condition, 3)} label="condition number κ(H)" />
          <DemoStat value={formatSig(run.error, 2)} label="error, largest |xᵢ − 1|" alarming={run.error > 1e-6} />
          <DemoStat value={`about ${Math.round(digitsLost)}`} label="digits κ can cost (of 16)" />
          <DemoStat value={`about ${Math.round(digitsRight)}`} label="correct digits in x" alarming={digitsRight < 6} />
        </div>
        <DemoCallout tone={run.error > 1e-3 ? 'rose' : undefined}>
          {run.error > 1e-3
            ? `At n = ${n} the answer should be all ones, and the best stable method in double precision gets only about ${Math.round(digitsRight)} digit${Math.round(digitsRight) === 1 ? '' : 's'} right. The algorithm is not at fault: pivoting was used. H is so close to singular that rounding its own entries already changes the answer this much.`
            : `With κ(H) ≈ ${formatSig(run.condition, 2)}, the answer loses about ${Math.round(digitsLost)} of double precision’s 16 digits, and the error tracks κ times the rounding unit. Increase n and watch both climb by about a factor of 30 per step.`}
        </DemoCallout>
        <DemoNote>
          b is computed as H times (1, 1, …, 1) in double precision, then Hx = b is solved by elimination with partial pivoting. κ(H) is the 2-norm condition
          number, the ratio of H’s largest and smallest stretch factors, computed from H’s exact (integer) inverse so that it stays accurate even at n = 12.
        </DemoNote>
      </DemoControls>
    </>
  );
}
