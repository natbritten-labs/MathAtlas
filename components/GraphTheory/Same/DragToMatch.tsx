'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { degrees, girth, makeGraph, neighbours, type Graph, type Pt } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { isomorphism } from '@/lib/graph-theory/same';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard, type Pen } from '../shared/GraphBoard';
import { DemoCallout, INK, disc, label, line, several, usePositions } from '../shared/kit';

interface Pair { first: P.Drawn; second: P.Drawn }
/** The Petersen graph with a vertex in the middle and the other nine round a ring. */
const petersenRound = (): P.Drawn => ({
  graph: makeGraph(10, [...P.cycle(9).graph.edges, [9, 0], [9, 3], [9, 6], [1, 5], [2, 7], [4, 8]]),
  at: [...P.ring(9, 0.88), [0, 0]],
});
const prism = (): P.Drawn => ({ graph: P.petersenLike(3, 1).graph, at: [...P.ring(3, 0.92), ...P.ring(3, 0.4)] });
/** Two rows of four, each joined to all in the other row but the one opposite: a cube in disguise. */
const cubeRows = (): P.Drawn => ({ graph: makeGraph(8, Array.from({ length: 16 }, (_, i) => [Math.floor(i / 4), 4 + (i % 4)]).filter(([a, b]) => b - 4 !== a)), at: [...P.row(4, -0.75, 0.9), ...P.row(4, 0.75, 0.9)] });
export const PAIRS: Record<string, { name: string; make: () => Pair }> = {
  petersen: { name: 'Petersen twice?', make: () => ({ first: P.petersen(), second: petersenRound() }) },
  cube: { name: 'Eight and twelve', make: () => ({ first: P.hypercube(3), second: cubeRows() }) },
  prism: { name: 'Six and nine', make: () => ({ first: { ...P.bipartite(3, 3), at: P.ring(6, 0.88).map((_, i, r) => r[i < 3 ? 2 * i : 2 * (i - 3) + 1]) }, second: prism() }) },
  ladder: { name: 'Eight, three each', make: () => ({ first: P.circulant(8, [1, 4]), second: { graph: P.hypercube(3).graph, at: P.hypercube(3).at } }) },
};
export function chancePair(seed: number): Pair {
  const rand = makeRandom(seed);
  const n = 8;
  const pairs = [...P.cycle(n).graph.edges, ...Array.from({ length: 4 }, () => [Math.floor(n * rand()), Math.floor(n * rand())])];
  const order = Array.from({ length: n }, (_, i) => i).sort(() => rand() - 0.5);
  return {
    first: { graph: makeGraph(n, pairs), at: P.ring(n, 0.88) },
    second: { graph: makeGraph(n, pairs.map(([a, b]) => [order[a], order[b]])), at: P.ring(n, 0.88) },
  };
}
const halves = (p: Pair) => ({ start: p.first.at.map(([x, y]): Pt => [-0.55 + 0.45 * x, y]), goal: p.second.at.map(([x, y]): Pt => [0.55 + 0.45 * x, y]) });

/** Something that can be counted and comes out differently, for graphs that are not the same. */
export function difference(g: Graph, h: Graph): string {
  if (g.edges.length !== h.edges.length) return `One has ${g.edges.length} edges and the other ${h.edges.length}.`;
  const list = (x: Graph) => degrees(x).sort((a, b) => a - b).join(', ');
  if (list(g) !== list(h)) return `The numbers of neighbours differ: ${list(g)} against ${list(h)}.`;
  const loops = (x: Graph, k: number) => {
    // Closed walks of k steps are the same in number for equal graphs, and for short k they count short cycles.
    const adj = neighbours(x);
    let total = 0;
    for (let s = 0; s < x.n; s++) {
      let now = new Array<number>(x.n).fill(0);
      now[s] = 1;
      for (let i = 0; i < k; i++) now = adj.map((r) => r.reduce((t, w) => t + now[w], 0));
      total += now[s];
    }
    return total;
  };
  const [a, b] = [loops(g, 3) / 6, loops(h, 3) / 6];
  if (a !== b) return `One has ${several(a, 'triangle', 'triangles')} and the other ${b || 'none'}.`;
  if (girth(g) !== girth(h)) return `The shortest cycle has ${girth(g)} edges in the one and ${girth(h)} in the other.`;
  if (loops(g, 4) !== loops(h, 4)) return 'They have different numbers of cycles with four edges.';
  for (let k = 5; k <= 8; k++) if (loops(g, k) !== loops(h, k)) return `They have different numbers of closed walks with ${k} steps.`;
  return 'The computer has tried every way of matching them, and none works.';
}

