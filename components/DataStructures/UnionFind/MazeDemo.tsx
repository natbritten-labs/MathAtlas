'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { StepControls } from '@/components/Algorithms/shared/StepControls';
import { useStepper } from '@/components/Algorithms/shared/useStepper';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { UnionFind, kruskalMaze } from '@/lib/data-structures/union-find';
import { INK, seriesColour } from '../shared/palette';

/** The cells on the route from the first cell to the last, found by breadth-first search through the openings. */
function route(cells: number, open: readonly [number, number][]): number[] {
  const adj: number[][] = Array.from({ length: cells }, () => []);
  for (const [a, b] of open) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const from = new Array<number>(cells).fill(-1);
  from[0] = 0;
  const queue = [0];
  for (const u of queue) for (const v of adj[u]) if (from[v] < 0) queue.push(((from[v] = u), v));
  if (from[cells - 1] < 0) return [];
  const out = [cells - 1];
  while (out[out.length - 1] !== 0) out.push(from[out[out.length - 1]]);
  return out;
}

/** Kruskal’s algorithm on a grid with random weights: knock down a wall only if it joins two different sets. */
export function MazeDemo() {
  const [w, setW] = useState(16);
  const [seed, setSeed] = useState(1);
  const [showRoute, setShowRoute] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const h = Math.round(w * 0.75);
  const maze = useMemo(() => kruskalMaze(w, h, seed), [w, h, seed]);
  const total = maze.considered.length;
  const stepper = useStepper(ref, total, maze, 64);
  const state = useMemo(() => {
    const uf = new UnionFind(w * h);
    const open: [number, number][] = [];
    for (const [a, b] of maze.considered.slice(0, stepper.step)) if (uf.union(a, b)) open.push([a, b]);
    const sets = uf.sets;
    const roots = Array.from({ length: w * h }, (_, i) => uf.find(i));
    return { open, sets, roots, size: uf.size };
  }, [maze, stepper.step, w, h]);
  const path = useMemo(() => (state.sets === 1 ? route(w * h, state.open) : []), [state, w, h]);
  const last = stepper.step > 0 ? maze.considered[stepper.step - 1] : null;
  const lastOpened = last !== null && state.open.length > 0 && state.open[state.open.length - 1] === last;
  const opened = new Set(state.open.map(([a, b]) => a * 10000 + b));
  let callout: string;
  if (!stepper.step) callout = `${w * h} cells, each in a set of its own, and ${total} inner walls in random order. Press Play.`;
  else if (stepper.finished) callout = `All ${total} walls were tried and ${state.open.length} opened, exactly one fewer than the number of cells. The openings form a tree, so there is one route between any two cells. ${path.length ? `From corner to corner it takes ${path.length - 1} steps (green).` : ''}`;
  else
    callout = lastOpened
      ? `The cells beside this wall were in different sets, so it came down and the sets merged: ${state.sets} left.`
      : `The cells beside this wall were already connected. Opening it would make a loop, so it stays.`;
  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <PixelSvg height={(width) => ((width - 16) * h) / w + 16} label={`A ${w} by ${h} maze with ${state.sets} separate regions`}>
          {(width) => {
            const c = (width - 16) / w;
            const X = (i: number) => 8 + (i % w) * c;
            const Y = (i: number) => 8 + Math.floor(i / w) * c;
            return (
              <g>
                {state.roots.map((r, i) => (
                  <rect key={i} x={X(i)} y={Y(i)} width={c + 0.5} height={c + 0.5} fill={state.size[r] === 1 ? INK.panelLight : seriesColour(r * 7)} opacity={state.sets === 1 ? 0.25 : 0.6} />
                ))}
                {maze.considered.map((wall) => {
                  const [a, b] = wall;
                  if (opened.has(a * 10000 + b)) return null;
                  const now = wall === last;
                  return b === a + 1 ? (
                    <line key={`${a}-${b}`} x1={X(b)} x2={X(b)} y1={Y(b)} y2={Y(b) + c} stroke={now ? INK.wrong : INK.text} strokeWidth={now ? 4 : 1.6} strokeLinecap="round" />
                  ) : (
                    <line key={`${a}-${b}`} x1={X(b)} x2={X(b) + c} y1={Y(b)} y2={Y(b)} stroke={now ? INK.wrong : INK.text} strokeWidth={now ? 4 : 1.6} strokeLinecap="round" />
                  );
                })}
                <rect x={8} y={8} width={w * c} height={h * c} fill="none" stroke={INK.text} strokeWidth={2} />
                {showRoute && path.length > 0 && <polyline points={path.map((i) => `${X(i) + c / 2},${Y(i) + c / 2}`).join(' ')} fill="none" stroke={INK.done} strokeWidth={Math.max(2, c * 0.28)} strokeLinecap="round" strokeLinejoin="round" />}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <StepControls stepper={stepper} label="walls" />
        <LabeledSlider label="Width in cells" value={w} min={6} max={30} onValueChange={setW} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New random order</ActionButton>
          <ActionButton onClick={() => setShowRoute((r) => !r)} disabled={!path.length}>
            {showRoute ? 'Hide the route' : 'Show the route'}
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={state.sets} label="separate regions" />
          <DemoStat value={state.open.length} label="walls opened" />
          <DemoStat value={(maze.hops / (2 * total)).toFixed(2)} label="pointers followed per find, whole run" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Each colour is one set of connected cells; colours repeat when there are many sets. Grey: a cell still alone. Rose: a wall just tested and kept.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
