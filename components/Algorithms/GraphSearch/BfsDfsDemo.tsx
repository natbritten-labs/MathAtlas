'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { emptyGrid, makeMaze, searchGrid, type Grid } from '@/lib/algorithms/core/graph';
import { GridBoard } from '../shared/GridBoard';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { useStepper } from '../shared/useStepper';

type Tool = 'wall' | 'erase' | 'start' | 'goal';
const TOOLS: { value: Tool; label: string }[] = [
  { value: 'wall', label: 'Draw walls' },
  { value: 'erase', label: 'Erase' },
  { value: 'start', label: 'Move start' },
  { value: 'goal', label: 'Move goal' },
];
const W = 21;
const H = 15;

function startingGrid(): Grid {
  const g = emptyGrid(W, H);
  // A wall with a gap, so the two searches visibly differ.
  for (let y = 2; y < H - 2; y++) g.cost[y * W + 10] = 0;
  for (let x = 4; x < 10; x++) g.cost[4 * W + x] = 0;
  return g;
}

/** Shade visited cells by their distance from the start, so breadth-first search shows its rings. */
function ring(depth: number, max: number): string {
  const t = max > 0 ? depth / max : 0;
  const a = 0.85 - 0.55 * t;
  return `rgba(129, 140, 248, ${a.toFixed(3)})`;
}

/**
 * Breadth-first and depth-first search from S to G on a grid the reader draws. BFS keeps a queue
 * and spreads in rings; DFS keeps a stack and runs down one corridor until it is stuck. The
 * frontier (cells found but not yet expanded) is sky blue.
 */
export function BfsDfsDemo() {
  const [grid, setGrid] = useState<Grid>(startingGrid);
  const [start, setStart] = useState(7 * W + 3);
  const [goal, setGoal] = useState(7 * W + 17);
  const [mode, setMode] = useState<'bfs' | 'dfs'>('bfs');
  const [tool, setTool] = useState<Tool>('wall');
  const [seed, setSeed] = useState(1);
  const trace = useMemo(() => searchGrid(grid, start, goal, mode), [grid, start, goal, mode]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, trace.order.length, trace, 16);
  const k = stepper.step;
  const done = stepper.finished;
  const maxDepth = Math.max(1, ...trace.order.map((c) => trace.depth[c]));
  const frontier = useMemo(() => {
    let f = 0;
    for (let i = 0; i < grid.cost.length; i++) if (trace.foundAt[i] < k && !(trace.expandedAt[i] < k)) f++;
    return f;
  }, [trace, k, grid]);
  const current = k > 0 ? trace.order[k - 1] : -1;

  const colour = (i: number) => {
    if (grid.cost[i] === 0) return INK.wall;
    if (i === current) return INK.current;
    if (trace.expandedAt[i] < k) return mode === 'bfs' ? ring(trace.depth[i], maxDepth) : 'rgba(129, 140, 248, 0.55)';
    if (trace.foundAt[i] < k) return INK.frontier;
    return INK.panel;
  };
  const paint = (i: number) => {
    if (tool === 'start' || tool === 'goal') {
      if (grid.cost[i] === 0) return;
      if (tool === 'start' && i !== goal) setStart(i);
      if (tool === 'goal' && i !== start) setGoal(i);
      return;
    }
    if (i === start || i === goal) return;
    setGrid((g) => {
      const want = tool === 'wall' ? 0 : 1;
      if (g.cost[i] === want) return g;
      const cost = g.cost.slice();
      cost[i] = want;
      return { ...g, cost };
    });
  };
  const loadMaze = (loops: number) => {
    const m = makeMaze((W - 1) / 2, (H - 1) / 2, seed, loops);
    setSeed((s) => s + 1);
    setGrid(m);
    setStart(W + 1);
    setGoal((H - 2) * W + (W - 2));
  };
  const reached = trace.path.length > 0;
  const pathCells = done && reached ? trace.path : undefined;

  let callout: string;
  if (k === 0) callout = mode === 'bfs' ? 'Breadth-first search takes cells from a queue: first found, first expanded. Press Play.' : 'Depth-first search takes cells from a stack: last found, first expanded. Press Play.';
  else if (!done) callout = mode === 'bfs' ? `Expanded ${k} cells. Every cell at distance d is expanded before any at distance d + 1, so the visited region grows in rings; the frontier is one ring wide.` : `Expanded ${k} cells. DFS follows the newest cell, plunging down one corridor and backing up only when stuck.`;
  else if (!reached) callout = `The goal cannot be reached: the search ran out of frontier after visiting all ${trace.order.length} cells connected to S.`;
  else
    callout =
      mode === 'bfs'
        ? `Found G after expanding ${trace.order.length} cells. The green path has ${trace.path.length - 1} moves, the fewest possible: BFS reaches every cell first along a shortest route.`
        : `Found G after expanding ${trace.order.length} cells, but the green path takes ${trace.path.length - 1} moves; switch to breadth-first to see the shortest. DFS finds a path, not the best one.`;

  return (
    <DemoFrame>
      <div ref={ref} className="p-2" style={{ background: INK.background }}>
        <GridBoard
          w={W}
          h={H}
          colour={colour}
          path={pathCells}
          labels={[
            { cell: start, text: 'S', colour: INK.done },
            { cell: goal, text: 'G', colour: INK.data },
          ]}
          onPaint={paint}
          label={`Grid search, ${mode === 'bfs' ? 'breadth' : 'depth'}-first, ${k} cells expanded`}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Search"
          options={[
            { value: 'bfs', label: 'Breadth-first (queue)' },
            { value: 'dfs', label: 'Depth-first (stack)' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        <OptionGroup aria-label="Drawing tool" options={TOOLS} value={tool} onValueChange={setTool} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => loadMaze(0)}>Maze</ActionButton>
          <ActionButton onClick={() => loadMaze(0.12)}>Maze with loops</ActionButton>
          <ActionButton
            onClick={() => {
              setGrid(emptyGrid(W, H));
            }}
          >
            Clear walls
          </ActionButton>
        </div>
        <StepControls stepper={stepper} label="cells" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={k} label="cells expanded" />
          <DemoStat value={frontier} label={`on the frontier (most: ${trace.maxFrontier})`} />
          <DemoStat value={done && reached ? trace.path.length - 1 : '–'} label="moves on the path found" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Drag on the grid to draw or erase walls, or focus it and use the arrow keys and Space. Yellow: the cell being expanded. Sky blue: the frontier.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
