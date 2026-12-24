'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { LOGISTIC, cyclesOfLength, orbit1D, periodicPoints, sharkovskiiOrder } from '@/lib/fractals/maps1d';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, line, makePlot, several, tick, useCanvas } from '../shared/kit';

const ORDER = sharkovskiiOrder(8);
const EXAMPLES = [
  { r: 3.2, name: '2 only' },
  { r: 3.5, name: '2 and 4' },
  { r: 3.63, name: 'A cycle of 6' },
  { r: 3.739, name: 'A cycle of 5' },
  { r: 3.832, name: 'A cycle of 3' },
];

/** All cycles of the logistic map at one r, the repelling ones included, in the order Sharkovskii found. */
export function ForcedCycles() {
  const [r, setR] = useState(3.739);
  const [n, setN] = useState(5);
  const counts = useMemo(() => new Map(ORDER.map((k) => [k, cyclesOfLength(LOGISTIC, r, k)])), [r]);
  const points = useMemo(() => periodicPoints(LOGISTIC, r, n), [r, n]);
  // Those whose least period is n itself.
  const own = useMemo(() => points.filter((x) => {
    const o = orbit1D(LOGISTIC, r, x, n);
    return !o.slice(1, n).some((v, k) => n % (k + 1) === 0 && Math.abs(v - x) < 1e-7);
  }), [points, r, n]);

  const ref = useCanvas((ctx, w, h) => {
    const plot = makePlot(w, h, [0, 1], [0, 1], { left: 36, right: 12, top: 26, bottom: 24 });
    drawAxes(ctx, plot, [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1], { fmtX: tick, fmtY: tick });
    ctx.fillStyle = INK.dim;
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillText(`value after ${several(n, 'step')}`, 8, 15);
    line(ctx, plot.x(0), plot.y(0), plot.x(1), plot.y(1), INK.muted, 1.5, [5, 4]);
    drawCurve(ctx, plot, Array.from({ length: 2001 }, (_, k) => {
      let x = (1 - Math.cos((Math.PI * k) / 2000)) / 2;
      const from = x;
      for (let i = 0; i < n; i++) x = LOGISTIC.f(x, r);
      return [from, x];
    }), INK.shape, 1.75);
    for (const x of points) disc(ctx, plot.x(x), plot.y(x), 3, INK.exact);
    for (const x of own) disc(ctx, plot.x(x), plot.y(x), 4.5, INK.point);
  }, [r, n, points, own]);

  const strongest = ORDER.find((k) => counts.get(k))!;
  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-72 w-full sm:h-96" role="img" aria-label={`Graph of ${n} steps of the logistic map against the diagonal`} />
      </CanvasBox>
      <DemoControls>
        <Legend>
          <Key colour={INK.shape}>{several(n, 'step')} of the map</Key>
          <Key colour={INK.point} dot>on a cycle of {n}</Key>
          <Key colour={INK.exact} dot>on a shorter cycle</Key>
        </Legend>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Examples">
          {EXAMPLES.map((e) => <ActionButton key={e.r} primary={r === e.r} onClick={() => setR(e.r)}>{e.name}</ActionButton>)}
        </div>
        <LabeledSlider label="r" displayValue={r.toFixed(3)} value={r} min={2.9} max={4} step={0.001} onValueChange={setR} />
        <div>
          <p className="mb-2 text-xs text-muted-foreground">Cycle lengths up to 8 in Sharkovskii’s order, with the number of cycles of each. Pick one to see it.</p>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Cycle length">
            {ORDER.map((k, i) => (
              <React.Fragment key={k}>
                {i > 0 && <span aria-hidden className="text-muted-foreground">›</span>}
                <button type="button" onClick={() => setN(k)} aria-pressed={n === k} aria-label={`length ${k}: ${several(counts.get(k)!, 'cycle')}`} className={`min-w-11 rounded-md border px-2 py-1 text-center ${counts.get(k) ? 'border-teal-400/60 bg-teal-400/15' : 'border-white/10 text-muted-foreground'} ${n === k ? 'ring-2 ring-amber-300' : ''}`}>
                  <span className="block font-mono text-base">{k}</span>
                  <span className="block text-[11px]">{counts.get(k)}</span>
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>
        <DemoCallout>
          {strongest === 3
            ? 'There is a cycle of three, so there must be cycles of every length, not only those shown. Most of them repel, and an orbit started a hair away leaves them.'
            : `The first length present in the order is ${strongest}. Everything after it is present too, and nothing before it is. No value of r breaks that rule.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
