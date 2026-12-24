'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { ATTRACTORS_3D } from '@/lib/fractals/attractors';
import { fieldOf, rk4, type Vec3 } from '@/lib/fractals/flows';
import { CanvasBox, DemoCallout, INK, Key, Legend, drawAxes, drawCurve, line, makePlot, tick, useCanvas } from '../shared/kit';

const F = fieldOf(ATTRACTORS_3D[0]);
const H = 0.005;
const TIME = 50;
const EVERY = 10;
/** The largest Lyapunov exponent at Lorenz's values; the module's tests measure it afresh. */
const RATE = 0.9056;
/** On the attractor, after a long run. */
const START = (() => {
  let p: Vec3 = [1, 1, 20];
  for (let k = 0; k < 4000; k++) p = rk4(F, p, H);
  return p;
})();
const FAR = 10;

/** How long do two almost equal forecasts agree? */
export function ForecastHorizon() {
  const [mode, setMode] = useState<'starts' | 'steps'>('starts');
  const [digits, setDigits] = useState(3);
  const run = useMemo(() => {
    const n = TIME / H / EVERY;
    const gap = 10 ** -digits;
    const orbit = (start: Vec3, h: number, every: number) => {
      const out: Vec3[] = [start];
      let p = start;
      for (let k = 1; k <= n * every; k++) {
        p = rk4(F, p, h);
        if (k % every === 0) out.push(p);
      }
      return out;
    };
    const a = orbit(START, H, EVERY);
    const b = mode === 'starts' ? orbit([START[0] + gap, START[1], START[2]], H, EVERY) : orbit(START, H / 2, 2 * EVERY);
    const gaps = a.map((p, k): [number, number] => [k * EVERY * H, Math.log10(Math.max(1e-16, Math.hypot(p[0] - b[k][0], p[1] - b[k][1], p[2] - b[k][2])))]);
    return { a, b, gaps, lost: gaps.find(([, v]) => v > Math.log10(FAR))?.[0] ?? null };
  }, [mode, digits]);
  const { a, b, gaps, lost } = run;

  const ref = useCanvas((ctx, w, h) => {
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    const half = h * 0.45;
    const top = makePlot(w, half, [0, TIME], [-22, 22], { left: 40, right: 12, top: 24, bottom: 14 });
    drawAxes(ctx, top, [], [-20, 0, 20], { fmtY: tick });
    ctx.fillStyle = INK.dim;
    ctx.fillText('x', 8, 15);
    drawCurve(ctx, top, b.map((p, k): [number, number] => [k * EVERY * H, p[0]]), INK.point, 1.75);
    drawCurve(ctx, top, a.map((p, k): [number, number] => [k * EVERY * H, p[0]]), INK.shape, 1.75);
    if (lost !== null) line(ctx, top.x(lost), top.top, top.x(lost), top.top + top.height, INK.warn, 1.5, [5, 4]);
    ctx.save();
    ctx.translate(0, half);
    const low = makePlot(w, h - half, [0, TIME], [-15, 3], { left: 40, right: 12, top: 26, bottom: 26 });
    drawAxes(ctx, low, [0, 10, 20, 30, 40, 50], [-15, -12, -9, -6, -3, 0], { fmtX: tick, fmtY: (v) => (v ? `10^{${tick(v)}}` : '1') });
    ctx.fillStyle = INK.dim;
    ctx.fillText('distance between the two', 8, 15);
    // The straight line of growth e^(λt), started where the gap itself first shows.
    const from = gaps.find(([, v]) => v > -13.5) ?? gaps[0];
    drawCurve(ctx, low, [from, [TIME, from[1] + ((TIME - from[0]) * RATE) / Math.LN10]], INK.exact, 1.5, [5, 4]);
    drawCurve(ctx, low, gaps, INK.other, 2);
    if (lost !== null) line(ctx, low.x(lost), low.top, low.x(lost), low.top + low.height, INK.warn, 1.5, [5, 4]);
    ctx.restore();
  }, [run]);

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="block h-[28rem] w-full" role="img" aria-label="Two runs of the Lorenz system and the distance between them" />
      </CanvasBox>
      <DemoControls>
        <Legend>
          <Key colour={INK.shape}>first run</Key>
          <Key colour={INK.point}>second run</Key>
          <Key colour={INK.other}>distance between them</Key>
          <Key colour={INK.exact} dashed>growth at the rate {RATE}</Key>
          <Key colour={INK.warn} dashed>forecast lost</Key>
        </Legend>
        <OptionGroup aria-label="What differs" value={mode} onValueChange={setMode} options={[{ value: 'starts', label: 'Slightly different starts' }, { value: 'steps', label: 'Same start, finer time steps' }]} />
        {mode === 'starts' && <LabeledSlider label="Error in the starting value of x" displayValue={`0.${'0'.repeat(digits - 1)}1`} value={digits} min={1} max={12} onValueChange={setDigits} />}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={lost === null ? `after ${TIME}` : lost.toFixed(1)} label={`time until they are ${FAR} apart`} tone="amber" />
          <DemoStat value={(Math.LN10 / RATE).toFixed(1)} label="time bought by one more correct digit, on average" />
        </div>
        <DemoCallout>
          {mode === 'steps'
            ? `Nothing differs but the size of the time step, ${H} against ${H / 2}. The rounding and the method’s own tiny errors play the part of the butterfly. After the rose line neither curve is the true one, and running them longer does not make them so.`
            : digits < 6
              ? 'Move the slider one place and the starting error falls to a tenth. The forecast does not last ten times as long. It lasts about two and a half units longer.'
              : `An error of one part in ${digits > 9 ? 'billions' : 'millions'} and the forecast still fails, only later. The lower curve climbs along a straight line on this scale: the gap grows at a steady rate until it is as wide as the butterfly.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
