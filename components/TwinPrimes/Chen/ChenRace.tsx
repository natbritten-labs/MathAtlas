'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { grouped } from '@/lib/abc/bigint';
import { INK, drawAxes, drawCurve, label, makePlot, superscript, useCanvas } from '../shared/canvas';
import { CHEN_MAX, useChenTable } from './useChenTable';

/**
 * Primes, Chen primes and twin primes counted up to ten million, on log–log axes, and the
 * fraction of primes that are Chen primes or twins.
 */

export function ChenRace() {
  const data = useChenTable();
  const snaps = data.snapshots;
  const [t, setT] = useState(7);
  const x = Math.round(10 ** t);
  const here = snaps ? snaps.reduce((best, s) => (s.x <= x ? s : best), snaps[0]) : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1, 7], [0, 7], { left: 52, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7], {
        xLabel: 'x',
        yLabel: 'count',
        fmtX: (v) => `10${superscript(v)}`,
        fmtY: (v) => `10${superscript(v)}`,
      });
      if (!snaps) {
        label(ctx, 'building the table of Ω(n)…', plot.left + 12, plot.top + 14, INK.dim);
        return;
      }
      const lg = (v: number) => (v > 0 ? Math.log10(v) : Number.NaN);
      drawCurve(ctx, plot, snaps.map((s) => [lg(s.x), lg(s.primes)]), INK.prime, 2);
      drawCurve(ctx, plot, snaps.map((s) => [lg(s.x), lg(s.chen)]), INK.chen, 2.5);
      drawCurve(ctx, plot, snaps.map((s) => [lg(s.x), lg(s.twins)]), INK.twin, 2.5);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(plot.x(t), plot.top);
      ctx.lineTo(plot.x(t), plot.top + plot.height);
      ctx.stroke();
    },
    [snaps, t]
  );

  const chenShare = here ? here.chen / Math.max(1, here.primes) : 0;
  const twinShare = here ? here.twins / Math.max(1, here.primes) : 0;

  return (
    <DemoFrame>
      <canvas ref={ref} className="h-[300px] w-full sm:h-[340px]" role="img" aria-label="Counts of primes, Chen primes and twin primes" />
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={here ? grouped(here.primes) : '—'} label={`primes up to ${here ? grouped(here.x) : '…'}`} tone="cyan" />
          <DemoStat value={here ? grouped(here.chen) : '—'} label="Chen primes" tone="emerald" />
          <DemoStat value={here ? grouped(here.twins) : '—'} label="twin primes (smaller members)" />
          <DemoStat value={here ? (here.chen / Math.max(1, here.twins)).toFixed(2) : '—'} label="Chen primes per twin" tone="emerald" />
        </div>
        <LabeledSlider label="read the counts at x (log scale)" min={1} max={Math.log10(CHEN_MAX)} step={0.01} value={t} displayValue={grouped(here?.x ?? x)} onValueChange={setT} />
        {data.building && (
          <div className="h-2 rounded bg-muted">
            <div className="h-2 rounded bg-primary" style={{ width: `${data.progress * 100}%` }} />
          </div>
        )}
        <Legend>
          <Key colour={INK.prime}>primes</Key>
          <Key colour={INK.chen}>Chen primes</Key>
          <Key colour={INK.twin}>twin primes</Key>
        </Legend>
        <DemoCallout tone="emerald">
          {here
            ? `Up to ${grouped(here.x)}, ${(chenShare * 100).toFixed(1)}% of primes are Chen primes and ${(twinShare * 100).toFixed(1)}% are twins. Both fractions fall as x grows, and the twins fall faster: on heuristic grounds the ratio of Chen primes to twins grows like log log x, very slowly, because a product of two primes is easier to hit than a prime. On a log–log plot all three lines are nearly straight and nearly parallel.`
            : 'Building a table of Ω(n) for every n up to ten million…'}
        </DemoCallout>
        <DemoNote>The counts use a table of Ω(n) up to 10⁷ + 2, built in slices; the twin counts match the published values at every power of ten.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
