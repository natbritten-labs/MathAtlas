'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { ClientOnly } from '@/components/Riemann/shared/ClientOnly';
import { grouped } from '@/lib/abc/bigint';
import { MEISSEL_MERTENS, createReciprocalScan, reciprocalProgress, runReciprocalScanFor, type ReciprocalPoint, type ReciprocalScan } from '@/lib/twin-primes/brun';
import { logCheckpoints } from '@/lib/twin-primes/twin-scan';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';

/** A small positive number as a plain decimal with two significant figures, never in e-notation. */
const plain = (v: number) => (v > 0 ? v.toFixed(Math.min(20, Math.max(1, 1 - Math.floor(Math.log10(v))))) : '0');
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const superscript = (n: number) => String(n).replace(/\d/g, (d) => SUPERSCRIPT[Number(d)]);

/**
 * Σ 1/p over all primes against Σ (1/p + 1/(p + 2)) over twin pairs, plotted against log log x.
 * The first grows like log log x forever (Euler, Mertens); the second levels off (Brun).
 */

export function DivergeConverge() {
  const [t, setT] = useState(8);
  const N = Math.round(10 ** t);
  const scanRef = useRef<ReciprocalScan | null>(null);
  const [points, setPoints] = useState<ReciprocalPoint[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  const start = (limit: number = N) => {
    scanRef.current = createReciprocalScan(logCheckpoints(limit, 12));
    setPoints([]);
    setProgress(0);
    setRunning(true);
  };

  // Sum to a million straight away, so the chart is never empty.
  useEffect(() => {
    start(1_000_000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useChunkedLoop(
    (budget) => {
      const s = scanRef.current;
      if (!s) return false;
      const more = runReciprocalScanFor(s, budget);
      setPoints(s.points.slice());
      setProgress(reciprocalProgress(s));
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const last = points[points.length - 1];

  const ref = useCanvas(
    (ctx, width, height) => {
      const llMax = Math.log(Math.log(10 ** 19));
      const plot = makePlot(width, height, [Math.log(Math.log(10)), llMax], [0, 4.2], { left: 40, right: 14, top: 14, bottom: 38 });
      const xs = [2, 4, 8, 16].map((k) => Math.log(Math.log(10 ** k)));
      drawAxes(ctx, plot, xs, [0, 1, 2, 3, 4], {
        xLabel: 'x, on a log log scale',
        fmtX: (v) => `10^${Math.round(Math.exp(v) / Math.LN10)}`,
        fmtY: (v) => String(v),
      });
      const mertens: [number, number][] = [];
      for (let u = plot.xInv(plot.left); u <= llMax; u += 0.02) mertens.push([u, u + MEISSEL_MERTENS]);
      drawCurve(ctx, plot, mertens, INK.prediction, 1.5, [6, 4]);
      drawCurve(ctx, plot, [[0, 1.902160583], [llMax, 1.902160583]], INK.data, 1.2, [3, 4]);
      if (points.length) {
        drawCurve(ctx, plot, points.map((p) => [Math.log(Math.log(p.x)), p.primeSum]), INK.prime, 2.5);
        drawCurve(ctx, plot, points.map((p) => [Math.log(Math.log(p.x)), p.twinSum]), INK.twin, 2.5);
      }
      label(ctx, 'log log x + 0.2615', plot.x(llMax) - 4, plot.y(llMax + MEISSEL_MERTENS) + 14, INK.prediction, 'right');
      label(ctx, 'B₂', plot.x(llMax) - 4, plot.y(1.902160583) - 10, INK.data, 'right');
    },
    [points]
  );

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[300px] w-full sm:h-[340px]" role="img" aria-label="Sum of prime reciprocals against the sum of twin prime reciprocals" />
      <DemoControls>
        <ClientOnly minHeight={60}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <DemoStat value={last ? grouped(last.x) : '—'} label="summed up to x" />
            <DemoStat value={last ? last.primeSum.toFixed(6) : '—'} label="Σ 1/p, all primes" tone="cyan" />
            <DemoStat value={last ? last.twinSum.toFixed(6) : '—'} label="Σ over twin pairs" />
          </div>
        </ClientOnly>
        <Legend>
          <Key colour={INK.prime}>Σ 1/p over all primes</Key>
          <Key colour={INK.twin}>Σ (1/p + 1/(p + 2)) over twins</Key>
          <Key colour={INK.prediction} dashed>
            Mertens: log log x + 0.2615
          </Key>
        </Legend>
        <LabeledSlider label="sum up to N (log scale)" min={3} max={8} step={0.01} value={t} displayValue={grouped(N)} onValueChange={setT} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => start()} disabled={running}>
            Sum both up to {grouped(N)}
          </ActionButton>
          <div className="h-2 min-w-[120px] flex-1 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <ClientOnly minHeight={40}>
          <DemoCallout>
            {!last
              ? 'Press the button to sum the reciprocals of every prime and of every twin prime up to N.'
              : `Up to ${grouped(last.x)}, the reciprocals of all primes add to ${last.primeSum.toFixed(4)}, within ${plain(Math.abs(last.primeSum - Math.log(Math.log(last.x)) - MEISSEL_MERTENS))} of Mertens’ log log x + 0.2615. On this log log scale that is a straight line: it never stops, but to reach 4 you would need x near 10${superscript(Math.round(Math.exp(4 - MEISSEL_MERTENS) / Math.LN10))}. The twin sum, ${last.twinSum.toFixed(4)}, is levelling off below 1.9022. A divergent and a convergent series can look much alike at any size you can reach; Brun’s theorem is what tells them apart.`}
          </DemoCallout>
        </ClientOnly>
        <DemoNote>
          Euler showed in 1737 that Σ 1/p diverges, which reproves that there are infinitely many primes. If the twin sum diverged it would prove
          the twin prime conjecture; Brun proved in 1919 that it does not, so the reciprocals give no such proof for twins.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
