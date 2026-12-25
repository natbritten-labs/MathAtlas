'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import type { Edge } from '@/lib/graph-theory/graph';
import { distances, makeGraph, neighbours } from '@/lib/graph-theory/graph';
import { gnp, newcomers } from '@/lib/graph-theory/random';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { NetworkView, bytes, makeNet } from '../shared/NetworkView';
import { useLayout } from '../shared/useLayout';
import { DemoCallout, INK, count } from '../shared/kit';

type Kind = 'cloth' | 'tube' | 'ball' | 'tree' | 'hubs' | 'chance';

const cell = (w: number, h: number, wrapX: boolean, wrapY = false): Edge[] =>
  Array.from({ length: w * h }, (_, i): Edge[] => {
    const [x, y] = [i % w, Math.floor(i / w)];
    return [
      ...(x + 1 < w ? [[i, i + 1] as Edge] : wrapX ? [[i, i + 1 - w] as Edge] : []),
      ...(y + 1 < h ? [[i, i + w] as Edge] : wrapY ? [[i, x] as Edge] : []),
    ];
  }).flat();

/** A sphere as a sunflower of points, each joined to the nearest few. */
function ball(n: number): Edge[] {
  const p = Array.from({ length: n }, (_, i) => {
    const z = 1 - (2 * i + 1) / n;
    const r = Math.sqrt(1 - z * z);
    return [r * Math.cos(2.399963 * i), r * Math.sin(2.399963 * i), z];
  });
  const reach = Math.sqrt(4 * Math.PI / n) * 1.35;
  return p.flatMap((a, i) => p.flatMap((b, j): Edge[] => (j > i && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < reach ? [[i, j]] : [])));
}

const KINDS: Record<Kind, { name: string; n: number; make: () => Edge[]; say: string }> = {
  cloth: { name: 'Cloth', n: 2500, make: () => cell(50, 50, false), say: 'A square cloth of 50 by 50 threads. No position was ever given: the corners are corners because they have only two links.' },
  tube: { name: 'Tube', n: 2400, make: () => cell(80, 30, true), say: 'The same threads, with one pair of sides joined. The picture is a tube seen from its end, since the page has no room for a third dimension.' },
  ball: { name: 'Ball', n: 1500, make: () => ball(1500), say: 'Points on a sphere, each linked to the ones near it. Flattened on the page it folds into a disc with a front and a back.' },
  tree: { name: 'Tree', n: 3000, make: () => Array.from({ length: 2999 }, (_, i): Edge => [Math.floor(i / 2), i + 1]), say: 'Every vertex splits in two. The number of vertices doubles with each step from the middle, which is far more than a plane has room for, so the twigs crowd.' },
  hubs: { name: 'Hubs', n: 3000, make: () => newcomers(3000, 1, true, makeRandom(4)), say: 'Newcomers linked to whoever already had many links. A few hubs hold everything together, and they float to the middle of their followers.' },
  chance: { name: 'Pure chance', n: 2000, make: () => gnp(2000, 2.2 / 2000, makeRandom(11)), say: 'Links thrown at random. There is no shape to find: one large tangle, and crumbs that were linked to nothing much.' },
};

export function ShapeFromLinks() {
  const [kind, setKind] = useState<Kind>('cloth');
  const [seed, setSeed] = useState(1);
  const [from, setFrom] = useState(0);
  const [run, setRun] = useState(true);
  const { edges, net, adj } = useMemo(() => {
    const edges = KINDS[kind].make();
    const n = KINDS[kind].n;
    void seed;
    return { edges, net: makeNet(n, edges, { size: 2.4, edge: 'rgba(148, 163, 184, 0.45)' }), adj: neighbours(makeGraph(n, edges)) };
  }, [kind, seed]);
  const { tick, grab, stir } = useLayout(net, edges, seed);
  const far = useMemo(() => distances(adj, [Math.min(from, net.n - 1)]), [adj, from, net]);
  const furthest = far.reduce((a, b) => Math.max(a, b), 0);
  const reached = far.reduce((s, d) => s + (d >= 0 ? 1 : 0), 0);
  // Colour by steps from the chosen vertex, from amber through teal to violet.
  const version = useMemo(() => {
    const stops = [bytes(INK.pick), bytes(INK.node), bytes(INK.other), bytes('#a78bfa')];
    for (let v = 0; v < net.n; v++) {
      const t = far[v] < 0 ? -1 : (3 * far[v]) / Math.max(1, furthest);
      const k = Math.min(2, Math.floor(t));
      const c = t < 0 ? bytes('#64748b') : [0, 1, 2, 3].map((i) => stops[k][i] + (t - k) * (stops[k + 1][i] - stops[k][i]));
      net.colour.set(c, 4 * v);
      net.size[v] = far[v] === 0 ? 7 : 2.4;
    }
    return {};
  }, [net, far, furthest]);
  const read = useRef<HTMLSpanElement>(null);
  return (
    <DemoFrame>
      <NetworkView
        net={net}
        version={version}
        moving={run}
        fitKey={`${kind}${seed}`}
        onFrame={() => {
          const s = tick();
          if (read.current) read.current.textContent = s.ms < 0.05 ? '—' : `${s.ms.toFixed(1)} ms`;
          return s;
        }}
        onVertex={setFrom}
        onGrab={(v, to) => (grab(v, to), setRun(true))}
        className="h-[400px] sm:h-[560px]"
        label={`Network of ${net.n} vertices settling into shape.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Links" value={kind} onValueChange={(k) => (setKind(k), setFrom(0), setRun(true))} options={(Object.keys(KINDS) as Kind[]).map((k) => ({ value: k, label: KINDS[k].name }))} />
          <ActionButton onClick={() => (setSeed((s) => s + 1), setRun(true))}>Throw it down again</ActionButton>
          <ActionButton onClick={() => (stir(0.8), setRun(true))}>Shake</ActionButton>
          <ActionButton onClick={() => setRun(!run)}>{run ? 'Freeze' : 'Let it move'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(net.n)} label="vertices" />
          <DemoStat value={count(edges.length)} label="edges" />
          <DemoStat value={furthest} label="steps from the amber vertex to the furthest one" />
          <DemoStat value={<span ref={read}>—</span>} label="time for one round of forces" />
        </div>
        <DemoCallout>
          {KINDS[kind].say} Colours count steps from the large amber vertex. {reached < net.n ? `${count(net.n - reached)} grey vertices cannot be reached from it at all. ` : ''}Tap another vertex to count from there, or pull one and feel the rest follow.
        </DemoCallout>
        <DemoNote>Every vertex starts in a random place. Vertices push one another apart and edges pull like springs. The pushes are added up with a quadtree (Barnes and Hut, 1986), which treats a far-off crowd as one lump. At the start each vertex is also drawn to stand as far from 23 landmark vertices as the number of steps to them, or large sheets would stay crumpled.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
