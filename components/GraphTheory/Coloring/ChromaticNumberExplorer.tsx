'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { chromatic, clashes, colourWith, coloursUsed } from '@/lib/graph-theory/coloring';
import { indexOfEdge, makeGraph, neighbours, twoSides, withEdge, withoutEdge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, letter, list, piece, several, usePositions } from '../shared/kit';

/** Squares of a small chessboard, joined when a queen could move between them. */
export function queens(k: number): P.Drawn {
  const pairs: number[][] = [];
  for (let a = 0; a < k * k; a++) for (let b = a + 1; b < k * k; b++) {
    const [dx, dy] = [(b % k) - (a % k), Math.floor(b / k) - Math.floor(a / k)];
    if (!dx || !dy || Math.abs(dx) === Math.abs(dy)) pairs.push([a, b]);
  }
  return { graph: makeGraph(k * k, pairs), at: P.grid(k, k).at };
}
export function byChance(seed: number): P.Drawn {
  const rand = makeRandom(seed);
  const at: Pt[] = [];
  while (at.length < 16) {
    const p: Pt = [-0.92 + 1.84 * rand(), -0.9 + 1.8 * rand()];
    if (at.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.3)) at.push(p);
  }
  const pairs = at.flatMap((p, a) => at.flatMap((q, b) => (a < b && Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.72 ? [[a, b]] : [])));
  return { graph: makeGraph(16, pairs), at };
}
const PRESETS = {
  spindle: ['Moser’s spindle', P.moserSpindle],
  petersen: ['Petersen', P.petersen],
  grotzsch: ['Grötzsch', P.grotzsch],
  wheel: ['A wheel', () => P.wheel(8)],
  queens: ['Queens on five by five', () => queens(5)],
  chance: ['By chance', () => byChance(1)],
} as const;
type Preset = keyof typeof PRESETS;

