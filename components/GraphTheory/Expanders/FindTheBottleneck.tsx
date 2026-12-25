'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { indexOfEdge, isConnected, makeGraph, withEdge, withoutEdge, type Pt } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { conductance, normalisedSpectrum, sweepCut, worstBottleneck } from '@/lib/graph-theory/walks';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, Key, Legend, letter, several, useCanvas, usePositions } from '../shared/kit';

const towns = (): P.Drawn => {
  const ring = P.ring(7, 0.62);
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0], [0, 3], [1, 5], [2, 6], [0, 4]];
  return {
    graph: makeGraph(14, [...pairs, ...pairs.map(([a, b]) => [a + 7, b + 7]), [2, 12], [3, 11]]),
    at: [...ring.map(([x, y]): Pt => [-0.52 + 0.62 * x, 1.2 * y]), ...ring.map(([x, y]): Pt => [0.52 + 0.62 * x, 1.2 * y])],
  };
};
const PRESETS = {
  towns: ['Two towns', towns],
  net: ['Net', () => P.grid(4, 4)],
  string: ['String', () => ({ ...P.grid(7, 2), at: P.grid(7, 2).at.map(([x, y]): Pt => [x, 0.4 * y]) })],
  petersen: ['Petersen', P.petersen],
  heawood: ['Heawood', () => P.lcf([5, -5], 7)],
} as const;
type Preset = keyof typeof PRESETS;

export function FindTheBottleneck() {
  const [preset, setPreset] = useState<Preset | ''>('towns');
  const [graph, setGraph] = useState(() => towns().graph);
  const { at, set, move } = usePositions(() => towns().at);
  const [inside, setInside] = useState<readonly boolean[]>(() => towns().at.map((_, v) => [0, 1, 6].includes(v)));
  const [best, setBest] = useState(1);
  const [tool, setTool] = useState<'side' | 'draw'>('side');
  const { leaving, ratio } = conductance(graph, inside);
  const worst = useMemo(() => worstBottleneck(graph), [graph]);
  const swept = useMemo(() => sweepCut(graph), [graph]);
  const gap = useMemo(() => Math.max(0, normalisedSpectrum(graph).values[1]), [graph]);
  const whole = isConnected(graph);
  const mark = (next: readonly boolean[]) => {
    setInside(next);
    setBest((b) => Math.min(b, conductance(graph, next).ratio));
  };
  const load = (k: Preset) => {
    const d = PRESETS[k][1]() as P.Drawn;
    setPreset(k);
    setGraph(d.graph);
    set(d.at);
    const start = d.at.map((_, v) => v < 2);
    setInside(start);
    setBest(conductance(d.graph, start).ratio);
  };
  const edit = (a: number, b: number) => {
    const k = indexOfEdge(graph, a, b);
    const next = k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b);
    setGraph(next);
    setPreset('');
    setBest(conductance(next, inside).ratio);
  };
  const exact = Math.abs(ratio - worst.ratio) < 1e-9;
  const [low, high] = [gap / 2, Math.sqrt(2 * gap)];
  const canvas = useCanvas((ctx, w) => {
    const x = (v: number) => 20 + (w - 40) * Math.min(1, v / 1.45);
    ctx.fillStyle = INK.nodeSoft;
    ctx.fillRect(x(low), 34, x(high) - x(low), 18);
    ctx.strokeStyle = INK.axis;
    ctx.beginPath();
    ctx.moveTo(20, 52);
    ctx.lineTo(w - 20, 52);
    ctx.stroke();
    ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
    ctx.fillStyle = INK.dim;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('share of edge ends that are cut', 20, 14);
    ctx.textAlign = 'center';
    for (const t of [0, 0.5, 1]) ctx.fillText(String(t), x(t), 66);
    for (const [v, c] of [[worst.ratio, INK.node], [ratio, INK.pick]] as const) {
      if (!Number.isFinite(v)) continue;
      ctx.strokeStyle = c;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x(v), c === INK.pick ? 28 : 34);
      ctx.lineTo(x(v), c === INK.pick ? 46 : 58);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  }, [low, high, ratio, worst]);
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at}
        onMove={tool === 'side' ? move : undefined}
        onVertex={tool === 'side' ? (v) => mark(inside.map((s, w) => (w === v ? !s : s))) : undefined}
        onLink={tool === 'draw' ? edit : undefined}
        onEdge={tool === 'draw' ? (k) => edit(graph.edges[k][0], graph.edges[k][1]) : undefined}
        node={(v) => ({ r: 14, label: letter(v), fill: inside[v] ? INK.pick : INK.other })}
        edge={(k) => (inside[graph.edges[k][0]] !== inside[graph.edges[k][1]] ? { colour: INK.warn, width: 4, dash: [7, 5] } : { width: 2 })}
        className="h-[320px] sm:h-[430px]"
        label="A graph whose vertices are on one of two sides."
      />
      <canvas ref={canvas} role="img" aria-label={`Your cut has ratio ${Number.isFinite(ratio) ? ratio.toFixed(3) : 'none'}; the narrowest lies between ${low.toFixed(3)} and ${high.toFixed(3)}.`} className="block h-[80px] w-full border-t border-white/10" style={{ background: INK.background }} />
      <DemoControls>
        <Legend>
          <Key colour={INK.pick}>your cut</Key>
          <Key colour={INK.node}>the narrowest cut, which the second eigenvalue puts within the shaded band</Key>
        </Legend>
        <OptionGroup aria-label="Graph" value={preset as Preset} onValueChange={load} options={(Object.keys(PRESETS) as Preset[]).map((k) => ({ value: k, label: PRESETS[k][0] }))} />
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'side', label: 'Change sides' }, { value: 'draw', label: 'Change edges' }]} />
          <ActionButton onClick={() => mark(swept.inside)}>Ask the vibration</ActionButton>
          <ActionButton onClick={() => mark(worst.inside)}>Try every cut</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={leaving} label={leaving === 1 ? 'edge is cut' : 'edges are cut'} />
          <DemoStat value={Number.isFinite(ratio) ? ratio.toFixed(3) : '—'} label="of the edge ends on the smaller side" />
          <DemoStat value={Number.isFinite(best) ? best.toFixed(3) : '—'} label="your narrowest so far" />
        </div>
        <DemoCallout>
          {!Number.isFinite(ratio)
            ? 'Put some vertices with edges on each side.'
            : !whole
              ? 'The graph is in pieces, so there is a cut that costs nothing, and the second eigenvalue is 0.'
              : exact
                ? `This is the narrowest bottleneck there is: no other of the ${(2 ** (graph.n - 1) - 1).toLocaleString('en-US')} cuts has a smaller share.`
                : `Your cut severs ${several(leaving, 'edge')}. Tap vertices to change sides, and look for a cut with a smaller share. ${Math.abs(swept.ratio - worst.ratio) < 1e-9 ? 'Here the slowest vibration finds the best one.' : 'Here the slowest vibration comes close, but not to the best one.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
