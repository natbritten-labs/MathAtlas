'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, LabeledSlider } from '@/components/shared/DemoControls';
import { condensed, powerSum } from '@/lib/real-analysis/series-tests';
import { INK, Key, Legend, MARGIN, SMALL, Stage, Stat, DemoCallout, axes, box, caption, clamp, line, makeFrame, plain, sci, ticks } from '../shared/kit';

const RUNS = 16;

/** The terms 1/nᵖ gathered in runs of 1, 2, 4, 8, … whose totals behave like a geometric series. */
export function HarmonicVsPSeries() {
  const [p, setP] = useState(1);
  const [reach, setReach] = useState(6);
  const runs = useMemo(() => condensed(p, RUNS), [p]);
  const top = Math.max(1.12, Math.min(6, runs[RUNS - 1].cap * 1.05));
  const ratio = 2 ** (1 - p);
  const N = 10 ** reach;
  const sum = powerSum(p, N);
  const most = p > 1 ? 1 / (1 - ratio) : Infinity;
  return (
    <DemoFrame>
      <Stage
        height={(w) => clamp(w * 0.5, 290, 400)}
        label={`Totals of the runs of the series 1 over n to the power ${p}`}
        frame={(w, h) => makeFrame(w, h, [0, RUNS], [0, top], { ...MARGIN, top: 26, bottom: 40 })}
        deps={[runs, top]}
        draw={(ctx, f) => {
          axes(ctx, f, [], ticks(0, top, 5));
          const wide = f.width / RUNS;
          runs.forEach((r, k) => {
            const x = f.x(k) + 2;
            const base = f.y(0);
            // the cap: as many terms, all as large as the first of the run
            const cap = Math.max(f.top, f.y(r.cap));
            box(ctx, x, cap, wide - 4, base - cap, 'rgba(56, 189, 248, 0.12)');
            line(ctx, x, cap, x + wide - 4, cap, INK.other, 2, [4, 3]);
            // the run itself, one slice per term while they can be told apart
            let y = 0;
            const terms = r.to - r.from + 1;
            if (terms <= 64) {
              for (let n = r.from; n <= r.to; n++) {
                const h = n ** -p;
                const [a, b] = [Math.max(f.top, f.y(y + h)), Math.max(f.top, f.y(y))];
                box(ctx, x, a, wide - 4, Math.max(0.5, b - a - (b - a > 3 ? 1 : 0)), n % 2 ? '#34d399' : '#10b981');
                y += h;
              }
            } else {
              const a = Math.max(f.top, f.y(r.sum));
              box(ctx, x, a, wide - 4, base - a, '#10b981');
            }
            ctx.font = SMALL;
            ctx.fillStyle = INK.dim;
            ctx.textAlign = 'center';
            if (wide > 34 || k % 3 === 0) {
              const name = r.from < 1000 ? String(r.from) : r.from < 1e6 ? `${Math.round(r.from / 1000)}k` : '';
              ctx.fillText(name, x + wide / 2 - 2, f.top + f.height + 16);
            }
          });
          // the smallest a run can be: half of its cap when p = 1
          if (p <= 1) line(ctx, f.left, f.y(0.5), f.left + f.width, f.y(0.5), INK.point, 1.6, [6, 4]);
          caption(ctx, 'total of the run', 8, 11);
          caption(ctx, 'first term of the run', f.left + f.width / 2, f.h - 10, INK.dim, 'center');
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour="#10b981">run of terms, stacked up</Key>
          <Key colour={INK.other}>the same number of terms, each as large as the first</Key>
          {p <= 1 && <Key colour={INK.point}>one half</Key>}
        </Legend>
        <LabeledSlider label={<>p, in 1/n<sup>p</sup></>} displayValue={p.toFixed(2)} value={p} min={0.5} max={2.5} step={0.01} onValueChange={(v) => setP(Math.abs(v - 1) < 0.006 ? 1 : v)} />
        <LabeledSlider label="Add this many terms" displayValue={<>10<sup>{reach}</sup></>} value={reach} min={0} max={100} onValueChange={setReach} />
        <div className="grid grid-cols-3 gap-3">
          <Stat value={sum < 1e5 ? plain(Number(sum.toPrecision(6))) : sci(sum)} label={<>sum of the first 10<sup>{reach}</sup> terms</>} />
          <Stat value={ratio.toFixed(3)} label="each dashed cap is this many times the one before" tone="blue" />
          <Stat value={most === Infinity ? 'none' : plain(Number(most.toPrecision(4)))} label="ceiling for the whole sum" tone="blue" alarming={most === Infinity} />
        </div>
        <DemoCallout>
          {p > 1
            ? 'The caps form a geometric series with a ratio below 1, so their total is finite. The runs fit under the caps, and so the whole series converges.'
            : p === 1
              ? 'Every run adds at least a half, because it has as many terms as its first term’s denominator and the smallest is more than half the first. Infinitely many halves pass every bound, but slowly: ten to the hundredth power terms get you just past 230.'
              : 'Every run adds at least a half, and later runs add more and more. The series diverges.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
