'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { components, indexOfEdge, makeGraph, type Edge } from '@/lib/graph-theory/graph';
import { separate } from '@/lib/graph-theory/flow';
import * as P from '@/lib/graph-theory/presets';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, letter, list, piece, several, usePositions } from '../shared/kit';

const CITIES: P.Drawn = {
  // Three close-knit quarters with a few links between them.
  graph: makeGraph(16, [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4], [0, 4], [3, 5], [4, 6], [2, 15], [5, 6], [5, 7], [6, 7], [6, 8], [7, 8], [7, 9], [8, 9], [5, 9], [15, 6], [9, 10], [8, 11], [10, 11], [10, 12], [11, 12], [11, 13], [12, 13], [12, 14], [13, 14], [10, 14]]),
  at: [[-0.95, -0.25], [-0.8, -0.72], [-0.68, 0.12], [-0.5, -0.5], [-0.78, 0.6], [-0.16, -0.72], [-0.12, 0.25], [0.1, -0.2], [0.2, 0.6], [0.36, -0.62], [0.62, -0.75], [0.56, 0.5], [0.78, -0.12], [0.88, 0.7], [0.97, -0.5], [-0.38, 0.75]],
};
const GRAPHS = {
  quarters: { name: 'Three quarters', make: () => CITIES, ends: [0, 13] },
  grid: { name: 'Streets', make: () => P.grid(6, 4), ends: [0, 23] },
  cube: { name: 'Four-dimensional cube', make: () => P.hypercube(4), ends: [0, 15] },
  petersen: { name: 'Petersen', make: P.petersen, ends: [0, 7] },
} as const;
type Name = keyof typeof GRAPHS;

export function ConnectedComponentsDemo() {
  const [name, setName] = useState<Name>('quarters');
  const [graph, setGraph] = useState(() => CITIES.graph);
  const { at, set, move } = usePositions(CITIES.at);
  const [ends, setEnds] = useState<readonly number[]>(GRAPHS.quarters.ends);
  const [by, setBy] = useState<'edges' | 'vertices'>('edges');
  const [cutE, setCutE] = useState<ReadonlySet<number>>(new Set());
  const [cutV, setCutV] = useState<ReadonlySet<number>>(new Set());
  const [shown, setShown] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [s, t] = ends;
  const best = useMemo(() => separate(graph, s, t, by), [graph, s, t, by]);
  const joined = indexOfEdge(graph, s, t) >= 0;
  const left = useMemo(() => {
    const edges = graph.edges.filter(([a, b], k) => !cutE.has(k) && !cutV.has(a) && !cutV.has(b)) as Edge[];
    return components({ n: graph.n, edges });
  }, [graph, cutE, cutV]);
  const gone = by === 'edges' ? cutE.size : cutV.size;
  const parted = left.of[s] !== left.of[t];
  const clear = () => (setCutE(new Set()), setCutV(new Set()));
  const choose = (k: Name) => {
    const d = GRAPHS[k].make();
    setName(k);
    setGraph(d.graph);
    set(d.at);
    setEnds(GRAPHS[k].ends);
    clear();
    setShown(false);
  };
  const toggle = (from: ReadonlySet<number>, v: number) => {
    const out = new Set(from);
    if (!out.delete(v)) out.add(v);
    return out;
  };
  const route = new Map<number, number>();
  if (shown) best.routes.forEach((r, i) => r.slice(1).forEach((v, j) => route.set(indexOfEdge(graph, r[j], v), i)));
  const touched = shown ? new Map(best.routes.flatMap((r, i) => r.slice(1, -1).map((v) => [v, i] as const))) : new Map<number, number>();
  const word = by === 'edges' ? 'edge' : 'vertex';
  const plural = by === 'edges' ? 'edges' : 'vertices';
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at}
        onMove={move}
        onVertex={(v) => {
          if (choosing) {
            if (v !== t) setEnds([t, v]);
            clear();
          } else if (by === 'vertices' && v !== s && v !== t) setCutV(toggle(cutV, v));
        }}
        onEdge={by === 'edges' && !choosing ? (k) => setCutE(toggle(cutE, k)) : undefined}
        node={(v) =>
          v === s || v === t
            ? { fill: INK.pick, r: 15, label: v === s ? 'S' : 'T' }
            : cutV.has(v)
              ? { fill: INK.background, ring: INK.warn, label: '×', ink: INK.warn }
              : { label: letter(v), fill: touched.has(v) && by === 'vertices' ? piece([0, 2, 4, 5, 6, 7][touched.get(v)! % 6]) : left.of[v] === left.of[s] ? INK.node : left.of[v] === left.of[t] ? INK.other : '#64748b' }
        }
        edge={(k) => {
          const [a, b] = graph.edges[k];
          if (cutE.has(k)) return { colour: INK.warn, width: 2.5, cut: 0.5, dash: [4, 6] };
          if (cutV.has(a) || cutV.has(b)) return { colour: INK.faint, dash: [2, 6] };
          return route.has(k) ? { colour: piece([0, 2, 4, 5, 6, 7][route.get(k)! % 6]), width: 5 } : {};
        }}
        label="A network with two marked ends, S and T."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Network" value={name} onValueChange={choose} options={(Object.keys(GRAPHS) as Name[]).map((k) => ({ value: k, label: GRAPHS[k].name }))} />
          <OptionGroup aria-label="Take away" value={by} onValueChange={(v) => (setBy(v), clear())} options={[{ value: 'edges', label: 'Cut edges' }, { value: 'vertices', label: 'Remove vertices' }]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={choosing} onPressedChange={setChoosing}>Move S and T</ToggleButton>
          <ToggleButton pressed={shown} onPressedChange={setShown}>Show separate routes</ToggleButton>
          <ActionButton onClick={clear} disabled={!gone}>Mend everything</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={gone} label={`${gone === 1 ? word : plural} you have taken`} alarming={parted} />
          <DemoStat value={left.count - cutV.size} label={left.count - cutV.size === 1 ? 'piece' : 'pieces'} />
          <DemoStat value={shown || parted ? best.count : '?'} label="routes that share nothing" />
        </div>
        <DemoCallout>
          {choosing
            ? 'Tap a vertex: T moves there, and S takes the place T had.'
            : by === 'vertices' && joined
              ? 'S and T are neighbours, so no removal of other vertices can part them. Move one of them, or cut edges instead.'
              : parted
                ? gone === best.count
                  ? `Parted, with ${several(gone, word, plural)}. Nobody can do it with fewer: ${best.count === 1 ? 'there is a route from S to T, and it must be blocked' : `there are ${best.count} routes from S to T that share no ${word}, and each must be blocked`}.`
                  : `S and T are parted, and you took ${several(gone, word, plural)}. It can be done with ${best.count}. Mend something and look for the narrow place.`
                : `${gone ? `${several(gone, word, plural)} gone, and S can still reach T.` : `Tap ${plural} to take them away until S and T are parted.`} ${shown ? `The coloured routes share no ${word}, so at least ${several(best.count, word, plural)} must go.` : 'How few will do?'}`}
        </DemoCallout>
        {parted && gone === best.count && !(by === 'vertices' && joined) && <p className="sr-only">Least cut found: {list(by === 'edges' ? [...cutE].map((k) => graph.edges[k].map(letter).join('')) : [...cutV].map(letter))}.</p>}
      </DemoControls>
    </DemoFrame>
  );
}
