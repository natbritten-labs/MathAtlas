'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bits, distances, makeGraph, neighbours, type Pt } from '@/lib/graph-theory/graph';
import { pursuit, treeOfBags, treewidth } from '@/lib/graph-theory/minors';
import * as P from '@/lib/graph-theory/presets';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, Key, Legend, letter, several } from '../shared/kit';

const tree = (): P.Drawn => ({
  graph: makeGraph(13, [[0, 1], [0, 2], [0, 3], [1, 4], [1, 5], [2, 6], [2, 7], [3, 8], [3, 9], [5, 10], [7, 11], [9, 12]]),
  at: [[0, 0], [-0.5, -0.35], [0.5, -0.35], [0, 0.5], [-0.95, -0.15], [-0.6, -0.85], [0.95, -0.15], [0.6, -0.85], [-0.45, 0.75], [0.45, 0.75], [-0.1, -0.9], [0.98, -0.7], [0.9, 0.6]],
});
const GRAPHS = {
  tree: ['A tree', tree],
  ring: ['A ring', () => P.cycle(9)],
  streets: ['Three by four streets', () => P.grid(4, 3)],
  cube: ['Cube', () => P.hypercube(3)],
  petersen: ['Petersen', P.petersen],
} as const;
type Name = keyof typeof GRAPHS;
const members = (set: number) => Array.from({ length: 31 }, (_, v) => v).filter((v) => (set >> v) & 1);
const setOf = (list: readonly number[]) => list.reduce((s, v) => s | (1 << v), 0);

/** Everything about a graph that the chase needs: the width, a tree of bags, and the places where nobody is caught. */
export function plan(name: Name) {
  const { graph, at }: P.Drawn = GRAPHS[name][1]();
  const { width, order } = treewidth(graph);
  const { bags, links } = treeOfBags(graph, order);
  const near = bags.map((_, i) => links.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])));
  return { graph, at, width, bags: bags.map(setOf), near };
}
type Plan = ReturnType<typeof plan>;

/** The next bag for cops who hold a whole bag: the neighbouring one that lies towards the robber. */
export function nextBag({ bags, near }: Plan, now: number, area: number): number {
  for (const first of near[now]) {
    let all = 0;
    const stack = [[first, now]];
    while (stack.length) {
      const [b, from] = stack.pop()!;
      all |= bags[b];
      for (const o of near[b]) if (o !== from) stack.push([o, b]);
    }
    if (all & area) return first;
  }
  return now;
}

export function CopsAndRobber() {
  const [name, setName] = useState<Name>('streets');
  const [cops, setCops] = useState(3);
  const world = useMemo(() => plan(name), [name]);
  const { graph, at, width } = world;
  const game = useMemo(() => pursuit(graph, cops), [graph, cops]);
  const adj = useMemo(() => neighbours(graph), [graph]);
  const all = (1 << graph.n) - 1;
  const [watched, setWatched] = useState(0);
  const [area, setArea] = useState((1 << 12) - 1);
  const [robber, setRobber] = useState(5);
  const [moves, setMoves] = useState(0);
  const [aim, setAim] = useState(-1);
  const [word, setWord] = useState('');
  const start = (k: Name, n: number) => {
    const g = GRAPHS[k][1]().graph.n;
    setName(k);
    setCops(n);
    setWatched(0);
    setArea((1 << g) - 1);
    setRobber(Math.floor(g / 2));
    setMoves(0);
    setAim(-1);
    setWord('');
  };
  const shift = (v: number, target = -1) => {
    if (!area) return;
    const next = watched ^ (1 << v);
    if (bits(next) > cops) return setWord(`All ${cops} cops are on the ground. Tap one to lift it off first.`);
    // The robber sees the helicopter coming and runs before it lands.
    const ways = game.flee(area, watched, next);
    const best = ways.filter((a) => game.safe(next, a)).sort((a, b) => bits(b) - bits(a))[0] ?? [...ways].sort((a, b) => bits(b) - bits(a))[0] ?? 0;
    setWatched(next);
    setArea(best);
    setMoves(moves + 1);
    setAim(target);
    setWord('');
    if (best) {
      const away = next ? distances(adj, members(next)) : null;
      setRobber(members(best).reduce((a, b) => ((away?.[b] ?? 0) > (away?.[a] ?? 0) ? b : a)));
    }
  };
  /** One move of the method that walks along the tree of bags. */
  const help = () => {
    let to = aim;
    if (to < 0) to = world.bags.reduce((b, s, i) => (bits(s & watched) > bits(world.bags[b] & watched) ? i : b), 0);
    if ((watched & world.bags[to]) === world.bags[to]) to = nextBag(world, to, area);
    const off = members(watched & ~world.bags[to])[0];
    const on = members(world.bags[to] & ~watched)[0];
    shift(off ?? on, to);
  };
  const enough = cops > width;
  const down = members(watched).length;
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at as Pt[]}
        onVertex={shift}
        node={(v) => {
          if ((watched >> v) & 1) return { r: 16, fill: INK.other, label: 'C', ring: '#ffffff' };
          if (area && v === robber) return { r: 15, fill: INK.warn, label: 'R', glow: 'rgba(251, 113, 133, 0.55)' };
          return { r: 11, fill: (area >> v) & 1 ? '#7f2f45' : '#334155', label: letter(v), ink: INK.text };
        }}
        edge={(k) => {
          const [a, b] = graph.edges[k];
          return (area >> a) & 1 && (area >> b) & 1 ? { colour: 'rgba(251, 113, 133, 0.6)', width: 4 } : { width: 2 };
        }}
        className="h-[340px] sm:h-[460px]"
        label="Cops and a robber on a graph."
      />
      <DemoControls>
        <OptionGroup aria-label="Graph" value={name} onValueChange={(k) => start(k, plan(k).width)} options={(Object.keys(GRAPHS) as Name[]).map((k) => ({ value: k, label: GRAPHS[k][0] }))} />
        <LabeledSlider label="Cops" value={cops} displayValue={String(cops)} min={1} max={6} step={1} onValueChange={(n) => start(name, n)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={help} disabled={!area || !enough}>Make a move for me</ActionButton>
          <ActionButton onClick={() => start(name, width + 1)} disabled={enough && !moves}>Play with enough cops</ActionButton>
          <ActionButton onClick={() => start(name, cops)} disabled={!moves}>Start again</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.other} dot>cop on the ground</Key>
          <Key colour={INK.warn} dot>robber</Key>
          <Key colour="#7f2f45" dot>within the robber’s reach</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${down} of ${cops}`} label="cops on the ground" />
          <DemoStat value={bits(area)} label="places the robber can reach" alarming={area === all && moves > 0} />
          <DemoStat value={moves} label={moves === 1 ? 'move' : 'moves'} />
        </div>
        <DemoCallout tone={word ? 'rose' : undefined}>
          {word
            || (!area
              ? `Caught, after ${several(moves, 'move', 'moves')}. The robber had nowhere left to run.`
              : !enough
                ? `Tap a vertex to land a cop there, and tap a cop to lift it off. ${moves > 7 ? `With ${several(cops, 'cop', 'cops')} this robber can stay free for ever. The computer has worked out a safe answer to every move. Add a cop.` : 'The robber sees every landing coming and runs first, as fast as you like, but never through a cop.'}`
                : `${several(cops, 'cop is', 'cops are')} enough here. ${moves ? 'Give up only ground that the robber can no longer reach.' : 'Tap vertices to land them. The robber sees every landing coming and runs first, but never through a cop.'}`)}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
