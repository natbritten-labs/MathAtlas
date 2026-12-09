'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { simultaneousRecords } from '@/lib/diophantine/subspace';
import { INK, disc, drawAxes, drawCurve, label, makePlot, superscript, useCanvas } from '../shared/canvas';
import { SETS } from './sets';

/**
 * One denominator for several numbers. For every q up to Q, the worst of the distances ‖qαᵢ‖;
 * each new record is a dot, scaled by q^(1/n). Dirichlet guarantees infinitely many dots below 1;
 * Schmidt’s subspace theorem says that for algebraic numbers no exponent beyond 1/n does better
 * infinitely often.
 */

const LOG_Q_MAX = 5;

export function SimultaneousApproximation() {
  const [setId, setSetId] = useState(SETS[0].id);
  const [logQ, setLogQ] = useState(4);
  const set = SETS.find((s) => s.id === setId) ?? SETS[0];
  const alphas = useMemo(() => set.values(), [set]);
  const n = alphas.length;
  const Q = Math.round(10 ** logQ);
  // Trying every q up to 10⁵ takes a noticeable moment, so let the slider stay responsive.
  const deferredQ = useDeferredValue(Q);
  const records = useMemo(() => simultaneousRecords(alphas, deferredQ), [alphas, deferredQ]);
  const last = records[records.length - 1];
  const below = records.filter((r) => r.q > BigInt(1) && r.dirichletRatio < 1).length;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, LOG_Q_MAX], [0, 1.6], { left: 44, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5], [0, 0.5, 1, 1.5], {
        xLabel: 'q',
        fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
        fmtY: (v) => v.toFixed(1),
      });
      drawCurve(ctx, plot, [[0, 1], [LOG_Q_MAX, 1]], INK.bound, 1.5, [5, 4]);
      label(ctx, 'Dirichlet’s line', plot.left + 6, plot.y(1) - 10, INK.bound);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.fillRect(plot.x(logQ), plot.top, plot.left + plot.width - plot.x(logQ), plot.height);
      const pts = records.map((r) => [Math.log10(Number(r.q)), Math.min(1.58, r.dirichletRatio)] as [number, number]);
      drawCurve(ctx, plot, pts, INK.convergentSoft, 1.5);
      for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), 3.5, y < 1 ? INK.convergent : INK.muted);
    },
    [records, logQ]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,250px)]">
        <canvas ref={ref} className="h-[290px] w-full rounded" role="img" aria-label="Record simultaneous approximations scaled by Dirichlet's exponent" />
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={records.length} label="record denominators" tone="teal" />
            <DemoStat value={below} label="records below Dirichlet’s line" />
            <DemoStat value={last ? last.q.toLocaleString('en-US') : '—'} label="best q so far" />
            <DemoStat value={last ? Math.max(...last.dists).toExponential(2) : '—'} label="its worst distance" />
          </div>
          {last && (
            <div className="text-xs text-muted-foreground">
              {last.dists.map((d, i) => (
                <div key={i} className="font-mono">
                  ‖{last.q.toLocaleString('en-US')}·α{i + 1}‖ = {d.toExponential(3)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="numbers" value={setId} onValueChange={setSetId} options={SETS.map((s) => ({ value: s.id, label: s.label }))} />
        <LabeledSlider label="search every q up to Q" min={1} max={LOG_Q_MAX} step={0.05} value={logQ} displayValue={Q.toLocaleString('en-US')} onValueChange={setLogQ} />
        <Legend>
          <Key colour={INK.convergent}>record q below the line</Key>
          <Key colour={INK.muted}>record q above it</Key>
          <Key colour={INK.bound} dashed>
            Dirichlet’s guarantee
          </Key>
        </Legend>
        <DemoCallout tone={below > 0 ? 'teal' : undefined}>
          {Q < 30
            ? `With only ${Q} denominators there is little to see. Push Q up.`
            : `Every q up to ${deferredQ.toLocaleString('en-US')} was tried; ${records.length} set a new record and ${below} of them dip below the rose line, as Dirichlet promises for ever. For ${set.label} the dots stay roughly level instead of sinking towards 0: no exponent better than 1/${n} keeps working. That is what Schmidt’s subspace theorem proves for algebraic numbers. ${set.note}`}
        </DemoCallout>
        <DemoNote>
          ‖x‖ is the distance to the nearest whole number. Each ‖qαᵢ‖ is computed exactly from 80 digits. Dirichlet’s theorem (1842) gives infinitely many q
          with every ‖qαᵢ‖ &lt; q<sup>−1/n</sup>; Schmidt (1970 for this case, 1972 in general) showed that for algebraic αᵢ with 1, α₁, …, αₙ independent over
          the rationals, q<sup>1/n+ε</sup>·max‖qαᵢ‖ &lt; 1 has only finitely many solutions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