export function ChromaticNumberExplorer() {
  const [preset, setPreset] = useState<Preset | ''>('spindle');
  const [graph, setGraph] = useState<Graph>(() => P.moserSpindle().graph);
  const { at, set, move } = usePositions(() => P.moserSpindle().at);
  const [colour, setColour] = useState<readonly number[]>([0, 1, 2, 0, -1, -1, -1]);
  const [brush, setBrush] = useState(1);
  const [tool, setTool] = useState<'paint' | 'draw' | 'move'>('paint');
  const [why, setWhy] = useState(false);
  const [seed, setSeed] = useState(1);
  const best = useMemo(() => chromatic(graph), [graph]);
  const exact = best.low === best.high;
  const bad = useMemo(() => clashes(graph, colour), [graph, colour]);
  const used = coloursUsed(colour);
  const bare = colour.filter((c) => c < 0).length;
  const ring = useMemo(() => {
    const s = twoSides(graph);
    return 'oddCycle' in s ? s.oddCycle : [];
  }, [graph]);
  // The reason for a lower bound: vertices all joined to one another, an odd cycle, or a search through everything.
  const reason = best.clique.length === best.low ? 'clique' : best.low === 3 ? 'cycle' : 'search';
  const lit = !why ? [] : reason === 'clique' ? best.clique : reason === 'cycle' ? ring : [];
  const start = (d: P.Drawn) => (setGraph(d.graph), set(d.at), setColour(Array(d.graph.n).fill(-1)), setWhy(false));
  const edit = (a: number, b: number) => {
    const k = indexOfEdge(graph, a, b);
    setGraph(k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b));
    setPreset('');
    setWhy(false);
  };
  const finish = () => {
    // Keep what the reader has painted if it can still be finished with the fewest colours.
    const kept = bad.length ? null : colourWith(neighbours(graph), best.high, colour);
    setColour(kept && typeof kept === 'object' ? kept.colour : best.colour);
  };
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at}
        onMove={tool === 'move' ? move : undefined}
        onLink={tool === 'draw' ? edit : undefined}
        onEdge={tool === 'draw' ? (k) => edit(graph.edges[k][0], graph.edges[k][1]) : undefined}
        onVertex={tool === 'paint' ? (v) => setColour(colour.map((c, u) => (u === v ? (c === brush ? -1 : brush) : c))) : undefined}
        node={(v) => ({ r: 15, fill: colour[v] < 0 ? '#1e293b' : piece(colour[v]), label: colour[v] < 0 ? letter(v) : String(colour[v] + 1), ink: colour[v] < 0 ? INK.text : undefined, ring: lit.includes(v) ? '#ffffff' : colour[v] < 0 ? '#64748b' : undefined })}
        edge={(k) => {
          const [a, b] = graph.edges[k];
          if (bad.includes(k)) return { colour: INK.warn, width: 6 };
          const i = lit.indexOf(a);
          const on = reason === 'clique' ? lit.includes(a) && lit.includes(b) : i >= 0 && (lit[(i + 1) % lit.length] === b || lit[(i - 1 + lit.length) % lit.length] === b);
          return on ? { colour: '#ffffff', width: 4 } : { width: graph.edges.length > 60 ? 1 : 2, colour: graph.edges.length > 60 ? INK.faint : undefined };
        }}
        className="h-[380px] sm:h-[500px]"
        label="A graph to colour."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Graph" value={preset as Preset} onValueChange={(k) => (setPreset(k), start(k === 'chance' ? byChance(seed) : PRESETS[k][1]()))} options={(Object.keys(PRESETS) as Preset[]).map((k) => ({ value: k, label: PRESETS[k][0] }))} />
          <ActionButton onClick={() => (setSeed(seed + 1), setPreset('chance'), start(byChance(seed + 1)))}>Another by chance</ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'paint', label: 'Paint' }, { value: 'draw', label: 'Change edges' }, { value: 'move', label: 'Move' }]} />
          {tool === 'paint' && (
            <OptionGroup
              aria-label="Colour"
              value={brush}
              onValueChange={setBrush}
              options={Array.from({ length: 6 }, (_, k) => ({ value: k, label: <span className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-3 w-3 rounded-full" style={{ background: piece(k) }} /><span className="sr-only">Colour </span>{k + 1}</span> }))}
            />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={finish} disabled={!bare && !bad.length && used === best.high}>Finish with the fewest</ActionButton>
          <ActionButton onClick={() => setWhy(!why)}>{why ? 'Hide the reason' : 'Why not fewer?'}</ActionButton>
          <ActionButton onClick={() => setColour(colour.map(() => -1))} disabled={!used}>Wipe</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={used} label={used === 1 ? 'colour in use' : 'colours in use'} />
          <DemoStat value={bad.length} label={bad.length === 1 ? 'edge between equal colours' : 'edges between equal colours'} alarming={bad.length > 0} />
          <DemoStat value={exact ? best.high : `${best.low} to ${best.high}`} label="fewest colours possible" />
        </div>
        <DemoCallout tone={bad.length && !why ? 'rose' : undefined}>
          {why
            ? !exact
              ? 'The search ended before it was certain, so only bounds are known.'
              : best.high === 1 ? 'There are no edges, so one colour does.'
              : reason === 'clique'
                ? `${list(best.clique.map(letter))} are all joined to one another, so they need ${best.low} colours by themselves.`
                : reason === 'cycle'
                  ? `Follow the white cycle, taking two colours in turn. It has ${ring.length} vertices, an odd number, so the last one clashes with the first. Two colours are not enough.`
                  : `No ${best.low} vertices here are all joined to one another, so there is no quick reason. The computer has gone through every way to use ${several(best.low - 1, 'colour', 'colours')}, leaving out those that repeat an earlier one with the colours renamed, and none works.`
            : bad.length
              ? 'The thick rose edges join two vertices of one colour. Change one of the two.'
              : bare
                ? 'Choose a colour and tap vertices. No edge may join two of the same colour. Use as few colours as you can.'
                : used <= best.low ? `Done with ${several(used, 'colour', 'colours')}, and fewer is impossible.` : used > best.high ? `Every edge joins two different colours. You used ${used}, and ${best.high} would do.` : `Done with ${several(used, 'colour', 'colours')}. The computer knows no way with fewer, but its search ended before it was certain.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
