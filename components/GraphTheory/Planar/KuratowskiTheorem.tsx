'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { indexOfEdge, makeGraph, neighbours, withEdge, withoutEdge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { crossings, flatDrawing, kuratowski } from '@/lib/graph-theory/planarity';
import * as P from '@/lib/graph-theory/presets';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, letter, list, several, usePositions } from '../shared/kit';

const PRESETS = {
  petersen: ['Petersen', P.petersen],
  tesseract: ['Four-dimensional cube', () => P.hypercube(4)],
  heawood: ['Heawood', () => P.lcf([5, -5], 7)],
  sparse: ['By chance', () => chance(1)],
} as const;
type Preset = keyof typeof PRESETS;

/** A sparse random graph that cannot be drawn flat. */
export function chance(seed: number): P.Drawn {
  const rand = makeRandom(100 + seed);
  for (;;) {
    const pairs = [...P.cycle(13).graph.edges, ...Array.from({ length: 7 }, () => [Math.floor(13 * rand()), Math.floor(13 * rand())])];
    const graph = makeGraph(13, pairs);
    if (kuratowski(graph)) return { graph, at: P.ring(13, 0.9) };
  }
}

/** Where to put the vertices so that the forbidden graph inside is plain to see: its corners in their usual places, the rest strung along its edges or set aside. */
export function lineUp(g: Graph, found: NonNullable<ReturnType<typeof kuratowski>>): { at: Pt[]; ways: number[][]; sides: number[][] } {
  const adj = neighbours(makeGraph(g.n, found.edges.map((k) => g.edges[k])));
  const corner = new Set(found.corners);
  const ways: number[][] = [];
  for (const c of found.corners) {
    for (const w of adj[c]) {
      const way = [c, w];
      while (!corner.has(way[way.length - 1])) way.push(adj[way[way.length - 1]].find((v) => v !== way[way.length - 2])!);
      if (c < way[way.length - 1]) ways.push(way);
    }
  }
  const at: Pt[] = Array.from({ length: g.n }, () => [0, 0]);
  let sides: number[][] = [];
  if (found.kind === 'K5') found.corners.forEach((c, i) => (at[c] = P.ring(5, 0.9)[i]));
  else {
    const far = ways.filter((w) => w.includes(found.corners[0]) && (w[0] === found.corners[0] || w[w.length - 1] === found.corners[0])).map((w) => (w[0] === found.corners[0] ? w[w.length - 1] : w[0]));
    sides = [found.corners.filter((c) => !far.includes(c)), far];
    sides.forEach((s, k) => s.forEach((c, i) => (at[c] = [-0.8 + 0.8 * i, k ? 0.78 : -0.78])));
  }
  const used = new Set(ways.flat());
  for (const w of ways) w.slice(1, -1).forEach((v, i) => {
    const t = (i + 1) / (w.length - 1);
    // Nudged off the middle, where several of the long edges meet.
    const s = w.length === 3 ? 0.36 : t;
    const [p, q] = [at[w[0]], at[w[w.length - 1]]];
    at[v] = [p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])];
  });
  const aside = Array.from({ length: g.n }, (_, v) => v).filter((v) => !used.has(v));
  aside.forEach((v, i) => (at[v] = [1.02, -0.9 + (1.8 * (i + 0.5)) / aside.length]));
  return { at, ways, sides };
}

