'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { arcCounts, mainTerm, majorMask, minorReport, primeCircle } from '@/lib/goldbach/circle';
import { Board, Key, Plot, dot, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

/** The true effect of the minor arcs on every even number, against the bound by size. */
export function WhatErrorsDo() {
  const [e, setE] = useState(13);
  const [Q, setQ] = useState(12);
  const N = 2 ** e;
  const c = useMemo(() => primeCircle(N), [N]);
  const { rows, bound, typical, worst } = useMemo(() => {
    const mask = majorMask(c, Q, 6);
    const all = arcCounts(c, 2);
    const major = arcCounts(c, 2, mask);
    const report = minorReport(c, mask);
    const rows: { n: number; v: number }[] = [];
    let s2 = 0;
    for (let n = 2 * Math.ceil(N / 4); n <= N; n += 2) {
      const v = (all[n] - major[n]) / mainTerm(n, 2);
      rows.push({ n, v });
      s2 += v * v;
    }
    return { rows, bound: report.minorEnergy / mainTerm(N, 2), typical: Math.sqrt(s2 / rows.length), worst: rows.reduce((a, b) => (Math.abs(b.v) > Math.abs(a.v) ? b : a)) };
  }, [c, Q, N]);
  const top = Math.max(1.3, bound * 1.1);

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={340}
          x={[N / 2, N]}
          y={[-top, top]}
          formatX={(v) => whole(v)}
          formatY={(v) => `${Math.round(100 * v)}%`}
          xLabel="even number n"
          yLabel="effect of the minor arcs, as a share of the main term"
          paint={(ctx, { x, y }) => {
            ctx.fillStyle = INK.sum;
            for (const r of rows) dot(ctx, x(r.n), y(r.v), 1.1);
          }}
          label={`For even numbers from ${N / 2} to ${N}, the minor arcs change the count by about ${(100 * typical).toFixed(1)} percent, while the bound by size allows ${(100 * bound).toFixed(0)} percent.`}
        >
          {({ x, y, box }) => (
            <>
              {[bound, -bound].map((b) => <line key={b} x1={box.left} x2={box.right} y1={y(b)} y2={y(b)} stroke={INK.bad} strokeWidth={2} strokeDasharray="6 4" />)}
              <line x1={box.left} x2={box.right} y1={y(-1)} y2={y(-1)} stroke={INK.slate} strokeWidth={1.5} />
              <circle cx={x(worst.n)} cy={y(worst.v)} r={5} fill="none" stroke={INK.picked} strokeWidth={2} />
            </>
          )}
        </Plot>
        <Key items={[[INK.sum, 'one even number'], [INK.bad, `the most that size alone allows at n = ${whole(N)}`], [INK.slate, '−100%: nothing left, an exception'], [INK.picked, 'largest effect']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Even numbers up to" value={e} displayValue={whole(N)} min={9} max={15} onValueChange={setE} />
        <LabeledSlider label="Major arcs: denominators up to" value={Q} min={2} max={30} onValueChange={setQ} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${(100 * typical).toFixed(1)}%`} label="typical effect" />
          <DemoStat value={`${(100 * Math.abs(worst.v)).toFixed(1)}%`} label={`largest, at ${whole(worst.n)}`} />
          <DemoStat value={`${(100 * bound).toFixed(0)}%`} label="allowed by size at the largest n" tone="rose" />
        </div>
        <DemoCallout>
          {`To be an exception, a number would need the minor arcs to cancel its whole main term. The largest effect here is ${(100 * Math.abs(worst.v)).toFixed(0)}%. ${bound > 1 ? 'The size bound cannot rule out the full 100%, because it ignores the way the terms cancel. Proving that cancellation for every n is the missing step.' : 'At this small size the arcs cover much of the circle, so even the crude bound works. Raise the range and it stops working.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
