'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { twinPrediction } from '@/lib/twin-primes/hardy-littlewood';
import { MERTENS_OVERSHOOT, UPPER_BOUND_HISTORY, mainTerm } from '@/lib/twin-primes/twin-sieve';
import { snapshotAt } from '@/lib/twin-primes/twin-scan';
import { INK, drawAxes, drawCurve, disc, label, makePlot, useCanvas } from '../shared/canvas';
import { useTwinScan } from '../shared/useTwinScan';

/**
 * What sieves can say about π₂(x): upper bounds of the right order, c times the prediction, with c
 * falling from 8 (Selberg) to 3.2996 (Lichtman, 2025); the naive sieve estimate at y = √x, which
 * overshoots by 4e^(−2γ) ≈ 1.26; and no lower bound at all. The true count is computed live.
 */

export function UpperBounds() {
  const [t, setT] = useState(7);
  const x = Math.round(10 ** t);
  const run = useTwinScan([1e7]);
  const [pick, setPick] = useState(UPPER_BOUND_HISTORY.length - 1);
  const chosen = UPPER_BOUND_HISTORY[pick];
  const scan = run.scan;
  const counted = useMemo(() => (scan && run.done ? snapshotAt(scan, scan.limit) : undefined), [scan, run.done, run.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = counted?.x ?? x;
  const pred = twinPrediction(at);
  const naive = mainTerm(at, Math.sqrt(at));

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1912, 2030], [0, 9], { left: 40, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1920, 1950, 1980, 2010], [0, 1, 2, 4, 6, 8], { xLabel: 'year', fmtX: (v) => String(v), fmtY: (v) => `${v}×` });
      drawCurve(ctx, plot, [[1912, 1], [2030, 1]], INK.prediction, 2, [6, 4]);
      label(ctx, 'the prediction', plot.x(1914), plot.y(1) - 10, INK.prediction);
      drawCurve(ctx, plot, [[1912, MERTENS_OVERSHOOT], [2030, MERTENS_OVERSHOOT]], INK.muted, 1, [2, 4]);
      const rows = UPPER_BOUND_HISTORY.filter((r) => r.factor !== null);
      const steps: [number, number][] = [];
      rows.forEach((r, i) => {
        if (i > 0) steps.push([r.year, rows[i - 1].factor!]);
        steps.push([r.year, r.factor!]);
      });
      steps.push([2030, rows[rows.length - 1].factor!]);
      drawCurve(ctx, plot, steps, INK.proved, 2);
      rows.forEach((r) => disc(ctx, plot.x(r.year), plot.y(r.factor!), r === chosen ? 6 : 3.5, r === chosen ? INK.proved : INK.provedSoft));
      label(ctx, 'Brun 1919: some constant', plot.x(1914), plot.y(8.6), INK.dim);
      label(ctx, 'lower bound from sieves alone: 0', plot.x(1950), plot.y(0.35), INK.claim);
    },
    [chosen]
  );

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        className="h-[280px] w-full sm:h-[320px]"
        role="img"
        aria-label="Proved asymptotic upper bounds for the twin count, as multiples of the prediction, by year"
      />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={counted ? grouped(counted.twins) : '…'} label={`π₂(${grouped(at)}), counted`} />
          <DemoStat value={grouped(Math.round(pred))} label="Hardy–Littlewood" tone="amber" />
          <DemoStat value={grouped(Math.round(naive))} label="sieve main term at y = √x" tone="cyan" />
          <DemoStat value={chosen.factor ? grouped(Math.round(chosen.factor * pred)) : '—'} label={`${chosen.who} (${chosen.year}) bound`} tone="teal" />
        </div>
        <Legend>
          <Key colour={INK.proved}>proved upper bound, as a multiple of the prediction</Key>
          <Key colour={INK.prediction} dashed>
            the prediction
          </Key>
          <Key colour={INK.muted} dashed>
            naive sieve estimate, 4e<sup>−2γ</sup> ≈ 1.26
          </Key>
        </Legend>
        <LabeledSlider
          label="bound"
          min={0}
          max={UPPER_BOUND_HISTORY.length - 1}
          step={1}
          value={pick}
          displayValue={`${chosen.who}, ${chosen.year}`}
          onValueChange={setPick}
        />
        <LabeledSlider label="count the twins up to x (log scale)" min={4} max={8} step={0.01} value={t} displayValue={grouped(x)} onValueChange={setT} />
        <ActionButton primary onClick={() => run.start([x])} disabled={run.running}>
          Count up to {grouped(x)}
        </ActionButton>
        <DemoCallout>
          {chosen.factor === null
            ? 'Brun’s sieve (dated 1919 in Lichtman’s table) shows that π₂(x) is at most some constant times x/(log x)², without saying which constant. That is already the right order of magnitude, and enough for his constant to be finite. '
            : `${chosen.who} (${chosen.year}): for large x, π₂(x) is at most ${Number(chosen.factor.toFixed(4))} times the predicted count. `}
          {counted
            ? `Up to ${grouped(counted.x)} there are ${grouped(counted.twins)} pairs, ${(counted.twins / pred).toFixed(3)} times the prediction. The plain sieve estimate N∏(1 − ρ(p)/p) with y = √x gives ${grouped(Math.round(naive))}, ${(naive / pred).toFixed(2)} times too many: sieving up to √x does not behave like independent events, and the overshoot tends to 4e^(−2γ) ≈ 1.26 (a consequence of Mertens’ theorem). Every proved bound sits above the line at 1, and sieves alone give no lower bound for twins at all: that is the parity problem.`
            : 'Counting the twins…'}
        </DemoCallout>
        <DemoNote>
          Bounds from Table 1 of J. D. Lichtman, “A modification of the linear sieve, and the count of twin primes”, Algebra &amp; Number Theory 19
          (2025), and its Theorem 1.2. They hold as x → ∞; years as in that table.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
