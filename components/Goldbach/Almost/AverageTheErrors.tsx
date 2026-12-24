'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { averageErrors } from '@/lib/goldbach/circle';
import { Board, Key, Plot, pathThrough, superscript, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const SIZES = [9, 10, 11, 12, 13, 14, 15];

/** How many exceptions an average can hide: a small total error leaves room for few large ones. */
export function AverageTheErrors() {
  const [e, setE] = useState(14);
  const [Q, setQ] = useState(12);
  const rows = useMemo(() => SIZES.map((s) => averageErrors(2 ** s, Q)), [Q]);
  const r = rows[SIZES.indexOf(e)];
  const share = (v: number) => (100 * v) / r.numbers;

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={310}
          x={[8.8, 15.2]}
          y={[0, 104]}
          xTicks={SIZES}
          yTicks={[0, 25, 50, 75, 100]}
          formatX={(v) => `2${superscript(v)}`}
          formatY={(v) => `${v}%`}
          xLabel="even numbers from X/2 to X"
          yLabel="share that could still be exceptions"
          label={`For X = ${r.N}, size alone leaves room for ${share(r.provable).toFixed(1)} percent and the true average error for ${share(r.actual).toFixed(1)} percent.`}
        >
          {({ x, y }) => (
            <>
              <path d={pathThrough(rows.map((q, i) => [x(SIZES[i]), y((100 * q.provable) / q.numbers)] as const))} fill="none" stroke={INK.bad} strokeWidth={2.5} />
              <path d={pathThrough(rows.map((q, i) => [x(SIZES[i]), y((100 * q.actual) / q.numbers)] as const))} fill="none" stroke={INK.sum} strokeWidth={2.5} />
              <circle cx={x(e)} cy={y(share(r.provable))} r={6} fill={INK.bad} stroke={INK.picked} strokeWidth={2} />
              <circle cx={x(e)} cy={y(share(r.actual))} r={6} fill={INK.sum} stroke={INK.picked} strokeWidth={2} />
            </>
          )}
        </Plot>
        <Key items={[[INK.bad, 'ruled in by size alone'], [INK.sum, 'ruled in by the true average error'], [INK.picked, 'your X']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="X" value={e} displayValue={whole(r.N)} min={9} max={15} onValueChange={setE} />
        <LabeledSlider label="Major arcs: denominators up to" value={Q} min={2} max={30} onValueChange={setQ} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={whole(r.numbers)} label="even numbers looked at" />
          <DemoStat value={`${share(r.provable).toFixed(share(r.provable) < 10 ? 1 : 0)}%`} label="could be exceptions, by size alone" tone="rose" />
          <DemoStat value={`${share(r.actual).toFixed(1)}%`} label="could be, given the true average error" />
        </div>
        <DemoCallout>
          {r.provable >= r.numbers
            ? 'By size alone, nothing is ruled out with these arcs. Add denominators and the red curve comes down.'
            : `For a single number the size bound says nothing. Averaged over ${whole(r.numbers)} numbers it says that at most ${share(r.provable).toFixed(1)}% of them can fail. Squaring S(α) once more brings in the extra factor that two primes were missing.`}
        </DemoCallout>
        <DemoNote>An exception needs an error as large as its whole major-arc part. The total of the squared errors limits how many numbers can have one that large. Checked directly, the number of exceptions here is zero.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
