'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { grouped } from '@/lib/abc/bigint';
import { BRUN_ESTIMATES, BRUN_REFERENCE, extrapolatedBrun } from '@/lib/twin-primes/brun';
import { logCheckpoints } from '@/lib/twin-primes/twin-scan';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { useTwinScan } from '../shared/useTwinScan';

/** A small positive number as a plain decimal with two significant figures, never in e-notation. */
const plain = (v: number) => (v > 0 ? v.toFixed(Math.min(20, Math.max(1, 1 - Math.floor(Math.log10(v))))) : '0');

/**
 * B(x), the sum of 1/p + 1/(p + 2) over twin pairs up to x, summed live to 10^8, and the
 * extrapolation B(x) + 4C₂/log x. The published estimates sit at the right.
 */

const T_MIN = 3;
const T_MAX = 8;
const X_AXIS_MAX = 16;

export function BrunPartialSums() {
  const [t, setT] = useState(7);
  const N = Math.round(10 ** t);
  const run = useTwinScan(logCheckpoints(1e7, 16));
  const scan = run.scan;
  const snaps = useMemo(() => (scan ? scan.snapshots.slice() : []), [scan, run.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const last = snaps[snaps.length - 1];
  const extra = last ? extrapolatedBrun(last.brun, last.x) : null;
  const [showExtra, setShowExtra] = useState(true);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, X_AXIS_MAX], [0.8, 2.1], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, width < 500 ? [2, 6, 10, 14] : [2, 4, 6, 8, 10, 12, 14, 16], [1, 1.2, 1.4, 1.6, 1.8, 1.9, 2], { xLabel: 'x', fmtX: (v) => `10^${v}`, fmtY: (v) => v.toFixed(1) });
      drawCurve(ctx, plot, [[1, BRUN_REFERENCE], [X_AXIS_MAX, BRUN_REFERENCE]], INK.data, 1.2, [3, 4]);
      label(ctx, 'B₂ ≈ 1.902160583', plot.x(1.2), plot.y(BRUN_REFERENCE) + 12, INK.data);
      if (snaps.length) {
        drawCurve(ctx, plot, snaps.map((s) => [Math.log10(s.x), s.brun]), INK.twin, 2.5);
        if (showExtra)
          drawCurve(
            ctx,
            plot,
            snaps.filter((s) => s.x >= 100).map((s) => [Math.log10(s.x), extrapolatedBrun(s.brun, s.x)]),
            INK.prediction,
            2,
            [6, 4]
          );
      }
      const partial16 = Number(BRUN_ESTIMATES[2].partial);
      disc(ctx, plot.x(16), plot.y(partial16), 5, INK.data);
      label(ctx, 'B(10¹⁶)', plot.x(16) - 6, plot.y(partial16) + 14, INK.data, 'right');
    },
    [snaps, showExtra]
  );

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[300px] w-full sm:h-[340px]" role="img" aria-label="Partial sums of Brun's constant and their extrapolation" />
      <DemoControls>
        <ClientOnly minHeight={60}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <DemoStat value={last ? grouped(last.x) : '—'} label="summed up to x" />
            <DemoStat value={last ? grouped(last.twins) : '—'} label="twin pairs used" />
            <DemoStat value={last ? last.brun.toFixed(10) : '—'} label="B(x), the partial sum" />
            <DemoStat value={extra !== null ? extra.toFixed(6) : '—'} label="B(x) + 4C₂/log x" tone="amber" />
          </div>
        </ClientOnly>
        <Legend>
          <Key colour={INK.twin}>B(x), summed live</Key>
          <Key colour={INK.prediction} dashed>
            B(x) + 4C₂/log x
          </Key>
          <Key colour={INK.data}>Sebah and Demichel, 2002</Key>
        </Legend>
        <LabeledSlider label="sum the twin pairs up to N (log scale)" min={T_MIN} max={T_MAX} step={0.01} value={t} displayValue={grouped(N)} onValueChange={setT} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => run.start(logCheckpoints(N, 16))} disabled={run.running}>
            Sum up to {grouped(N)}
          </ActionButton>
          <ActionButton onClick={() => setShowExtra((v) => !v)}>{showExtra ? 'Hide' : 'Show'} the extrapolation</ActionButton>
          <div className="h-2 min-w-[120px] flex-1 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${run.progress * 100}%` }} />
          </div>
        </div>
        <ClientOnly minHeight={40}>
          <DemoCallout>
            {!run.done || !last
              ? `Summing… ${last ? `B(${grouped(last.x)}) = ${last.brun.toFixed(8)}` : ''}`
              : `B(${grouped(last.x)}) = ${last.brun.toFixed(10)} from ${grouped(last.twins)} pairs, still ${(BRUN_REFERENCE - last.brun).toFixed(3)} short of B₂. Even the sum to 10¹⁶, the orange dot, is 0.072 short: the tail after x is about 4C₂/log x, which shrinks like 1/log x. Adding it gives ${extra!.toFixed(6)}, within ${plain(Math.abs(extra! - BRUN_REFERENCE))} of the 2002 estimate.`}
          </DemoCallout>
        </ClientOnly>
        <DemoNote>
          The partial sum is exact apart from rounding (Kahan summation keeps 15 digits). The extrapolation assumes the Hardy–Littlewood density for
          the pairs beyond x, so the estimate of B₂ is a heuristic, not a theorem.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
