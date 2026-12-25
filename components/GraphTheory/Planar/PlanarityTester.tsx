'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { indexOfEdge, withEdge, withoutEdge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { crossings, flatDrawing, isPlanar, randomPlanar } from '@/lib/graph-theory/planarity';
import * as P from '@/lib/graph-theory/presets';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard, type Pen } from '../shared/GraphBoard';
import { DemoCallout, INK, disc, several, usePositions } from '../shared/kit';

/** A planar graph with its vertices put round a circle in an order that says nothing about it. */
export function tangle(n: number, seed: number): P.Drawn {
  const rand = makeRandom(seed);
  const graph = randomPlanar(n, Math.round(1.85 * n - 1), rand);
  const seats = P.ring(n, 0.9);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [seats[i], seats[j]] = [seats[j], seats[i]];
  }
  return { graph, at: seats };
}
const PRESETS = {
  tangle: 'A tangle',
  cube: 'Cube',
  wells: 'Three houses, three wells',
  petersen: 'Petersen',
  doubt: 'A hard case',
} as const;
type Preset = keyof typeof PRESETS;
const doubt = (): P.Drawn => P.lcf([4, -3, 3, -4], 3);

export function PlanarityTester() {
  const [preset, setPreset] = useState<Preset | ''>('tangle');
  const [n, setN] = useState(12);
  const [seed, setSeed] = useState(5);
  const first = useMemo(() => tangle(12, 5), []);
  const [graph, setGraph] = useState<Graph>(first.graph);
  const { at, set, move, glide } = usePositions(first.at);
  const [tool, setTool] = useState<'move' | 'draw'>('move');
  const [moves, setMoves] = useState(0);
  const [asked, setAsked] = useState(false);
  const [helped, setHelped] = useState(false);
  const bad = useMemo(() => crossings(graph, at), [graph, at]);
  const planar = useMemo(() => isPlanar(graph), [graph]);
  const crossed = useMemo(() => new Set(bad.flat()), [bad]);
  const busy = useMemo(() => {
    const m = new Array<number>(graph.n).fill(0);
    for (const k of crossed) for (const v of graph.edges[k]) m[v]++;
    return m;
  }, [crossed, graph]);
  const start = (d: P.Drawn) => (setGraph(d.graph), set(d.at), setMoves(0), setAsked(false), setHelped(false));
  const over = ({ ctx, x, y }: Pen) => {
    for (const [i, j] of bad) {
      const [[a, b], [c, d]] = [graph.edges[i], graph.edges[j]].map((e) => e.map((v) => at[v])) as [[Pt, Pt], [Pt, Pt]];
      const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
      if (Math.abs(den) < 1e-9) continue;
      const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den;
      if (t > 0 && t < 1) disc(ctx, x(a[0] + t * (b[0] - a[0])), y(a[1] + t * (b[1] - a[1])), 3, INK.warn);
    }
  };
  const edit = (a: number, b: number) => {
    const k = indexOfEdge(graph, a, b);
    setGraph(k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b));
    setPreset('');
    setAsked(false);
  };
  const done = bad.length === 0;
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at}
        onMove={tool === 'move' ? move : undefined}
        onDrop={() => setMoves((m) => m + 1)}
        onLink={tool === 'draw' ? edit : undefined}
        onEdge={tool === 'draw' ? (k) => edit(graph.edges[k][0], graph.edges[k][1]) : undefined}
        over={over}
        node={(v) => ({ r: 10, fill: done ? INK.node : busy[v] ? '#94a3b8' : INK.node, glow: done ? INK.nodeSoft : undefined })}
        edge={(k) => (crossed.has(k) ? { colour: 'rgba(251, 113, 133, 0.65)', width: 2 } : { colour: INK.node, width: 2.5 })}
        className="h-[400px] sm:h-[540px]"
        label="A graph to untangle."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Graph"
            value={preset as Preset}
            onValueChange={(k) => {
              setPreset(k);
              start(k === 'tangle' ? tangle(n, seed) : k === 'cube' ? { ...P.hypercube(3), at: P.ring(8, 0.9) } : k === 'wells' ? P.bipartite(3, 3) : k === 'petersen' ? P.petersen() : doubt());
            }}
            options={(Object.keys(PRESETS) as Preset[]).map((k) => ({ value: k, label: PRESETS[k] }))}
          />
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'move', label: 'Move' }, { value: 'draw', label: 'Change edges' }]} />
        </div>
        <LabeledSlider label="Vertices in the tangle" value={n} displayValue={String(n)} min={6} max={30} step={1} onValueChange={(v) => (setN(v), setPreset('tangle'), start(tangle(v, seed)))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (setSeed(seed + 1), setPreset('tangle'), start(tangle(n, seed + 1)))}>New tangle</ActionButton>
          <ActionButton
            disabled={done}
            onClick={() => {
              const flat = planar && flatDrawing(graph);
              setAsked(true);
              if (!flat) return;
              setHelped(true);
              glide(flat, 1800);
            }}
          >
            Untangle it for me
          </ActionButton>
          <ActionButton onClick={() => setAsked(true)} disabled={done || asked}>Can it be done?</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={bad.length} label={bad.length === 1 ? 'crossing' : 'crossings'} alarming={!done} />
          <DemoStat value={moves} label={moves === 1 ? 'move by you' : 'moves by you'} />
          <DemoStat value={asked || done ? (planar ? 'yes' : 'no') : '?'} label="can be drawn flat" alarming={asked && !planar} />
        </div>
        <DemoCallout>
          {done
            ? helped ? 'No two edges cross. The computer found this arrangement by building the drawing up one path at a time and then letting springs pull it open.' : `No crossings left, after ${several(moves, 'move', 'moves')}. The graph is planar, and you have just proved it.`
            : asked
              ? planar ? 'It can be done. Every crossing can go if the vertices are put in the right places.' : 'No arrangement will do. The computer has checked this exactly, and the next demo shows what gets in the way.'
              : `Drag the vertices until no edges cross. Rose edges cross something, ${crossed.size === graph.edges.length ? 'and at present that is all of them' : 'teal ones are clear'}.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
