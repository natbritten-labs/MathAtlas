'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { seededRng, shuffled } from '@/lib/algorithms/core/random';
import { buildByPushes, heapify } from '@/lib/data-structures/heap';
import { INK } from '../shared/palette';

type Input = 'random' | 'descending' | 'ascending';
const SIZES = [16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384];

function inputOf(kind: Input, n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  if (kind === 'ascending') return a;
  if (kind === 'descending') return a.reverse();
  return shuffled(a, seededRng(n));
}

/** Building a heap by n pushes against Floyd's bottom-up heapify: comparisons per item as n grows. */
export function BuildDemo() {
  const [input, setInput] = useState<Input>('descending');
  const [k, setK] = useState(6);
  const rows = useMemo(
    () =>
      SIZES.map((n) => {
        const a = inputOf(input, n);
        return { n, push: buildByPushes(a).comparisons, floyd: heapify(a).comparisons };
      }),
    [input],
  );
  const row = rows[k];
  const per = (c: number) => c / row.n;
  const pushLine =
    input === 'descending'
      ? `Every number is smaller than all before it, so each push climbs to the root: ${per(row.push).toFixed(1)} comparisons per item, and rising with log₂ n.`
      : input === 'ascending'
        ? `Every number is larger than all before it, so each push stops after one comparison: ${per(row.push).toFixed(1)} per item. This is the best case for pushing.`
        : `On random input most pushes stop early, after ${per(row.push).toFixed(1)} comparisons on average.`;
  const ratio = row.push / row.floyd;
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart
          logY={false}
          xLabel="items, n"
          yLabel="comparisons per item"
          label="Comparisons per item to build a heap by pushes and by heapify"
          height={270}
          yRange={[0, 14]}
          series={[
            { label: 'n pushes', colour: INK.moving, points: rows.map((r) => [r.n, r.push / r.n] as [number, number]) },
            { label: 'heapify', colour: INK.done, points: rows.map((r) => [r.n, r.floyd / r.n] as [number, number]) },
            { label: 'heapify’s bound: 2', colour: INK.theory, dashed: true, points: SIZES.map((n) => [n, 2] as [number, number]) },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Order of the input"
          value={input}
          onValueChange={setInput}
          options={[
            { value: 'descending', label: 'Descending' },
            { value: 'random', label: 'Random' },
            { value: 'ascending', label: 'Ascending' },
          ]}
        />
        <LabeledSlider label="Items" value={k} min={0} max={SIZES.length - 1} displayValue={row.n.toLocaleString('en-US')} onValueChange={setK} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={row.push.toLocaleString('en-US')} label="comparisons, n pushes" />
          <DemoStat value={row.floyd.toLocaleString('en-US')} label="comparisons, heapify" tone="emerald" />
          <DemoStat value={`${ratio.toFixed(1)}×`} label="pushes ÷ heapify" />
        </div>
        <DemoCallout>
          {pushLine} Heapify uses {per(row.floyd).toFixed(2)} per item here, and never more than 2 whatever the input.
        </DemoCallout>
        <DemoNote>Both methods really run on each array, with comparisons counted. The horizontal axis is logarithmic, so log₂ n is a straight line.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
