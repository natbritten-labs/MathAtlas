'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CountChart } from '@/components/Algorithms/shared/CountChart';
import { seededRng, shuffled } from '@/lib/algorithms/core/random';
import { averageDepthExact, heightDistribution, shapeHeight, shapeOfOrder, uniformHeightDistribution } from '@/lib/data-structures/catalan';
import { INK } from '../shared/palette';

const SAMPLES = 400;

/** The exact distribution of a random tree’s height: random insertion orders against uniformly random shapes. */
export function HeightDemo() {
  const [n, setN] = useState(100);
  const orders = useMemo(() => heightDistribution(n), [n]);
  const shapes = useMemo(() => uniformHeightDistribution(n), [n]);
  const sampled = useMemo(() => {
    const rng = seededRng(n + 7);
    const keys = Array.from({ length: n }, (_, i) => i);
    const tally: number[] = [];
    for (let t = 0; t < SAMPLES; t++) {
      const h = shapeHeight(shapeOfOrder(shuffled(keys, rng)));
      tally[h] = (tally[h] ?? 0) + 1;
    }
    return tally.flatMap((c, h) => (c ? [[h, c / SAMPLES] as [number, number]] : []));
  }, [n]);
  const best = Math.ceil(Math.log2(n + 1));
  const visible = (pmf: number[]) => pmf.map((p, h) => [h, p] as [number, number]).filter(([, p]) => p > 1e-4);
  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <CountChart
          logX={false}
          logY={false}
          xLabel="height in levels"
          yLabel="probability"
          label={`The distribution of the height of a random tree with ${n} nodes`}
          height={270}
          series={[
            { label: 'random insertion order, exact', colour: INK.item, points: visible(orders.pmf) },
            { label: `${SAMPLES} random orders, measured`, colour: INK.current, dotsOnly: true, points: sampled },
            { label: 'all shapes equally likely, exact', colour: INK.special, points: visible(shapes.pmf) },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Nodes, n" value={n} min={10} max={300} step={10} onValueChange={setN} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={orders.expected.toFixed(1)} label="expected height, random order" />
          <DemoStat value={shapes.expected.toFixed(1)} label="expected height, random shape" tone="purple" />
          <DemoStat value={averageDepthExact(n).toFixed(2)} label="average depth of a key, random order" />
        </div>
        <DemoCallout>
          {`With ${n} nodes the lowest possible height is ${best}. Random insertion gives ${orders.expected.toFixed(1)} on average and rarely strays far from it. Choosing uniformly among all the shapes gives ${shapes.expected.toFixed(1)}, ${(shapes.expected / orders.expected).toFixed(1)} times as tall, because most shapes are stringy and random insertion seldom builds them.`}
        </DemoCallout>
        <DemoNote>Both curves are exact, computed by splitting at the root. As n grows the cyan mean grows like a multiple of log n, and the violet mean like the square root of n.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
