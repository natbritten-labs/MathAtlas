'use client';

import React, { useMemo, useState } from 'react';
import { expectedCount, happenings } from '@/lib/measure-theory/chance';
import { Board, axes, curve, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, count, disc, fmt } from '../shared/kit';

const LAST = 100000;
const RUNS = 12;
const log = (n: number) => Math.log10(n);

export function InfinitelyOften() {
  const [s, setS] = useState(1.4);
  const [c, setC] = useState(1);
  const [seed, setSeed] = useState(1);
  const runs = useMemo(() => Array.from({ length: RUNS }, (_, i) => happenings(1000 * seed + i, c, s, LAST)), [c, s, seed]);
  const expected = useMemo(() => {
    const out: [number, number][] = [];
    let [sum, next] = [0, 1];
    for (let n = 1; n <= LAST; n++) {
      sum += Math.min(1, c / n ** s);
      if (n >= next) {
        out.push([log(n), sum]);
        next = Math.max(n + 1, n * 1.1);
      }
    }
    return out;
  }, [c, s]);
  const total = expectedCount(c, s, 1, LAST);
  const tail = expectedCount(c, s, 1001, LAST);
  const late = runs.filter((r) => r.length && r[r.length - 1] > 1000).length;
  const ends = s > 1;
  const top = Math.max(4, total * 1.15);
  const dots = (pen: Pen) => {
    axes(pen, [0, 1, 2, 3, 4, 5], [], { yName: `${RUNS} runs; a dot whenever the event happens`, fx: (v) => (10 ** v).toLocaleString('en-US') });
    runs.forEach((r, i) => r.forEach((n) => disc(pen.ctx, pen.x(log(n)), pen.y(i + 0.5), n > 1000 ? 3.4 : 2.6, n > 1000 ? INK.set : 'rgba(251, 113, 133, 0.65)')));
  };
  const chart = (pen: Pen) => {
    axes(pen, [0, 1, 2, 3, 4, 5], [0, top / 2, top].map((v) => Number(v.toPrecision(2))), { yName: 'expected number up to n', xName: 'n', fx: (v) => (10 ** v).toLocaleString('en-US') });
    curve(pen, expected, INK.mass, { width: 2.5, base: 0, fill: 'rgba(45,212,191,0.14)' });
  };
  return (
    <DemoFrame>
      <Board view={[0, 5, 0, RUNS]} height={260} margin={{ left: 40, right: 26, top: 28, bottom: 24 }} draw={dots} label="Times at which the event happens in twelve runs" />
      <Board view={[0, 5, 0, top * 1.02]} height={190} margin={{ left: 40, right: 26, top: 28, bottom: 40 }} draw={chart} label="Expected number of events up to each time" />
      <DemoControls>
        <LabeledSlider label="The chance at step n is c divided by n to the power" displayValue={fmt(s, 2)} value={s} min={0.5} max={2} step={0.05} onValueChange={(v) => setS(Math.round(100 * v) / 100)} />
        <LabeledSlider label="c" displayValue={fmt(c, 1)} value={c} min={0.2} max={3} step={0.1} onValueChange={setC} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed(seed + 1)}>Run again</ActionButton>
          <ActionButton onClick={() => setS(1)}>Power 1</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(total, 2)} label={`expected number up to ${count(LAST)}`} />
          <DemoStat value={fmt(tail, 2)} label="of them after step 1,000" />
          <DemoStat value={`${late} of ${RUNS}`} label="runs with an event after step 1,000" />
        </div>
        <DemoCallout>
          {ends
            ? `The chances have a finite sum, so only finitely many of the events happen, with probability 1. Every run falls silent in the end${s < 1.2 ? ', though so close to power 1 it can take far longer than this picture shows' : ''}.`
            : s === 1
              ? 'The borderline. The chances c/n shrink to 0, but their sum grows like a logarithm and has no limit. So in almost every run the event happens infinitely often. From each power of ten to the next you can expect about the same number.'
              : 'The chances shrink to 0, but their sum has no limit. The tosses are independent, so in almost every run the event keeps happening for ever.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
