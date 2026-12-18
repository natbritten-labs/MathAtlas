'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { gridPath, type Heuristic } from '@/lib/algorithms/core/paths';
import { seededRng } from '@/lib/algorithms/core/random';
import type { Grid } from '@/lib/algorithms/core/graph';
import { GridBoard } from '../shared/GridBoard';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

const W = 28;
const H = 18;

/** Terrain: the cost of stepping onto a cell (0 is a wall). */
const TERRAIN = [
  { value: 1, label: 'Open ground (1)', colour: '#1e2a3a' },
  { value: 3, label: 'Hills (3)', colour: '#4a3f2a' },
  { value: 9, label: 'Marsh (9)', colour: '#173f4a' },
  { value: 0, label: 'Wall', colour: INK.wall },
] as const;
const terrainColour = (c: number) => TERRAIN.find((t) => t.value === c)?.colour ?? TERRAIN[0].colour;

type Tool = 1 | 3 | 9 | 0 | 'start' | 'goal';
type Method = 'dijkstra' | 'astar' | 'weighted';
const METHODS: { value: Method; label: string; heuristic: Heuristic; weight: number }[] = [
  { value: 'dijkstra', label: 'Dijkstra', heuristic: 'none', weight: 1 },
  { value: 'astar', label: 'A*', heuristic: 'manhattan', weight: 1 },
  { value: 'weighted', label: 'Weighted A* (×3)', heuristic: 'manhattan', weight: 3 },
];

/** Mix two #rrggbb colours. */
function mix(a: string, b: string, t: number): string {
  const p = (s: string, k: number) => parseInt(s.slice(1 + 2 * k, 3 + 2 * k), 16);
  const c = [0, 1, 2].map((k) => Math.round(p(a, k) * (1 - t) + p(b, k) * t));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

/** Smooth random terrain from bilinear value noise, thresholded into open ground, hills and marsh. */
function randomTerrain(seed: number): Grid {
  const rng = seededRng(seed);
  const cw = 8;
  const ch = 6;
  const coarse = Array.from({ length: cw * ch }, () => rng());
  const cost: number[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const fx = (x / (W - 1)) * (cw - 1);
      const fy = (y / (H - 1)) * (ch - 1);
      const x0 = Math.min(cw - 2, Math.floor(fx));
      const y0 = Math.min(ch - 2, Math.floor(fy));
      const tx = fx - x0;
      const ty = fy - y0;
      const v = (i: number, j: number) => coarse[j * cw + i];
      const n = (1 - ty) * ((1 - tx) * v(x0, y0) + tx * v(x0 + 1, y0)) + ty * ((1 - tx) * v(x0, y0 + 1) + tx * v(x0 + 1, y0 + 1));
      cost.push(n < 0.3 ? 9 : n > 0.66 ? 3 : n > 0.62 && rng() < 0.5 ? 0 : 1);
    }
  return { w: W, h: H, cost };
}

function startingMap(): Grid {
  const cost = new Array<number>(W * H).fill(1);
  // A marsh in the middle, a band of hills below it and a wall with a gap, so the cheap route bends.
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = (x - 14) / 5.5;
      const dy = (y - 7) / 4.5;
      if (dx * dx + dy * dy < 1) cost[y * W + x] = 9;
      if (y >= 13 && y <= 14 && x >= 6 && x <= 22) cost[y * W + x] = 3;
      if (x === 20 && y >= 1 && y <= 11) cost[y * W + x] = 0;
    }
  return { w: W, h: H, cost };
}

/**
 * Cheapest routes across terrain the reader paints. Dijkstra expands cells in order of cost so far;
 * A* adds an optimistic guess of the cost still to go (the Manhattan distance, at the cheapest
 * terrain cost), and so heads for the goal. Weighted A* triples the guess: faster, no longer exact.
 */
