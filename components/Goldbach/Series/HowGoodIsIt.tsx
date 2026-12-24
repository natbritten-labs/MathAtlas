'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { crudeWays, predictedWays } from '@/lib/goldbach/series';
import { COMET_MAX, cometWays } from '../shared/counts';
import { Board, Key, Plot, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

type Form = 'integral' | 'crude';

/** Exact counts divided by the prediction, for 400 neighbouring even numbers. */
export function HowGoodIsIt() {
  const [form, setForm] = useState<Form>('integral');
  const [e, setE] = useState(35);
  const mid = Math.min(COMET_MAX - 400, 2 * Math.round(10 ** (e / 10) / 2));
  const rows = useMemo(() => {
    const ways = cometWays();
    const f = form === 'integral' ? predictedWays : crudeWays;
    const start = Math.max(20, mid - 400);
    return Array.from({ length: 400 }, (_, i) => start + 2 * i).map((n) => ({ n, ratio: ways[n] / f(n) }));
  }, [form, mid]);
  const mean = rows.reduce((s, r) => s + r.ratio, 0) / rows.length;
  const spread = Math.sqrt(rows.reduce((s, r) => s + (r.ratio - mean) ** 2, 0) / rows.length);
  // Smallest range up to 2.2 that holds all but wild values at the bottom end.
  const top = 2.2;

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={310}
          x={[rows[0].n, rows[rows.length - 1].n]}
          y={[0, top]}
          yTicks={[0, 0.5, 1, 1.5, 2]}
          formatX={(v) => whole(Math.round(v))}
          xTicks={[0, 1, 2, 3, 4].map((i) => 200 * (Math.ceil(rows[0].n / 200) + i)).filter((t) => t > rows[0].n + 40 && t < rows[0].n + 740)}
          xLabel="even number n"
          yLabel="counted ways divided by predicted ways"
          label={`Ratios for 400 even numbers near ${mid}. They average ${mean.toFixed(3)} with a spread of ${spread.toFixed(3)}.`}
        >
          {({ x, y, box }) => (
            <>
              <rect x={box.left} width={box.right - box.left} y={y(Math.min(top, mean + spread))} height={y(Math.max(0, mean - spread)) - y(Math.min(top, mean + spread))} fill={INK.sum} opacity={0.15} />
              <line x1={box.left} x2={box.right} y1={y(1)} y2={y(1)} stroke={INK.model} strokeWidth={2} strokeDasharray="6 4" />
              {rows.map((r) => (r.ratio <= top ? <circle key={r.n} cx={x(r.n)} cy={y(r.ratio)} r={1.8} fill={INK.sum} /> : <path key={r.n} d={`M${x(r.n) - 3},${box.top + 6}l3,-5l3,5z`} fill={INK.sum} />))}
              <line x1={box.left} x2={box.right} y1={y(Math.min(top, mean))} y2={y(Math.min(top, mean))} stroke={INK.picked} strokeWidth={1.5} />
            </>
          )}
        </Plot>
        <Key items={[[INK.sum, 'one even number, and the typical spread'], [INK.model, 'prediction exactly right'], [INK.picked, 'average']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Prediction" value={form} onValueChange={setForm} options={[{ value: 'integral', label: 'Prediction with the integral' }, { value: 'crude', label: 'Simple form, n/log² n' }]} />
        <LabeledSlider label="Size of n" value={e} displayValue={`near ${whole(mid)}`} min={26} max={53} onValueChange={setE} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={mean.toFixed(3)} label="average ratio (1 is perfect)" />
          <DemoStat value={`± ${(100 * spread).toFixed(1)}%`} label="typical scatter" />
        </div>
        <DemoCallout>
          {form === 'crude'
            ? `The simple form is ${mean > 1 ? `too low: the true counts run ${Math.round(100 * (mean - 1))}% above it` : 'close here'}. It treats every prime below n as if it were as rare as one near n. The error dies away, but only as slowly as 1/log n.`
            : `The average is ${Math.abs(mean - 1) < 0.015 ? 'within 1.5% of' : `${Math.abs(100 * (mean - 1)).toFixed(1)}% ${mean > 1 ? 'above' : 'below'}`} the prediction. Single numbers scatter by about ${(100 * spread).toFixed(0)}%, and the scatter shrinks as n grows.`}
        </DemoCallout>
        <DemoNote>Small triangles at the top mark ratios above {top}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
