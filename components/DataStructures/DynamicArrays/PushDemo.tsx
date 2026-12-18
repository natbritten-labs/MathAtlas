'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { simulatePushes } from '@/lib/data-structures/dynamic-array';
import { Cells } from '../shared/Cells';
import { INK } from '../shared/palette';

const MAX = 256;

/**
 * Push onto an array that doubles when it is full. The drawing shows the allocated block (empty
 * slots dark), the chart the cost of every push so far and the running average.
 */
export function PushDemo() {
  const [n, setN] = useState(5);
  const recs = useMemo(() => simulatePushes(n, 2), [n]);
  const last = recs[recs.length - 1];
  const capacity = last ? last.capacity : 1;
  const total = last ? last.totalCost : 0;
  const copies = recs.reduce((s, r) => s + r.copies, 0);
  const cells = Array.from({ length: Math.min(capacity, 64) }, (_, i) => {
    const used = i < n;
    const fresh = i === n - 1;
    const copied = last && last.copies > 0 && i < last.copies;
    return { text: used ? String(i) : '', fill: fresh ? INK.done : copied ? INK.moving : used ? INK.item : INK.empty, ink: INK.background };
  });
  let avg = 0;
  const points = recs.map((r, i) => [i + 1, r.cost] as [number, number]);
  const avgPts = recs.map((r, i) => {
    avg = r.totalCost / (i + 1);
    return [i + 1, avg] as [number, number];
  });
  let callout: string;
  if (!last) callout = 'The array is empty, with room for one item. Press Push.';
  else if (last.copies > 0)
    callout = `Push ${n} found the array full: it allocated a block of ${capacity}, copied ${last.copies === 1 ? 'its one item' : `all ${last.copies} items`} across (orange) and wrote the new one, cost ${last.cost}. ${capacity === n ? 'It is full again already, so the next push will copy too.' : `Expensive, but the next ${capacity - n === 1 ? 'push is' : `${capacity - n} pushes are`} free of copies.`}`;
  else callout = `Push ${n} had room: cost 1. ${capacity - n === 0 ? 'The array is now full, so the next push will copy everything.' : `${capacity - n} slot${capacity - n === 1 ? '' : 's'} left before the next copy.`}`;
  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <Cells cells={cells} label={`The allocated block: ${n} of ${capacity} slots used`} indexLabel={capacity <= 32 ? (i) => String(i) : null} minCell={18} maxCell={36} />
        {capacity > 64 && <p className="text-center text-xs" style={{ color: INK.dim }}>Showing the first 64 of {capacity} slots.</p>}
        <CountChart
          logX={false}
          logY={false}
          xLabel="push number"
          yLabel="cost (writes + copies)"
          label="Cost of each push and the running average"
          height={220}
          series={[
            { label: 'cost of each push', colour: INK.item, dotsOnly: true, points },
            { label: 'average so far', colour: INK.done, points: avgPts },
            { label: 'the bound: 3', colour: INK.theory, dashed: true, points: n ? [[1, 3], [Math.max(2, n), 3]] : [] },
          ]}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setN((v) => Math.min(MAX, v + 1))} disabled={n >= MAX}>
            Push
          </ActionButton>
          <ActionButton onClick={() => setN((v) => Math.min(MAX, v + 10))} disabled={n >= MAX}>
            Push 10
          </ActionButton>
          <ActionButton onClick={() => setN((v) => Math.min(MAX, Math.max(1, 2 * v)))} disabled={n >= MAX}>
            Double the pushes
          </ActionButton>
          <ActionButton onClick={() => setN(0)} disabled={n === 0}>
            Empty
          </ActionButton>
        </div>
        <div className="grid grid-cols-4 gap-3">
          <DemoStat value={n} label="items" />
          <DemoStat value={capacity} label="capacity" />
          <DemoStat value={copies} label="copies so far" />
          <DemoStat value={n ? (total / n).toFixed(2) : '–'} label="average cost per push" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Green: the item just pushed. Orange: items copied by this push. Dark: allocated but unused. The average never passes 3, however many pushes you make (up to {MAX} here).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
