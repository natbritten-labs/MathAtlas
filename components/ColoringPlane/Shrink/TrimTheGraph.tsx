'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { pointsJ } from '@/lib/coloring-plane/constructions';
import { induced, unitDistanceGraph, type PlaneGraph } from '@/lib/coloring-plane/graph';
import { seeded } from '@/lib/coloring-plane/near';
import { merge, rotate, SPINDLE_TURN } from '@/lib/coloring-plane/points';
import { solveColoring } from '@/lib/coloring-plane/solver';
import { Board, GraphView, plural } from '../shared/Kit';

const needsFour = (g: PlaneGraph): boolean => solveColoring({ n: g.n, edges: g.edges, k: 3 }).status === 'impossible';
let start: PlaneGraph | null = null;
/** J and a copy of it turned by the spindle's angle: many points, and four colors needed. */
const startGraph = (): PlaneGraph => (start ??= unitDistanceGraph(merge(pointsJ(), pointsJ().map((p) => rotate(p, SPINDLE_TURN)))));
const without = (g: PlaneGraph, v: number) => induced(g, Array.from({ length: g.n }, (_, i) => i).filter((i) => i !== v));

/** Throw points away while the graph still needs four colors, and see where you get stuck. */
export function TrimTheGraph() {
  const [g, setG] = useState(startGraph);
  const [past, setPast] = useState<PlaneGraph[]>([]);
  const [seed, setSeed] = useState(1);
  const four = useMemo(() => needsFour(g), [g]);
  // Points that can still go, one at a time.
  const spare = useMemo(() => (four ? Array.from({ length: g.n }, (_, v) => v).filter((v) => needsFour(without(g, v))) : []), [g, four]);
  const change = (next: PlaneGraph) => {
    setPast((p) => [...p.slice(-80), g]);
    setG(next);
  };
  const trimAll = () => {
    const random = seeded(seed);
    let now = g;
    for (const v0 of Array.from({ length: g.n }, (_, i) => i).map((i) => [random(), i] as const).sort((a, b) => a[0] - b[0]).map(([, i]) => i)) {
      // Points are followed by position, because the numbering changes as points go.
      const v = Array.from({ length: now.n }, (_, i) => i).find((i) => now.xs[i] === g.xs[v0] && now.ys[i] === g.ys[v0]);
      if (v === undefined) continue;
      const next = without(now, v);
      if (needsFour(next)) now = next;
    }
    setSeed(seed + 1);
    change(now);
  };
  const colors = Array.from({ length: g.n }, (_, i) => (four && !spare.includes(i) ? 1 : 0));
  return (
    <DemoFrame>
      <Board>
        <GraphView g={g} colors={four ? colors : Array<number>(g.n).fill(-1)} height={360} radius={6.9} dimEdges={g.n > 30} label={`${plural(g.n, 'point')}, ${four ? `of which ${spare.length} can still be removed` : 'which three colors can now color'}`} onPick={(v) => g.n > 1 && change(without(g, v))} />
        <p className="text-xs opacity-80">{four ? 'Blue circles can go. Amber squares are needed: remove one and three colors are enough.' : 'Three colors are enough now.'}</p>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={!spare.length} onClick={trimAll}>Trim in a random order</ActionButton>
          <ActionButton disabled={!spare.length} onClick={() => change(without(g, spare[0]))}>Remove one spare point</ActionButton>
          <ActionButton disabled={!past.length} onClick={() => { setG(past[past.length - 1]); setPast(past.slice(0, -1)); }}>Undo</ActionButton>
          <ActionButton onClick={() => { setG(startGraph()); setPast([]); }}>Start again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={g.n} label="points left" alarming={!four} />
          <DemoStat value={spare.length} label="points that can still go" />
        </div>
        <DemoCallout tone={four ? undefined : 'rose'}>
          {!four
            ? <>Too many are gone. Three colors are enough for what is left. Press Undo until four are needed again.</>
            : spare.length
              ? <>Four colors are still needed. Press a point to remove it, or let the page try the points in a random order.</>
              : g.n === 7
                ? <>Down to the spindle. No unit-distance graph with fewer than seven points needs four colors.</>
                : <>Stuck at {g.n}. Every point left is needed, and yet seven points can do the job. The order you trim in decides where you end up, so start again and try another. The hunt for small five-color graphs has the same trouble, with hundreds of points.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
