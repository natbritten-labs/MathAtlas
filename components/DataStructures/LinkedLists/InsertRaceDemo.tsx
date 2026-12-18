'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { MISS_CYCLES, insertCost } from '@/lib/data-structures/linked-list';
import { INK } from '../shared/palette';

const SIZES = [100, 200, 500, 1000, 2000, 5000, 10_000, 20_000];

/**
 * Insert in the middle of n items: the array shifts the items after the spot, the list walks to it.
 * Both are linear, but the array moves through memory in order while the list jumps about.
 */
export function InsertRaceDemo() {
  const [si, setSi] = useState(4);
  const [frac, setFrac] = useState(50);
  const n = SIZES[si];
  const k = Math.round((frac / 100) * n);
  const curves = useMemo(
    () => ({
      array: SIZES.map((m) => [m, insertCost('array', m, Math.round((frac / 100) * m)).cycles] as [number, number]),
      list: SIZES.map((m) => [m, insertCost('list', m, Math.round((frac / 100) * m)).cycles] as [number, number]),
    }),
    [frac],
  );
  const a = useMemo(() => insertCost('array', n, k), [n, k]);
  const l = useMemo(() => insertCost('list', n, k), [n, k]);
  const ratio = l.cycles / Math.max(1, a.cycles);
  let callout: string;
  if (k === n) callout = `Inserting at the very end: the array shifts nothing and costs a few cycles, while the list (without a tail pointer) walks all ${n} nodes first.`;
  else if (k === 0) callout = `Inserting at the front: the list just writes two pointers, while the array shifts all ${n} items one place right. This is where lists win.`;
  else
    callout = `The array touched ${a.accesses.toLocaleString()} memory words but missed the cache only ${a.misses.toLocaleString()} times, since it moves through memory in order. The list touched only ${l.accesses.toLocaleString()}, yet ${l.misses.toLocaleString()} of them missed: ${l.misses > 0.8 * l.accesses ? 'nearly every node is somewhere new' : 'the nodes are scattered, though here some share a block'}. ${ratio > 1 ? `The list is about ${ratio.toFixed(1)}× slower.` : `Here the list is faster, by ${(1 / ratio).toFixed(1)}×.`}`;
  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <CountChart
          xLabel="items in the sequence, n"
          yLabel="estimated cycles for one insert"
          label="Cost of inserting into an array and a linked list"
          height={250}
          series={[
            { label: 'array: shift the rest', colour: INK.item, points: curves.array },
            { label: 'linked list: walk, then relink', colour: INK.pointer, points: curves.list },
            { label: 'now', colour: INK.current, dotsOnly: true, points: [[n, a.cycles], [n, l.cycles]] },
          ]}
        />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Items, n" value={si} min={0} max={SIZES.length - 1} displayValue={n.toLocaleString()} onValueChange={setSi} />
          <LabeledSlider label="Insert at (percent of the way along)" value={frac} min={0} max={100} displayValue={`${frac}%`} onValueChange={setFrac} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={a.misses.toLocaleString()} label="array: cache misses" />
          <DemoStat value={l.misses.toLocaleString()} label="list: cache misses" alarming={l.misses > a.misses} />
          <DemoStat value={a.cycles.toLocaleString()} label="array: cycles" />
          <DemoStat value={l.cycles.toLocaleString()} label="list: cycles" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Run on the cache simulator (16 KB, four-way, 64-byte blocks, starting cold) with 8-byte array items and 16-byte list nodes at random addresses. A hit costs 1 cycle and a
          miss {MISS_CYCLES}. Real processors also prefetch sequential reads, which helps the array even more.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
