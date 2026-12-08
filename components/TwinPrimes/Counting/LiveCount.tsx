'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { TWIN_PRIME_CONSTANT, twinPrediction, twinPredictionSimple } from '@/lib/twin-primes/hardy-littlewood';
import { logCheckpoints } from '@/lib/twin-primes/twin-scan';
import { TWIN_COUNTS } from '@/lib/twin-primes/twin-counts';
import { INK, drawAxes, drawCurve, disc, label, makePlot, useCanvas } from '../shared/canvas';
import { useTwinScan } from '../shared/useTwinScan';

/**
 * Count π₂(x) live up to N and plot it against the Hardy–Littlewood prediction. In the scaled view
 * the count is divided by x/(log x)², so the prediction 2C₂ x/(log x)² becomes a flat line at
 * 2C₂ ≈ 1.32 and the integral 2C₂ Li₂(x) a curve that bends down to meet it.
 */

type View = 'scaled' | 'count';
const T_MIN = 4;
const T_MAX = 8;

export function LiveCount() {
  const [t, setT] = useState(7);
  const N = Math.round(10 ** t);
  const [view, setView] = useState<View>('scaled');
  const run = useTwinScan(logCheckpoints(1e7, 16));
  const scan = run.scan;
  const snaps = useMemo(() => (scan ? scan.snapshots.slice() : []), [scan, run.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const top = scan ? scan.limit : 1e7;
  const last = snaps[snaps.length - 1];

  const ref = useCanvas(
    (ctx, width, height) => {
      const xMax = Math.log10(Math.max(1e4, top));
      const scale = (x: number) => (view === 'scaled' ? Math.log(x) ** 2 / x : 1);
      const yOf = (x: number, v: number) => (view === 'scaled' ? v * scale(x) : Math.log10(Math.max(1, v)));
      const yRange: [number, number] = view === 'scaled' ? [0.8, 2.2] : [0, Math.log10(twinPrediction(10 ** xMax)) + 0.3];
      const plot = makePlot(width, height, [1, xMax], yRange, { left: 52, right: 14, top: 14, bottom: 38 });
      const xt: number[] = [];
      for (let k = 1; k <= xMax; k++) xt.push(k);
      const yt = view === 'scaled' ? [1, 1.32, 1.6, 2] : Array.from({ length: Math.floor(yRange[1]) + 1 }, (_, k) => k);
      drawAxes(ctx, plot, xt, yt, {
        xLabel: 'x',
        fmtX: (v) => `10^${v}`,
        fmtY: (v) => (view === 'scaled' ? v.toFixed(2) : v === 0 ? '1' : `10^${v}`),
      });
      const curve: [number, number][] = [];
      const simple: [number, number][] = [];
      for (let u = 1; u <= xMax + 1e-9; u += 0.02) {
        const x = 10 ** u;
        curve.push([u, yOf(x, twinPrediction(x))]);
        simple.push([u, yOf(x, twinPredictionSimple(x))]);
      }
      drawCurve(ctx, plot, simple, INK.muted, 1.5, [2, 4]);
      drawCurve(ctx, plot, curve, INK.prediction, 2, [6, 4]);
      if (snaps.length) {
        drawCurve(
          ctx,
          plot,
          snaps.map((s) => [Math.log10(s.x), yOf(s.x, s.twins)]),
          INK.twin,
          2.5
        );
      }
      for (const row of TWIN_COUNTS) {
        if (row.exponent > xMax) continue;
        const x = 10 ** row.exponent;
        disc(ctx, plot.x(row.exponent), plot.y(yOf(x, row.count)), 3.5, INK.data);
      }
      if (view === 'scaled') label(ctx, '2C₂ x/(log x)²', plot.x(xMax) - 4, plot.y(2 * TWIN_PRIME_CONSTANT) - 9, INK.dim, 'right');
    },
    [snaps, view, top]
  );

  const pred = last ? twinPrediction(last.x) : 0;

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[320px] w-full sm:h-[380px]" role="img" aria-label="Twin prime count against the Hardy–Littlewood prediction" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={last ? grouped(last.x) : '—'} label="counted up to x" />
          <DemoStat value={last ? grouped(last.twins) : '—'} label="π₂(x), twin pairs" />
          <DemoStat value={last ? grouped(Math.round(pred)) : '—'} label="2C₂ Li₂(x), predicted" tone="amber" />
          <DemoStat value={last && pred ? (last.twins / pred).toFixed(4) : '—'} label="count ÷ prediction" />
        </div>
        <Legend>
          <Key colour={INK.twin}>π₂(x), counted live</Key>
          <Key colour={INK.prediction} dashed>
            2C₂ ∫ dt/(log t)²
          </Key>
          <Key colour={INK.muted} dashed>
            2C₂ x/(log x)²
          </Key>
          <Key colour={INK.data}>published counts</Key>
        </Legend>
        <OptionGroup
          aria-label="View"
          options={[
            { value: 'scaled', label: 'scaled by x/(log x)²' },
            { value: 'count', label: 'raw count, log scale' },
          ]}
          value={view}
          onValueChange={setView}
        />
        <LabeledSlider label="count up to N (log scale)" min={T_MIN} max={T_MAX} step={0.01} value={t} displayValue={grouped(N)} onValueChange={setT} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => run.start(logCheckpoints(N, 16))} disabled={run.running}>
            Count up to {grouped(N)}
          </ActionButton>
          {run.running && <ActionButton onClick={run.stop}>Stop</ActionButton>}
          <div className="h-2 min-w-[120px] flex-1 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${run.progress * 100}%` }} />
          </div>
        </div>
        <DemoCallout>
          {!run.done || !last
            ? `Counting… ${last ? `${grouped(last.twins)} twin pairs up to ${grouped(last.x)}` : 'starting'}.`
            : `${grouped(last.twins)} twin pairs up to ${grouped(last.x)}, against ${grouped(Math.round(pred))} predicted: off by ${(Math.abs(last.twins / pred - 1) * 100).toFixed(2)}%. ${
                view === 'scaled'
                  ? 'Scaled this way, the purple count tracks the amber curve, not the grey line at 2C₂: the integral counts the twins near each t with the density 1/(log t)² that belongs there, while x/(log x)² uses the density at the top end for the whole range and undercounts.'
                  : 'On a log scale the count and the prediction are indistinguishable; switch to the scaled view to see the difference.'
              }`}
        </DemoCallout>
        <DemoNote>
          The count is exact: a segmented sieve runs a few milliseconds per frame, and the orange dots are the published counts π₂(10ⁿ), which it matches at every power of ten it reaches.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
