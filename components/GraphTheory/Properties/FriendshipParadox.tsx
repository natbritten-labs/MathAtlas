'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { degrees, indexOfEdge, makeGraph, neighbours, withEdge, withoutEdge, type Edge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { ForceLayout } from '@/lib/graph-theory/layout';
import { newcomers, smallWorld } from '@/lib/graph-theory/random';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, Key, Legend, chart, disc, line, useCanvas, usePositions } from '../shared/kit';

type Kind = 'hubs' | 'class' | 'ring' | 'star';
const N = 30;

function arrange(n: number, edges: readonly Edge[], seed: number): Pt[] {
  const l = new ForceLayout(n, edges, makeRandom(seed));
  for (let k = 0; k < 500 && l.heat > 0.01; k++) l.step();
  const [x0, x1] = [Math.min(...l.x), Math.max(...l.x)];
  const [y0, y1] = [Math.min(...l.y), Math.max(...l.y)];
  return Array.from({ length: n }, (_, v) => [(1.84 * (l.x[v] - x0)) / (x1 - x0 || 1) - 0.92, (1.8 * (l.y[v] - y0)) / (y1 - y0 || 1) - 0.9]);
}
function build(kind: Kind, seed: number): Graph {
  const rand = makeRandom(seed);
  if (kind === 'hubs') return makeGraph(N, newcomers(N, 2, true, rand));
  if (kind === 'ring') return smallWorld(N, 2, 0, rand);
  if (kind === 'star') return makeGraph(N, Array.from({ length: N - 1 }, (_, i) => [0, i + 1]));
  return makeGraph(N, Array.from({ length: 75 }, () => [Math.floor(rand() * N), Math.floor(rand() * N)]));
}

/** For each person, the mean number of friends that their friends have; for somebody with none, null. */
export const friendsOf = (g: Graph) => {
  const [d, adj] = [degrees(g), neighbours(g)];
  return adj.map((own) => (own.length ? own.reduce((s, w) => s + d[w], 0) / own.length : null));
};

export function FriendshipParadox() {
  const [kind, setKind] = useState<Kind>('hubs');
  const [seed, setSeed] = useState(5);
  const [graph, setGraph] = useState(() => build('hubs', 5));
  const { at, set, glide, move } = usePositions(() => arrange(N, build('hubs', 5).edges, 5));
  const [who, setWho] = useState(12);
  const [drawing, setDrawing] = useState(false);
  const d = useMemo(() => degrees(graph), [graph]);
  const theirs = useMemo(() => friendsOf(graph), [graph]);
  const adj = useMemo(() => neighbours(graph), [graph]);
  const fresh = (k: Kind, s: number) => {
    const g = build(k, s);
    setKind(k);
    setSeed(s);
    setGraph(g);
    set(arrange(N, g.edges, s));
  };
  const known = theirs.filter((v) => v !== null).length;
  const fewer = theirs.filter((v, i) => v !== null && v > d[i] + 1e-9).length;
  const more = theirs.filter((v, i) => v !== null && v < d[i] - 1e-9).length;
  const mean = d.reduce((a, b) => a + b, 0) / N;
  const named = d.reduce((s, v) => s + v * v, 0) / Math.max(1, d.reduce((a, b) => a + b, 0));
  const most = Math.max(4, ...d, ...theirs.map((v) => v ?? 0));
  const colour = (v: number) => (theirs[v] === null ? '#64748b' : theirs[v]! > d[v] + 1e-9 ? INK.pick : theirs[v]! < d[v] - 1e-9 ? INK.other : INK.exact);

  const canvas = useCanvas((ctx, w, h) => {
    const p = chart(ctx, w, h, { x: [0, most * 1.06], y: [0, most * 1.06], xName: 'own number of friends', yName: 'mean number of friends of their friends' });
    line(ctx, p.x(0), p.y(0), p.x(most), p.y(most), INK.axis, 1.5, [5, 5]);
    theirs.forEach((v, i) => v !== null && i !== who && disc(ctx, p.x(d[i]), p.y(v), 5, colour(i)));
    if (theirs[who] !== null) {
      disc(ctx, p.x(d[who]), p.y(theirs[who]!), 9, '#ffffff');
      disc(ctx, p.x(d[who]), p.y(theirs[who]!), 6.5, colour(who));
    }
  }, [theirs, d, who, most]);
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr]">
        <GraphBoard
          graph={graph}
          at={at}
          onMove={drawing ? undefined : move}
          onVertex={setWho}
          onLink={drawing ? (a, b) => setGraph((g) => (indexOfEdge(g, a, b) >= 0 ? withoutEdge(g, indexOfEdge(g, a, b)) : withEdge(g, a, b))) : undefined}
          node={(v) => ({ fill: colour(v), r: 6 + Math.sqrt(8 * d[v]), label: String(d[v]), ring: v === who ? '#ffffff' : adj[who].includes(v) ? INK.node : undefined })}
          edge={(k) => (graph.edges[k].includes(who) ? { colour: INK.node, width: 3 } : { width: 1.3 })}
          className="h-[360px] sm:h-[460px]"
          label="Thirty people and their friendships."
        />
        <canvas ref={canvas} role="img" aria-label="Each person’s number of friends against the mean of their friends’ numbers." className="block h-[300px] w-full sm:h-[460px]" style={{ background: INK.background }} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Network" value={kind} onValueChange={(k) => fresh(k, seed)} options={[{ value: 'hubs', label: 'A few hubs' }, { value: 'class', label: 'By chance' }, { value: 'star', label: 'One celebrity' }, { value: 'ring', label: 'Everyone alike' }]} />
          <OptionGroup aria-label="Tool" value={drawing ? 'draw' : 'move'} onValueChange={(v) => setDrawing(v === 'draw')} options={[{ value: 'move', label: 'Look' }, { value: 'draw', label: 'Make and break friendships' }]} />
          <ActionButton onClick={() => fresh(kind, seed + 1)}>Other people</ActionButton>
          <ActionButton onClick={() => glide(arrange(N, graph.edges, seed))}>Arrange</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.pick} dot>has fewer friends than their friends do on average</Key>
          <Key colour={INK.other} dot>has more</Key>
          <Key colour={INK.exact} dot>just as many</Key>
        </Legend>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fewer} of ${known}`} label="have fewer friends than their friends do" />
          <DemoStat value={mean.toFixed(2)} label="friends, for a person picked at random" />
          <DemoStat value={graph.edges.length ? named.toFixed(2) : '—'} label="friends, for a friend picked at random" />
        </div>
        <DemoCallout>
          {theirs[who] === null
            ? 'The person you chose has no friends here, so there is nothing to compare.'
            : `The person ringed in white has ${d[who]} ${d[who] === 1 ? 'friend' : 'friends'}, and those have ${theirs[who]!.toFixed(1)} each on average.`}{' '}
          {!graph.edges.length
            ? 'Nobody has a friend yet. Draw some friendships, or choose another network.'
            : fewer === 0 && more === 0
            ? 'Everyone here is level with their friends. That is the only way to avoid the effect: within each piece of the network, everyone must have the same number.'
            : fewer > more
              ? `${fewer} people are outdone by their friends and only ${more} ${more === 1 ? 'outdoes' : 'outdo'} them, though it is all one set of friendships.`
              : `Here ${more} people outdo their friends and ${fewer} are outdone. The rule about the averages holds even so: the last number is never less than the one before it.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
