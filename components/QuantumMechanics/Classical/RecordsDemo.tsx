'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { recordOverlap } from '@/lib/quantum-mechanics/decoherence';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { CanvasBox, DemoCallout, INK, Key, Legend, disc, drawAxes, drawCurve, fmt, line, makePlot, tick, useCanvas } from '../shared/kit';

/** One spin in two states at once, and a few others that each take note of which. */

const SPAN = 30;

export function RecordsDemo() {
  const [N, setN] = useState(3);
  const [t, setT] = useState(0.6);
  const [seed, setSeed] = useState(4);
  const rates = useMemo(() => {
    const rand = makeRandom(seed * 7919);
    return Array.from({ length: 24 }, () => 0.25 + 0.75 * rand());
  }, [seed]);
  const mine = useMemo(() => rates.slice(0, N), [rates, N]);
  const left = recordOverlap(mine, t);
  const pts = useMemo(() => Array.from({ length: 901 }, (_, i): [number, number] => [(i / 900) * SPAN, recordOverlap(mine, (i / 900) * SPAN)]), [mine]);
  // The strongest return after the first fall.
  const back = useMemo(() => {
    const fell = pts.findIndex(([, v]) => Math.abs(v) < 0.1);
    return fell < 0 ? 1 : Math.max(...pts.slice(fell + 15).map(([, v]) => Math.abs(v)));
  }, [pts]);

  const ref = useCanvas(
    (ctx, w, h) => {
      const top = N > 12 ? 104 : 58;
      const gap = (w - 24) / 12;
      const r = Math.min(13, gap * 0.4);
      for (let i = 0; i < N; i++) {
        const x = 12 + gap * ((i % 12) + 0.5);
        const y = 26 + Math.floor(i / 12) * 46;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.stroke();
        // Which way this one points if the first is up, and if it is down.
        const a = 2 * mine[i] * t;
        for (const [s, c] of [[1, INK.re], [-1, INK.im]] as const) line(ctx, x, y, x + r * Math.cos(s * a), y - r * Math.sin(s * a), c, 2.4);
      }
      ctx.save();
      ctx.translate(0, top);
      const p = makePlot(w, h - top, [0, SPAN], [-1.05, 1.05], { left: 50, right: 14, top: 8, bottom: 42 });
      drawAxes(ctx, p, [0, 10, 20, 30], [-1, 0, 1], { xLabel: 'time (in units of ħ over the strength of the contact)', yLabel: 'interference', fmtY: tick });
      drawCurve(ctx, p, pts, INK.prob, 2);
      disc(ctx, p.x(t), p.y(left), 6, INK.exact);
      ctx.restore();
    },
    [mine, pts, t, left, N],
  );

  return (
    <DemoFrame>
      <CanvasBox>
        <canvas ref={ref} className="h-[330px] w-full" role="img" aria-label={`${N} surrounding spins have left ${fmt(left, 2)} of the interference at time ${fmt(t, 1)}`} />
      </CanvasBox>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Spins around it" value={N} min={1} max={24} onValueChange={setN} />
          <LabeledSlider label="Time" value={t} displayValue={fmt(t, 1)} min={0} max={SPAN} step={0.1} onValueChange={setT} />
        </div>
        <ActionButton onClick={() => setSeed(seed + 1)}>Other surroundings</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(left, 3)} label="interference left in the first spin" />
          <DemoStat value={fmt(back, 2)} label="largest return in the time shown" />
        </div>
        <DemoCallout>
          {N <= 4 ? (
            <>With only {N === 1 ? 'one spin' : `${N} spins`} around it, the interference fades and comes back. Nothing was destroyed. While each blue hand is apart from its pink one, that spin holds a record of the first one’s state, and when they meet again the record is wiped.</>
          ) : back < 0.1 ? (
            <>With {N} spins the interference drops at once and does not return in the time shown. For it to come back, every pair of hands would have to meet at the same moment. With the billions of particles around an everyday object, that never happens in practice.</>
          ) : (
            <>With {N} spins there are still partial returns, up to {fmt(back, 2)}, when most of the hands happen to meet together. Add more.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.re}>where a surrounding spin points if the first is up</Key>
          <Key colour={INK.im}>if it is down</Key>
          <Key colour={INK.prob}>interference left</Key>
        </Legend>
        <DemoNote>Wojciech Zurek’s model of 1982, solved exactly. The first spin starts sideways, an equal sum of up and down. Each of the others turns one way or the other according to the first, at its own random rate.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