export function DragToMatch() {
  const [name, setName] = useState('petersen');
  const [seed, setSeed] = useState(1);
  const [pair, setPair] = useState<Pair>(() => PAIRS.petersen.make());
  const { start, goal } = useMemo(() => halves(pair), [pair]);
  const { at, set, move, glide } = usePositions(start);
  const [on, setOn] = useState<readonly number[]>(() => start.map(() => -1));
  const [asked, setAsked] = useState(false);
  const [g, h] = [pair.first.graph, pair.second.graph];
  const map = useMemo(() => isomorphism(g, h), [g, h]);
  const load = (p: Pair) => {
    setPair(p);
    set(halves(p).start);
    setOn(p.first.at.map(() => -1));
    setAsked(false);
  };
  const has = useMemo(() => new Set(h.edges.flatMap(([a, b]) => [`${a},${b}`, `${b},${a}`])), [h]);
  const fits = g.edges.map(([a, b]) => (on[a] < 0 || on[b] < 0 ? 0 : has.has(`${on[a]},${on[b]}`) ? 1 : -1));
  const placed = on.filter((x) => x >= 0).length;
  const good = fits.filter((f) => f > 0).length;
  const done = placed === g.n && good === g.edges.length;
  const drop = (v: number) => {
    const d = goal.map(([x, y]) => Math.hypot(x - at[v][0], y - at[v][1]));
    const t = d.indexOf(Math.min(...d));
    if (d[t] > 0.13) return setOn(on.map((o, i) => (i === v ? -1 : o)));
    const other = on.indexOf(t);
    set(at.map((p, i) => (i === v ? goal[t] : i === other && other !== v ? start[i] : p)));
    setOn(on.map((o, i) => (i === v ? t : i === other ? -1 : o)));
  };
  const under = ({ ctx, x, y, width }: Pen) => {
    for (const [a, b] of h.edges) line(ctx, x(goal[a][0]), y(goal[a][1]), x(goal[b][0]), y(goal[b][1]), '#334155', 9);
    goal.forEach(([p, q]) => (disc(ctx, x(p), y(q), 16, '#334155'), disc(ctx, x(p), y(q), 12, INK.background)));
    label(ctx, 'drag these', x(-0.55), 13, INK.dim, 'center');
    label(ctx, 'onto these', Math.min(x(0.55), width - 40), 13, INK.dim, 'center');
  };
  return (
    <DemoFrame>
      <GraphBoard
        graph={g}
        at={at.length === g.n ? at : start}
        under={under}
        onMove={(v, p) => (move(v, p), on[v] >= 0 && setOn(on.map((o, i) => (i === v ? -1 : o))))}
        onDrop={drop}
        node={(v) => ({ r: 10, fill: on[v] >= 0 ? INK.pick : INK.node, label: String(v + 1) })}
        edge={(k) => (fits[k] > 0 ? { colour: INK.node, width: 4 } : fits[k] < 0 ? { colour: INK.warn, width: 4, dash: [8, 6] } : { width: 2 })}
        className="h-[360px] sm:h-[460px]"
        label="Two drawings. The vertices of the first can be dragged onto those of the second."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Pair of graphs" value={name} onValueChange={(k) => (setName(k), load(PAIRS[k].make()))} options={Object.keys(PAIRS).map((k) => ({ value: k, label: PAIRS[k].name }))} />
          <ActionButton onClick={() => (setSeed(seed + 1), setName(''), load(chancePair(seed + 1)))}>A pair by chance</ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setAsked(true)} disabled={asked || done}>Are they the same?</ActionButton>
          <ActionButton onClick={() => map && (setOn(map), setAsked(true), glide(map.map((t) => goal[t]), 1700))} disabled={!map || done}>Show how</ActionButton>
          <ActionButton onClick={() => (glide(start, 700), setOn(on.map(() => -1)))} disabled={!placed}>Put them back</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${placed} of ${g.n}`} label="vertices placed" />
          <DemoStat value={`${good} of ${g.edges.length}`} label="edges that fit" />
          <DemoStat value={fits.filter((f) => f < 0).length} label="edges where there should be none" alarming={fits.some((f) => f < 0)} />
        </div>
        <DemoCallout tone={asked && !map ? 'rose' : undefined}>
          {done
            ? 'Every edge lies on an edge. It is one graph, drawn twice.'
            : asked
              ? map ? 'They are the same graph. There is a way to put every vertex in its place.' : `They are different graphs. ${difference(g, h)}`
              : placed
                ? fits.some((f) => f < 0) ? 'A rose edge has no edge underneath. Move one of its ends elsewhere.' : 'So far everything fits. Teal edges lie on an edge of the second drawing.'
                : 'Drag each vertex of the first drawing onto one of the second. If all edges come to lie on edges, it is the same graph.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
