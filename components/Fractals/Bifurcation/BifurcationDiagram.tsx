'use client';

import React, { useMemo, useState } from 'react';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { LOGISTIC, cycleLength, lyapunov1D } from '@/lib/fractals/maps1d';
import { CanvasBox, DemoCallout, INK, Key, Legend, clamp, cssPoint, line, tick, ticks, useCanvas } from '../shared/kit';
import { paintDiagram, type Window2 } from './diagram';

const PLACES: { name: string; at: Window2; r?: number }[] = [
  { name: 'Whole diagram', at: { r0: 2.5, r1: 4, x0: 0, x1: 1 } },
  { name: 'Doublings', at: { r0: 3.4, r1: 3.6, x0: 0.3, x1: 0.92 } },
  { name: 'Period-3 window', at: { r0: 3.82, r1: 3.87, x0: 0, x1: 1 } },
  { name: 'Inside that window', at: { r0: 3.84, r1: 3.857, x0: 0.44, x1: 0.56 } },
];
const SMALLEST = 1e-9;

/** For every r, where the orbit settles; and below it the rate at which nearby orbits part. */
export function BifurcationDiagram() {
  const [view, setView] = useState(PLACES[0].at);
  const [r, setR] = useState(3.7);
  const picture = useMemo(() => paintDiagram(LOGISTIC, view, 800, 420), [view]);
  const rates = useMemo(() => Array.from({ length: 400 }, (_, k) => lyapunov1D(LOGISTIC, view.r0 + ((k + 0.5) / 400) * (view.r1 - view.r0), 600, 300)), [view]);
  const rate = useMemo(() => lyapunov1D(LOGISTIC, r, 20000), [r]);
  const period = useMemo(() => cycleLength(LOGISTIC, r), [r]);
  const outside = r < view.r0 || r > view.r1;

  const ref = useCanvas((ctx, w, h) => {
    const top = 0.72 * h;
    const base = h - 22;
    const X = (v: number) => ((v - view.r0) / (view.r1 - view.r0)) * w;
    if (picture) ctx.drawImage(picture, 0, 0, w, top);
    // The rate: zero line, amber above it and teal below.
    const Y = (v: number) => clamp(top + 22 + ((0.75 - v) / 2.25) * (base - top - 22), top + 22, base);
    line(ctx, 0, top, w, top, INK.axis);
    rates.forEach((v, k) => {
      if (!Number.isFinite(v)) return;
      const x = ((k + 0.5) / rates.length) * w;
      line(ctx, x, Y(0), x, Y(v), v > 0 ? INK.warn : INK.other, Math.max(1, w / rates.length + 0.3));
    });
    line(ctx, 0, Y(0), w, Y(0), INK.axis);
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = INK.dim;
    ctx.textAlign = 'left';
    ctx.fillText('values of x the orbit settles to', 8, 15);
    ctx.fillText('rate at which nearby orbits part', 8, top + 15);
    ctx.textAlign = 'center';
    for (const t of ticks(view.r0, view.r1, w < 500 ? 3 : 6)) if (X(t) > 24 && X(t) < w - 24) ctx.fillText(tick(t), X(t), h - 7);
    if (!outside) line(ctx, X(r), 0, X(r), base, INK.point, 1.5);
  }, [picture, rates, view, r, outside]);

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const width = e.currentTarget.getBoundingClientRect().width || 1;
    setR(clamp(view.r0 + (cssPoint(e)[0] / width) * (view.r1 - view.r0), 2.5, 4));
  };
  const drag = useSinglePointerDrag<number, HTMLCanvasElement>({ onStart: (e) => (pick(e), 0), onMove: pick });
  const zoom = (factor: number) => {
    // Towards the chosen r, and up or down towards the value nearest the middle of the view.
    const span = clamp((view.r1 - view.r0) * factor, SMALLEST, 1.5);
    const centre = outside ? (view.r0 + view.r1) / 2 : r;
    const r0 = clamp(centre - span / 2, 2.5, 4 - span);
    let x = 0.5;
    let near = 0.5;
    for (let k = 0; k < 3000; k++) {
      x = LOGISTIC.f(x, centre);
      if (k > 2000 && Math.abs(x - (view.x0 + view.x1) / 2) < Math.abs(near - (view.x0 + view.x1) / 2)) near = x;
    }
    const tall = clamp((view.x1 - view.x0) * Math.sqrt(factor), 1e-5, 1);
    const x0 = clamp(near - tall / 2, 0, 1 - tall);
    setView({ r0, r1: r0 + span, x0, x1: x0 + tall });
  };
  const digits = Math.min(10, Math.max(4, 3 - Math.floor(Math.log10(view.r1 - view.r0))));

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-[26rem] w-full cursor-ew-resize sm:h-[32rem]" style={{ touchAction: 'pan-y pinch-zoom' }} role="img" aria-label="Bifurcation diagram of the logistic map" {...drag} />
      </CanvasBox>
      <DemoControls>
        <Legend>
          <Key colour={INK.shape}>values visited</Key>
          <Key colour={INK.warn}>orbits part: chaos</Key>
          <Key colour={INK.other}>orbits close up: calm</Key>
        </Legend>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Places in the diagram">
          {PLACES.map((p) => <ActionButton key={p.name} primary={view === p.at} onClick={() => setView(p.at)}>{p.name}</ActionButton>)}
          <ActionButton onClick={() => zoom(1 / 3)} disabled={view.r1 - view.r0 <= SMALLEST * 1.01}>Zoom in on the line</ActionButton>
          <ActionButton onClick={() => zoom(3)} disabled={view.r1 - view.r0 >= 1.5}>Zoom out</ActionButton>
        </div>
        <LabeledSlider label="r" displayValue={r.toFixed(digits)} value={clamp(r, view.r0, view.r1)} min={view.r0} max={view.r1} step={(view.r1 - view.r0) / 1500} onValueChange={setR} />
        <p className="text-sm">Selected: r = {r.toFixed(digits)}{outside ? ', outside this view' : ''}</p>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={period ?? 'none found'} label="length of the cycle it settles to" tone="amber" />
          <DemoStat value={rate.toFixed(3).replace('-', '−')} label="Lyapunov exponent, per step" />
        </div>
        <DemoCallout>
          {period
            ? `At this r the orbit settles to a cycle of ${period}, and the exponent is ${rate < -0.0005 ? 'negative' : 'close to zero'}: neighbouring orbits close up.`
            : rate > 0.005
              ? `Here the gap between neighbouring orbits grows on average by a factor of ${Math.exp(rate).toFixed(2)} at every step. An error of a millionth fills the picture after about ${Math.ceil(Math.log(1e6) / rate)} steps.`
              : 'The exponent is close to zero, so this r sits near a change. The orbit settles too slowly for this demo to call it.'}
          {view.r1 - view.r0 < 0.06 ? ' The picture is computed afresh at every zoom, so the detail comes from the rule and not from enlarging.' : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