export function KuratowskiTheorem() {
  const [preset, setPreset] = useState<Preset | ''>('petersen');
  const [graph, setGraph] = useState<Graph>(() => P.petersen().graph);
  const { at, set, move, glide } = usePositions(() => P.petersen().at);
  const [seed, setSeed] = useState(1);
  const [shown, setShown] = useState(false);
  const [tool, setTool] = useState<'cut' | 'draw' | 'move'>('cut');
  const [gone, setGone] = useState(0);
  const found = useMemo(() => kuratowski(graph), [graph]);
  const plan = useMemo(() => found && lineUp(graph, found), [graph, found]);
  const start = (d: P.Drawn) => (setGraph(d.graph), set(d.at), setShown(false), setGone(0));
  const lit = new Set(shown ? found?.edges : []);
  const wayOf = new Set(plan?.ways.flat());
  const flip = (a: number, b: number) => {
    const k = indexOfEdge(graph, a, b);
    setGraph(k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b));
    setGone(k >= 0 ? gone + 1 : gone);
    setPreset('');
  };
  const flat = !found;
  const neat = flat && crossings(graph, at).length === 0;
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at}
        onMove={tool === 'move' ? move : undefined}
        onLink={tool === 'draw' ? flip : undefined}
        onEdge={tool === 'cut' ? (k) => flip(graph.edges[k][0], graph.edges[k][1]) : undefined}
        node={(v) => {
          if (!shown || !found) return { label: letter(v), fill: flat ? INK.node : '#94a3b8' };
          const i = found.corners.indexOf(v);
          if (i < 0) return { label: letter(v), r: 9, fill: wayOf.has(v) ? '#94a3b8' : '#334155', ink: wayOf.has(v) ? undefined : INK.dim };
          return { label: letter(v), r: 14, fill: plan!.sides[1]?.includes(v) ? INK.other : INK.pick };
        }}
        edge={(k) => (lit.has(k) ? { colour: INK.pick, width: 5 } : shown && found ? { colour: 'rgba(148, 163, 184, 0.2)', width: 1.5 } : { width: 2.5, colour: flat ? INK.node : undefined })}
        className="h-[380px] sm:h-[500px]"
        label="A graph, and the part of it that cannot be drawn flat."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Graph" value={preset as Preset} onValueChange={(k) => (setPreset(k), start(k === 'sparse' ? chance(seed) : PRESETS[k][1]()))} options={(Object.keys(PRESETS) as Preset[]).map((k) => ({ value: k, label: PRESETS[k][0] }))} />
          <ActionButton onClick={() => (setSeed(seed + 1), setPreset('sparse'), start(chance(seed + 1)))}>Another by chance</ActionButton>
        </div>
        <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'cut', label: 'Cut edges' }, { value: 'draw', label: 'Draw edges' }, { value: 'move', label: 'Move' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setShown(!shown)} disabled={flat}>{shown && !flat ? 'Hide the culprit' : 'Show the culprit'}</ActionButton>
          <ActionButton onClick={() => plan && (setShown(true), glide(plan.at, 1600))} disabled={flat}>Line it up</ActionButton>
          <ActionButton onClick={() => { const d = flatDrawing(graph); if (d) glide(d, 1600); }} disabled={!flat || neat}>Draw it flat</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={flat ? 'yes' : 'no'} label="can be drawn flat" alarming={!flat} />
          <DemoStat value={found && shown ? <>K<sub>{found.kind.slice(1)}</sub></> : flat ? 'none' : '?'} label="hidden inside" />
          <DemoStat value={gone} label={gone === 1 ? 'edge cut' : 'edges cut'} />
        </div>
        <DemoCallout>
          {flat
            ? `Now it can be drawn flat${gone ? `, after ${several(gone, 'cut', 'cuts')}` : ''}. ${neat ? 'Here is a drawing with no crossings.' : 'Press the button and see.'}`
            : !shown
              ? 'This graph cannot be drawn without crossings. Something inside it is to blame. Look for it, or have it shown.'
              : found!.kind === 'K5'
                ? `Five corners, ${list(found!.corners.map(letter))}, and a route between every two of them. No two routes share anything but a corner. That is K5 with vertices strung along its edges.`
                : `Three amber corners, ${list(plan!.sides[0].map(letter))}, each with a route to all three blue ones, ${list(plan!.sides[1].map(letter))}. No two routes share anything but a corner. Three houses and three wells again.`}
          {!flat && shown ? ' Cut any amber edge and this culprit is gone, though another may be waiting.' : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
