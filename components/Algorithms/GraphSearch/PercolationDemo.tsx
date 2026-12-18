'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { gridComponents, percolates, searchGrid } from '@/lib/algorithms/core/graph';
import { seededRng } from '@/lib/algorithms/core/random';
import { CountChart } from '../shared/CountChart';
import { GridBoard } from '../shared/GridBoard';
import { INK } from '../shared/palette';

const W = 48;
const H = 32;
const THRESHOLD = 0.5927;

/** A distinct dim colour per component label, from a hash of the label. */
function componentColour(label: number): string {
  const hue = (label * 137.508) % 360;
  return `hsl(${hue.toFixed(0)}, 45%, 42%)`;
}

/**
 * Random grids where each cell is open with probability p. Graph search labels the connected
 * components; the largest is amber. Near p ≈ 0.593 one component suddenly spans the grid: site
 * percolation. Tap a cell to flood its component with breadth-first search.
 */
export function PercolationDemo() {
  const [pct, setPct] = useState(55);
  const [seed, setSeed] = useState(2);
  const [tapped, setTapped] = useState<number | null>(null);
  // One random number per cell, fixed for a seed, so raising p only ever opens cells.
  const u = useMemo(() => {
    const rng = seededRng(seed);
    return Array.from({ length: W * H }, () => rng());
  }, [seed]);
  const grid = useMemo(() => ({ w: W, h: H, cost: u.map((x) => (x < pct / 100 ? 1 : 0)) }), [u, pct]);
  const { label, sizes } = useMemo(() => gridComponents(grid), [grid]);
  const largest = sizes.length ? sizes.indexOf(Math.max(...sizes)) : -1;
  const spans = percolates(grid, label);
  const flood = useMemo(() => {
    if (tapped === null || grid.cost[tapped] === 0) return null;
    return new Set(searchGrid(grid, tapped, -1, 'bfs').order);
  }, [grid, tapped]);
  const curve = useMemo(() => {
    const pts: [number, number][] = [];
    for (let q = 30; q <= 90; q += 2) {
      const g = { w: W, h: H, cost: u.map((x) => (x < q / 100 ? 1 : 0)) };
      const s = gridComponents(g).sizes;
      pts.push([q / 100, s.length ? Math.max(...s) / (W * H) : 0]);
    }
    return pts;
  }, [u]);
  const open = grid.cost.filter(Boolean).length;
  const colour = (i: number) => {
    if (grid.cost[i] === 0) return INK.panel;
    if (flood?.has(i)) return INK.current;
    if (label[i] === largest) return INK.data;
    return componentColour(label[i]);
  };
  return (
    <DemoFrame>
      <div className="space-y-2 p-2" style={{ background: INK.background }}>
        <GridBoard w={W} h={H} colour={colour} label={`Random grid at p = ${pct / 100}, ${sizes.length} components`} onPaint={(i) => setTapped(i)} maxHeight={300} />
        <CountChart
          series={[
            { label: 'largest component ÷ all cells (this grid)', colour: INK.data, points: curve },
            { label: 'you are here', colour: INK.special, dotsOnly: true, points: [[pct / 100, sizes.length ? Math.max(...sizes) / (W * H) : 0]] },
          ]}
          logX={false}
          logY={false}
          yRange={[0, 1]}
          xLabel="probability a cell is open, p"
          yLabel="share of the grid"
          height={190}
          label="Size of the largest component as p grows"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Probability a cell is open, p" value={pct} min={30} max={90} displayValue={(pct / 100).toFixed(2)} onValueChange={setPct} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New grid</ActionButton>
          <ActionButton onClick={() => setTapped(null)} disabled={tapped === null}>
            Clear flood
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sizes.length} label="components" />
          <DemoStat value={sizes.length ? Math.max(...sizes) : 0} label={`largest (of ${open} open)`} />
          <DemoStat value={spans ? 'yes' : 'no'} label="top joined to bottom?" tone={spans ? 'emerald' : undefined} />
          <DemoStat value={flood ? flood.size : '–'} label="cells in the tapped component" />
        </div>
        <DemoCallout>
          {pct / 100 < THRESHOLD - 0.05
            ? `At p = ${(pct / 100).toFixed(2)} the open cells form ${sizes.length} separate islands, none large. Raise p slowly.`
            : pct / 100 > THRESHOLD + 0.05
              ? `At p = ${(pct / 100).toFixed(2)} one giant component (amber) holds most open cells and ${spans ? 'joins top to bottom' : 'nearly spans the grid'}. Small islands remain around it.`
              : `Near p ≈ 0.593 the islands are merging. On an infinite grid this is a sharp threshold: below it every component is finite, above it an infinite one exists. ${spans ? 'Here one component already joins top to bottom.' : 'Here none joins top to bottom yet.'}`}
        </DemoCallout>
        <DemoNote>
          Components are found by running graph search from every unlabelled open cell, which visits each cell once: linear time. Tap or drag on the grid to flood a component in yellow. The
          threshold 0.5927… for this grid is known only numerically.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