export function TerrainDemo() {
  const [grid, setGrid] = useState<Grid>(startingMap);
  const [start, setStart] = useState(8 * W + 2);
  const [goal, setGoal] = useState(7 * W + 25);
  const [method, setMethod] = useState<Method>('astar');
  const [tool, setTool] = useState<Tool>(9);
  const [seed, setSeed] = useState(3);
  const m = METHODS.find((x) => x.value === method)!;
  const run = useMemo(() => gridPath(grid, start, goal, m.heuristic, m.weight), [grid, start, goal, m]);
  const best = useMemo(() => (method === 'dijkstra' ? run : gridPath(grid, start, goal, 'none')), [grid, start, goal, method, run]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, run.expanded.length, run, 20);
  const k = stepper.step;
  const done = stepper.finished;
  const expandedAt = useMemo(() => {
    const at = new Map<number, number>();
    run.expanded.forEach((c, i) => at.set(c, i));
    return at;
  }, [run]);
  const current = k > 0 ? run.expanded[k - 1] : -1;
  const colour = (i: number) => {
    const base = terrainColour(grid.cost[i]);
    if (grid.cost[i] === 0) return base;
    if (i === current) return INK.current;
    const at = expandedAt.get(i);
    if (at !== undefined && at < k) return mix(base, INK.item, 0.6);
    return base;
  };
  const paint = (i: number) => {
    if (tool === 'start' || tool === 'goal') {
      if (grid.cost[i] === 0) return;
      if (tool === 'start' && i !== goal) setStart(i);
      if (tool === 'goal' && i !== start) setGoal(i);
      return;
    }
    if (tool === 0 && (i === start || i === goal)) return;
    setGrid((g) => {
      if (g.cost[i] === tool) return g;
      const cost = g.cost.slice();
      cost[i] = tool;
      return { ...g, cost };
    });
  };

  const reachable = run.cost < Infinity;
  let callout: string;
  if (!reachable && done) callout = 'Walls cut the goal off: the search ran out of cells to expand.';
  else if (k === 0)
    callout =
      method === 'dijkstra'
        ? 'Dijkstra expands cells in order of cost from S, spreading evenly in every direction, cheap ground first. Press Play.'
        : method === 'astar'
          ? 'A* ranks each cell by cost so far plus a guess of the cost still to go: the number of steps to G if all of them were open ground. The guess never overestimates. Press Play.'
          : 'Weighted A* triples the guess, so it trusts it more than the true costs. Press Play.';
  else if (!done) callout = `Expanded ${k} cells so far. Indigo shows everything examined; yellow is the cell being expanded now.`;
  else if (method === 'dijkstra') callout = `Dijkstra found the cheapest route, cost ${run.cost}, after expanding ${run.expanded.length} cells: everything cheaper to reach than G.`;
  else if (method === 'astar')
    callout = `A* found a route of cost ${run.cost} after expanding ${run.expanded.length} cells; Dijkstra needs ${best.expanded.length} for the same cost. Because the guess never overestimates, A* can skip cells and still be sure of the cheapest route.`;
  else if (run.cost > best.cost)
    callout = `Weighted A* expanded only ${run.expanded.length} cells (Dijkstra: ${best.expanded.length}), but its route costs ${run.cost}, ${Math.round((run.cost / best.cost - 1) * 100)}% more than the best, ${best.cost}. An overestimating guess trades exactness for speed: the route costs at most 3 times the best.`;
  else
    callout = `Weighted A* expanded ${run.expanded.length} cells (Dijkstra: ${best.expanded.length}) and its route happens to cost the best, ${best.cost}. Paint marsh or hills across the straight line and it will start to settle for worse routes.`;

  return (
    <DemoFrame>
      <div ref={ref} className="p-2" style={{ background: INK.background }}>
        <GridBoard
          w={W}
          h={H}
          colour={colour}
          path={done && reachable ? run.path : undefined}
          labels={[
            { cell: start, text: 'S', colour: INK.done },
            { cell: goal, text: 'G', colour: INK.data },
          ]}
          onPaint={paint}
          label={`Terrain map, ${m.label}, ${k} cells expanded`}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Algorithm" options={METHODS.map(({ value, label }) => ({ value, label }))} value={method} onValueChange={setMethod} />
        <OptionGroup<Tool>
          aria-label="Painting tool"
          options={[...TERRAIN.map((t) => ({ value: t.value as Tool, label: t.label })), { value: 'start' as Tool, label: 'Move S' }, { value: 'goal' as Tool, label: 'Move G' }]}
          value={tool}
          onValueChange={setTool}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setGrid(randomTerrain(seed));
              setSeed((s) => s + 1);
            }}
          >
            Random terrain
          </ActionButton>
          <ActionButton onClick={() => setGrid(startingMap())}>First map</ActionButton>
          <ActionButton onClick={() => setGrid({ w: W, h: H, cost: new Array<number>(W * H).fill(1) })}>Flat ground</ActionButton>
        </div>
        <StepControls stepper={stepper} label="cells" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={k} label="cells expanded" />
          <DemoStat value={done && reachable ? run.cost : '–'} label="route cost" />
          <DemoStat value={best.cost < Infinity ? best.cost : '–'} label="cheapest possible" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Drag on the map to paint terrain, or focus it and use the arrow keys and Space. Stepping onto open ground costs 1, hills 3, marsh 9 (the dark teal blob). The emerald line is
          the route found.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
