'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { boundaryWorkload, runPushPop, type ShrinkPolicy } from '@/lib/data-structures/dynamic-array';
import { INK } from '../shared/palette';

const POLICIES: { value: ShrinkPolicy; label: string; colour: string; dashed?: boolean }[] = [
  { value: 'half', label: 'Halve when half full', colour: INK.wrong },
  { value: 'quarter', label: 'Halve when a quarter full', colour: INK.done },
  { value: 'never', label: 'Never shrink', colour: INK.theory, dashed: true },
];

/**
 * An adversary fills the array to one past a power of two, then alternates pop and push. An array
 * that halves as soon as it is half empty copies everything on every operation.
 */
export function ShrinkDemo() {
  const [k, setK] = useState(6);
  const [rounds, setRounds] = useState(100);
  const [policy, setPolicy] = useState<ShrinkPolicy>('half');
  const fill = 2 ** k + 1;
  const ops = useMemo(() => boundaryWorkload(fill, rounds), [fill, rounds]);
  const runs = useMemo(() => POLICIES.map((p) => runPushPop(ops, p.value)), [ops]);
  const series = POLICIES.map((p, i) => {
    let total = 0;
    const pts: [number, number][] = [];
    runs[i].forEach((r, j) => {
      total += r.cost;
      if (j % Math.max(1, Math.floor(ops.length / 300)) === 0 || j === ops.length - 1) pts.push([j + 1, total]);
    });
    return { label: p.label, colour: p.colour, dashed: p.dashed, points: pts };
  });
  const idx = POLICIES.findIndex((p) => p.value === policy);
  const mine = runs[idx];
  const tail = mine.slice(fill);
  const tailAvg = tail.length ? tail.reduce((s, r) => s + r.cost, 0) / tail.length : 0;
  const finalCap = mine.length ? mine[mine.length - 1].capacity : 1;
  let callout: string;
  if (policy === 'half')
    callout = `After filling to ${fill}, each pop brings the array to half full, so it halves and copies ${fill - 1} items; the next push finds it full and copies them all again. Every operation now costs about ${tailAvg.toFixed(0)}: the amortised bound is gone.`;
  else if (policy === 'quarter')
    callout = `Waiting until the array is a quarter full leaves a gap between growing and shrinking. After a resize the array is half full, so at least a quarter of its capacity in pushes or pops must happen before the next one: those operations pay for it. Average cost per operation here: ${tailAvg.toFixed(2)}.`;
  else callout = `Never shrinking is cheap (${tailAvg.toFixed(2)} per operation) but keeps the largest block forever: capacity ${finalCap}, even if the array is later emptied.`;
  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <CountChart logX={false} logY xLabel="operation number" yLabel="total cost so far" label="Total cost of the adversary's pushes and pops" height={260} series={series} />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Fill to 2ᵏ + 1, with k" value={k} min={2} max={11} displayValue={`${k} (${fill} items)`} onValueChange={setK} />
          <LabeledSlider label="Pop–push rounds" value={rounds} min={10} max={1000} step={10} onValueChange={setRounds} />
        </div>
        <OptionGroup aria-label="Shrinking rule" value={policy} onValueChange={setPolicy} options={POLICIES.map(({ value, label }) => ({ value, label }))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={tailAvg.toFixed(tailAvg < 10 ? 2 : 0)} label="cost per pop or push after filling" alarming={tailAvg > 10} />
          <DemoStat value={ops.length} label="operations" />
          <DemoStat value={finalCap} label="capacity at the end" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Costs count one per write plus one per item copied. The total-cost axis is logarithmic.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
