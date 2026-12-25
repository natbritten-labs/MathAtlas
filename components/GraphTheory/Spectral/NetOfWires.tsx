'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { indexOfEdge, isConnected, withEdge, withoutEdge } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { exactResistance, voltages } from '@/lib/graph-theory/spectral';
import { countSpanningTrees } from '@/lib/graph-theory/trees';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, big, disc, letter, percent, useSimLoop, useStill, usePositions } from '../shared/kit';

const PRESETS = {
  cube: ['Cube', () => P.hypercube(3), 0, 7],
  grid: ['Net', () => P.grid(5, 5), 0, 24],
  dodeca: ['Dodecahedron', P.dodecahedron, 0, 5],
  petersen: ['Petersen', P.petersen, 0, 7],
  ladder: ['Ladder', () => P.grid(7, 2), 0, 7],
  ring: ['Ring', () => P.cycle(8), 0, 3],
} as const;
type Preset = keyof typeof PRESETS;

/** From sky (low) through white to amber (high). */
const shade = (u: number) => {
  const [a, b, t] = u < 0.5 ? [[56, 189, 248], [226, 232, 240], 2 * u] : [[226, 232, 240], [251, 191, 36], 2 * u - 1];
  return `rgb(${a.map((c, i) => Math.round(c + t * (b[i] - c))).join(', ')})`;
};

export function NetOfWires() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [preset, setPreset] = useState<Preset | ''>('cube');
  const [graph, setGraph] = useState(() => P.hypercube(3).graph);
  const { at, set, move } = usePositions(() => P.hypercube(3).at);
  const [ends, setEnds] = useState<[number, number]>([0, 7]);
  const [tool, setTool] = useState<'ends' | 'draw'>('ends');
  const [before, setBefore] = useState<{ value: number; added: boolean } | null>(null);
  const [phase, setPhase] = useState(0);
  const [s, t] = ends;
  const volts = useMemo(() => voltages(graph, s, t), [graph, s, t]);
  const exact = useMemo(() => exactResistance(graph, s, t), [graph, s, t]);
  const trees = useMemo(() => (isConnected(graph) ? countSpanningTrees(graph) : null), [graph]);
  const R = volts ? volts[s] : Infinity;
  const flows = graph.edges.map(([a, b]) => (volts ? volts[a] - volts[b] : 0));
  const direct = indexOfEdge(graph, s, t);
  useSimLoop((dt) => setPhase((p) => p + dt), !still && !!volts, box);
  const load = (k: Preset) => {
    const d = PRESETS[k][1]();
    setPreset(k);
    setGraph(d.graph);
    set(d.at);
    setEnds([PRESETS[k][2], PRESETS[k][3]]);
    setBefore(null);
  };
  const edit = (a: number, b: number) => {
    const k = indexOfEdge(graph, a, b);
    setBefore({ value: R, added: k < 0 });
    setGraph(k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b));
    setPreset('');
  };
  const same = before && (before.value === R || Math.abs(before.value - R) < 1e-9);
  return (
    <DemoFrame>
      <div ref={box}>
        <GraphBoard
          graph={graph}
          at={at}
          onMove={tool === 'ends' ? move : undefined}
          onVertex={tool === 'ends' ? (v) => v !== s && v !== t && (setEnds([t, v]), setBefore(null)) : undefined}
          onLink={tool === 'draw' ? edit : undefined}
          onEdge={tool === 'draw' ? (k) => edit(graph.edges[k][0], graph.edges[k][1]) : undefined}
          node={(v) => ({ r: v === s || v === t ? 16 : 12, label: v === s ? 'in' : v === t ? 'out' : letter(v), ring: v === s || v === t ? '#ffffff' : undefined, fill: volts ? shade(volts[v] / (R || 1)) : '#94a3b8' })}
          edge={(k) => ({ width: 1.5 + 7 * Math.abs(flows[k]), colour: Math.abs(flows[k]) < 1e-9 ? INK.faint : 'rgba(148, 163, 184, 0.55)' })}
          over={({ ctx, x, y }) => {
            graph.edges.forEach(([a, b], k) => {
              if (!at[a] || !at[b] || Math.abs(flows[k]) < 1e-6) return;
              const [p, q] = flows[k] > 0 ? [at[a], at[b]] : [at[b], at[a]];
              const [px, py, qx, qy] = [x(p[0]), y(p[1]), x(q[0]), y(q[1])];
              const long = Math.hypot(qx - px, qy - py);
              // Same spacing everywhere; the speed shows the strength of the current.
              const gap = 26;
              for (let d = (phase * 110 * Math.abs(flows[k])) % gap; d < long; d += gap) {
                if (d < 14 || d > long - 14) continue;
                disc(ctx, px + (d / long) * (qx - px), py + (d / long) * (qy - py), 2.4, INK.pick);
              }
            });
          }}
          className="h-[340px] sm:h-[460px]"
          label="A net of wires with a current flowing through it."
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Net" value={preset as Preset} onValueChange={load} options={(Object.keys(PRESETS) as Preset[]).map((k) => ({ value: k, label: PRESETS[k][0] }))} />
        <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'ends', label: 'Move the contacts' }, { value: 'draw', label: 'Add or cut wires' }]} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={exact ? (exact[1] === BigInt(1) ? big(exact[0]) : exact[1] > BigInt(99999) ? R.toFixed(4) : `${exact[0]}/${exact[1]}`) : 'none'} label={exact ? `ohms between the contacts${exact[1] === BigInt(1) ? '' : exact[1] > BigInt(99999) ? ', rounded' : `, or ${R.toFixed(3)}`}` : 'connection between the contacts'} />
          <DemoStat value={trees === null ? '0' : big(trees)} label="spanning trees" />
          <DemoStat value={direct >= 0 ? percent(R, 1) : '—'} label={direct >= 0 ? 'of the trees use the wire between the contacts' : 'the contacts share no wire'} />
        </div>
        <DemoCallout>
          {!volts
            ? 'No wire leads from one contact to the other, so no current can flow.'
            : before
              ? `${before.added ? 'You added a wire' : 'You cut a wire'}, and the resistance ${same ? 'stayed the same: its two ends are at the same voltage, or it leads nowhere' : before.value === Infinity ? `is now ${R.toFixed(3)}, where before there was no way through` : `went from ${before.value.toFixed(3)} to ${R.toFixed(3)}`}. ${before.added ? 'A new wire never raises it.' : 'Cutting a wire never lowers it.'}`
              : `Every edge is a wire of one ohm, and one ampere goes in and out. Amber vertices have a high voltage and sky ones a low voltage. ${direct >= 0 ? 'The resistance is exactly the chance that a random spanning tree uses the wire between the contacts.' : 'Tap two neighbours in turn to compare the resistance with the spanning trees.'}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
