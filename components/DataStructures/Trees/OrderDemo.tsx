'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { seededRng, shuffled } from '@/lib/algorithms/core/random';
import { averageDepthExact } from '@/lib/data-structures/catalan';
import { balancedOrder, build, depths, height, layout } from '@/lib/data-structures/trees';
import { TreeView } from '../shared/TreeView';
import { INK } from '../shared/palette';

type Order = 'random' | 'sorted' | 'balanced' | 'zigzag';

function orderOf(kind: Order, n: number, seed: number): number[] {
  const keys = Array.from({ length: n }, (_, i) => i + 1);
  if (kind === 'sorted') return keys;
  if (kind === 'balanced') return balancedOrder(keys);
  if (kind === 'zigzag') return keys.map((_, i) => (i % 2 ? n - (i >> 1) : (i >> 1) + 1));
  return shuffled(keys, seededRng(seed));
}

const SIZES = [8, 16, 32, 64, 128, 256, 512, 1024];

/**
 * The same keys inserted in different orders give trees of very different heights. Sorted input
 * makes a path; random input a bushy tree about 2 ln n deep on average.
 */
export function OrderDemo() {
  const [n, setN] = useState(31);
  const [order, setOrder] = useState<Order>('random');
  const [seed, setSeed] = useState(1);
  const keys = useMemo(() => orderOf(order, n, seed), [order, n, seed]);
  const root = useMemo(() => build('bst', keys), [keys]);
  const nodes = useMemo(() => layout(root), [root]);
  const h = height(root);
  const avgDepth = useMemo(() => {
    const d = [...depths(root).values()];
    return d.reduce((s, x) => s + x, 0) / Math.max(1, d.length);
  }, [root]);
  const chart = useMemo(() => {
    const rows = SIZES.map((m) => {
      const rng = seededRng(5);
      let tot = 0;
      for (let t = 0; t < 8; t++) tot += height(build('bst', shuffled(Array.from({ length: m }, (_, i) => i), rng)));
      return { m, random: tot / 8 };
    });
    return rows;
  }, []);
  const best = Math.ceil(Math.log2(n + 1));
  let callout: string;
  if (order === 'sorted') callout = `Each key is larger than every key before it, so it always goes right: the tree is a path of height ${h}, and searching it is a linear scan. Sorted input is common in practice, which makes this a real danger.`;
  else if (order === 'zigzag') callout = `Alternating smallest and largest builds a zigzag path, height ${h}. Any order in which each key is the smallest or largest of those still to come does the same.`;
  else if (order === 'balanced') callout = `Inserting the median first, then the medians of each half, gives the shortest possible tree: height ${h} = ⌈log₂(${n} + 1)⌉.`;
  else callout = `A random order gives height ${h}, against ${best} at best and ${n} at worst; the average depth of a key is ${avgDepth.toFixed(1)}, against an expected ${averageDepthExact(n).toFixed(1)} over all orders, which grows like 2 ln n. Shuffle to see the spread.`;
  return (
    <DemoFrame>
      <div className="space-y-2 p-2" style={{ background: INK.background }}>
        <TreeView nodes={nodes} label={`A binary search tree of ${n} keys inserted in ${order} order`} rowHeight={Math.max(3, Math.min(28, 330 / h))} minHeight={160} fill={(x) => (x.depth === h - 1 ? INK.moving : INK.item)} />
        <CountChart
          xLabel="keys, n"
          yLabel="height"
          label="Height of a binary search tree against the number of keys"
          height={210}
          series={[
            { label: 'sorted order: n', colour: INK.wrong, points: SIZES.map((m) => [m, m] as [number, number]) },
            { label: 'random order (average of 8)', colour: INK.item, points: chart.map((r) => [r.m, r.random] as [number, number]) },
            { label: 'best: ⌈log₂(n + 1)⌉', colour: INK.done, dashed: true, points: SIZES.map((m) => [m, Math.ceil(Math.log2(m + 1))] as [number, number]) },
            { label: 'this tree', colour: INK.current, dotsOnly: true, points: [[n, h]] },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Keys" value={n} min={3} max={127} onValueChange={setN} />
        <OptionGroup
          aria-label="Insertion order"
          value={order}
          onValueChange={setOrder}
          options={[
            { value: 'random', label: 'Random' },
            { value: 'sorted', label: 'Sorted' },
            { value: 'zigzag', label: 'Zigzag' },
            { value: 'balanced', label: 'Median first' },
          ]}
        />
        <ActionButton onClick={() => setSeed((s) => s + 1)} disabled={order !== 'random'}>
          Shuffle
        </ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={h} label="height" alarming={h > 3 * best} />
          <DemoStat value={best} label="best possible" />
          <DemoStat value={avgDepth.toFixed(1)} label="average depth of a key" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Orange: the deepest nodes. The insertion order is: {keys.slice(0, 24).join(', ')}{keys.length > 24 ? ', …' : '.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
