'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { indexOfEdge, makeGraph, withEdge, withoutEdge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { gnp } from '@/lib/graph-theory/random';
import { isomorphism, symmetries } from '@/lib/graph-theory/same';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, big, letter, list, percent, piece, several, usePositions } from '../shared/kit';

const GRAPHS = {
  petersen: ['Petersen', P.petersen],
  cube: ['Cube', () => P.hypercube(3)],
  dodeca: ['Dodecahedron', P.dodecahedron],
  wells: ['Houses and wells', () => P.bipartite(3, 3)],
  frucht: ['Frucht’s graph', () => P.lcf([-5, -2, -4, 2, 5, -2, 2, 5, -2, -5, 4, 2], 1)],
  tree: ['A tree', () => ({ graph: makeGraph(10, [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [2, 7], [3, 8], [3, 9]]), at: [[0, 0], [0, -0.5], [0.5, 0.35], [-0.5, 0.35], [-0.3, -0.9], [0.3, -0.9], [0.95, 0.15], [0.7, 0.85], [-0.7, 0.85], [-0.95, 0.15]] as Pt[] })],
} as const;
type Name = keyof typeof GRAPHS;

/** Share of random graphs, with every edge there by the toss of a coin, that have no symmetry but standing still. */
export function rigidShare(n: number, trials: number, seed = 1): number {
  const rand = makeRandom(seed);
  let rigid = 0;
  for (let t = 0; t < trials; t++) {
    const g = makeGraph(n, gnp(n, 0.5, rand));
    if (symmetries(g).order === BigInt(1)) rigid++;
  }
  return rigid / trials;
}

export function Symmetries() {
  const [name, setName] = useState<Name | ''>('petersen');
  const [drawn, setDrawn] = useState<{ graph: Graph; at: readonly Pt[] }>(P.petersen);
  const { graph } = drawn;
  const { at, set, glide } = usePositions(drawn.at);
  /** seat[v] is the place where vertex v now sits. */
  const [seat, setSeat] = useState<readonly number[]>(() => drawn.at.map((_, i) => i));
  const [pins, setPins] = useState<readonly number[]>([]);
  const [tool, setTool] = useState<'pin' | 'draw'>('pin');
  const [last, setLast] = useState<{ to: readonly number[]; moved: number } | null>(null);
  const [n, setN] = useState(8);
  const [share, setShare] = useState<{ n: number; share: number } | null>(null);
  const rand = useRef(makeRandom(11));
  const { order, orbits } = useMemo(() => symmetries(graph, pins), [graph, pins]);
  const kinds = [...new Set(orbits)];
  const load = (d: { graph: Graph; at: readonly Pt[] }) => {
    setDrawn(d);
    set(d.at);
    setSeat(d.at.map((_, i) => i));
    setPins([]);
    setLast(null);
  };
  const edit = (a: number, b: number) => {
    // Edges are named by the vertices that sit there now, so put everybody back first.
    const k = indexOfEdge(graph, a, b);
    load({ graph: k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b), at: drawn.at });
    setName('');
  };
  const turn = () => {
    // Send a vertex to a random place it can go to, then settle the others: any symmetry at all.
    const free = Array.from({ length: graph.n }, (_, v) => v).filter((v) => !pins.includes(v));
    const mix = (l: number[]) => l.map((v) => [rand.current(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
    const [from, to] = [[...pins], [...pins]];
    for (const v of mix(free).slice(0, 3)) {
      if (from.includes(v)) continue;
      const spots = mix(free.filter((w) => !to.includes(w)));
      const w = spots.find((s) => isomorphism(graph, graph, [...from, v], [...to, s]) && !(from.length === pins.length && s === v && spots.some((o) => o !== v && isomorphism(graph, graph, [...from, v], [...to, o]))));
      if (w === undefined) continue;
      from.push(v);
      to.push(w);
    }
    const map = isomorphism(graph, graph, from, to);
    if (!map) return;
    const next = seat.map((s) => map[s]);
    setSeat(next);
    setLast({ to: map, moved: map.filter((w, v) => w !== v).length });
    glide(next.map((s) => drawn.at[s]), 1400);
  };
  const only = order === BigInt(1);
  const who = (v: number) => seat[v];
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at.length === graph.n ? at : drawn.at}
        onVertex={tool === 'pin' ? (v) => setPins(pins.includes(who(v)) ? pins.filter((p) => p !== who(v)) : [...pins, who(v)]) : undefined}
        onLink={tool === 'draw' ? edit : undefined}
        onEdge={tool === 'draw' ? (k) => edit(graph.edges[k][0], graph.edges[k][1]) : undefined}
        node={(v) => ({ r: 14, label: letter(v), fill: kinds.length > 8 ? '#94a3b8' : piece(kinds.indexOf(orbits[who(v)])), ring: pins.includes(who(v)) ? '#ffffff' : undefined })}
        edge={() => ({ width: 2.5 })}
        className="h-[360px] sm:h-[480px]"
        label="A graph and its symmetries."
      />
      <DemoControls>
        <OptionGroup aria-label="Graph" value={name as Name} onValueChange={(k) => (setName(k), load(GRAPHS[k][1]() as P.Drawn))} options={(Object.keys(GRAPHS) as Name[]).map((k) => ({ value: k, label: GRAPHS[k][0] }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={turn} disabled={only}>Another symmetry</ActionButton>
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'pin', label: 'Pin vertices' }, { value: 'draw', label: 'Change edges' }]} />
          <ActionButton onClick={() => load(drawn)} disabled={seat.every((s, i) => s === i) && !pins.length}>Put them back</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={big(order)} label={pins.length ? 'symmetries that keep the pins' : 'symmetries, with standing still'} />
          <DemoStat value={kinds.length} label={kinds.length === 1 ? 'kind of vertex' : 'kinds of vertices'} />
          <DemoStat value={last ? last.moved : '—'} label="vertices moved last time" />
        </div>
        <DemoCallout>
          {only
            ? pins.length ? 'With these pins in, nothing else can move.' : 'The only symmetry is to leave everything where it is. No two vertices play the same part.'
            : last
              ? `The letters changed places, and yet every edge lies where an edge lay before. ${last.moved < graph.n ? `${several(graph.n - last.moved, 'vertex', 'vertices')} stayed. ` : ''}Tap a vertex to pin it, and see how many symmetries are left.`
              : kinds.length === 1
                ? 'All vertices have one colour, because each can be carried to every other. From inside the graph no vertex differs from the rest.'
                : `Vertices of one colour can be carried to one another. ${kinds.length <= 4 ? `Here the kinds have ${list(kinds.map((k) => orbits.filter((o) => o === k).length))} members. ` : ''}Press the button and watch the letters.`}
        </DemoCallout>
        <LabeledSlider label="Vertices of a random graph" value={n} displayValue={String(n)} min={3} max={12} step={1} onValueChange={(v) => (setN(v), setShare(null))} />
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={() => setShare({ n, share: rigidShare(n, 300, n) })} disabled={!!share}>Draw three hundred by chance</ActionButton>
          <p className="text-sm text-muted-foreground" aria-live="polite">{share ? `${percent(share.share, 0)} of them had no symmetry at all.` : 'How many of them have any symmetry?'}</p>
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
