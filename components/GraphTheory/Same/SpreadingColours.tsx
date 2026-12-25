'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { makeGraph, type Graph, type Pt } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { isomorphism, pairsTellApart, refine, sameTally, tally } from '@/lib/graph-theory/same';
import { GraphBoard, type Pen } from '../shared/GraphBoard';
import { DemoCallout, INK, disc, label, line, several, useCanvas } from '../shared/kit';

const joined = (n: number, ...lists: (readonly (readonly number[])[])[]) => makeGraph(n, lists.flat());
/** Sixteen cells of a square board: joined in a row or a column, or in the other way that S. S. Shrikhande found in 1959. */
const board = (steps: readonly (readonly number[])[]) => makeGraph(16, Array.from({ length: 16 }, (_, c) => steps.map(([dx, dy]) => [c, ((Math.floor(c / 4) + dy) % 4) * 4 + (((c % 4) + dx) % 4)])).flat());
export const rook = () => board([[1, 0], [2, 0], [0, 1], [0, 2]]);
export const shrikhande = () => board([[1, 0], [0, 1], [1, 1]]);
/** The sixteen cells on two rings of eight, so that the board's diagonals run round. */
const seats = Array.from({ length: 16 }, (_, c): Pt => {
  const [x, y] = [c % 4, Math.floor(c / 4)];
  const side = (x + y) % 2;
  // Cells of one chessboard colour go outside, the others inside.
  const k = side * 8 + 2 * y + (x > 1 ? 1 : 0);
  return (side ? P.ring(8, 0.5, 1 / 16) : P.ring(8, 0.95))[k % 8];
});
const hexagons: P.Drawn = { graph: joined(10, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [5, 6], [6, 7], [7, 8], [8, 9], [9, 4]]), at: [[-0.45, -0.7], [-0.9, -0.38], [-0.9, 0.38], [-0.45, 0.7], [0, 0.38], [0, -0.38], [0.45, -0.7], [0.9, -0.38], [0.9, 0.38], [0.45, 0.7]] };
const pentagons: P.Drawn = { graph: joined(10, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 5]]), at: [[-0.42, -0.72], [-0.95, -0.45], [-0.95, 0.45], [-0.42, 0.72], [-0.15, 0], [0.15, 0], [0.42, -0.72], [0.95, -0.45], [0.95, 0.45], [0.42, 0.72]] };
const trees = (bent: boolean): P.Drawn => ({
  graph: joined(9, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]], bent ? [[1, 7], [3, 8]] : [[2, 7], [4, 8]]),
  at: [...P.row(7, 0, 0.95).map(([x], i): Pt => [x, i % 2 ? 0.05 : 0.5]), ...(bent ? [[-0.633, -0.6], [0, -0.6]] : [[-0.317, -0.25], [0.317, -0.25]]) as Pt[]],
});
export const PAIRS = {
  trees: { name: 'Two trees', a: trees(false), b: trees(true) },
  rings: { name: 'One ring, two rings', a: P.cycle(6), b: { graph: joined(6, [[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [3, 5]]), at: [[-0.85, -0.7], [-0.1, -0.7], [-0.47, 0], [0.1, 0.7], [0.85, 0.7], [0.47, 0]] as Pt[] } },
  carbon: { name: 'Two molecules', a: hexagons, b: pentagons },
  sixteen: { name: 'Sixteen and sixteen', a: { graph: rook(), at: seats }, b: { graph: shrikhande(), at: seats } },
} satisfies Record<string, { name: string; a: P.Drawn; b: P.Drawn }>;
type Name = keyof typeof PAIRS;
const INKS = ['#2dd4bf', '#fbbf24', '#38bdf8', '#fb7185', '#a78bfa', '#e2e8f0', '#fb923c', '#a3e635', '#94a3b8', '#f0abfc', '#fde68a', '#67e8f9'];

export function SpreadingColours() {
  const [name, setName] = useState<Name>('trees');
  const { a, b } = PAIRS[name];
  const [round, setRound] = useState(1);
  const [pins, setPins] = useState<readonly [number, number]>([-1, -1]);
  const [pairsRun, setPairsRun] = useState(false);
  const start = useMemo(() => [a, b].map((d, k) => Array.from({ length: d.graph.n }, (_, v) => (v === pins[k] ? 1 : 0))), [a, b, pins]);
  const both = pins[0] >= 0 && pins[1] >= 0;
  const rounds = useMemo(() => refine([a.graph, b.graph], both ? start : undefined), [a, b, start, both]);
  const r = Math.min(round, rounds.length - 1);
  const [c, d] = rounds[r];
  const last = r === rounds.length - 1;
  const told = !sameTally(c, d);
  const same = useMemo(() => isomorphism(a.graph, b.graph), [a, b]);
  const deeper = useMemo(() => pairsTellApart(a.graph, b.graph), [a, b]);
  const load = (k: Name) => (setName(k), setRound(0), setPins([-1, -1]), setPairsRun(false));
  const n = a.graph.n;
  const whole: Graph = useMemo(() => makeGraph(2 * n, [...a.graph.edges, ...b.graph.edges.map(([p, q]) => [p + n, q + n])]), [a, b, n]);
  const at = useMemo(() => [...a.at.map(([x, y]): Pt => [-0.53 + 0.44 * x, 0.06 + 0.9 * y]), ...b.at.map(([x, y]): Pt => [0.53 + 0.44 * x, 0.06 + 0.9 * y])], [a, b]);
  const over = ({ ctx, x, height }: Pen) => {
    label(ctx, 'first', x(-0.53), 13, INK.dim, 'center');
    label(ctx, 'second', x(0.53), 13, INK.dim, 'center');
    line(ctx, x(0), 8, x(0), height - 8, INK.grid, 1);
  };
  const kinds = [...new Set([...c, ...d])].sort((p, q) => p - q);
  const bars = useCanvas((ctx, w, h) => {
    const [s, t] = [tally(c), tally(d)];
    const most = Math.max(...s.values(), ...t.values());
    const step = Math.min(110, (w - 24) / kinds.length);
    const left = (w - step * kinds.length) / 2;
    kinds.forEach((k, i) => {
      const x = left + (i + 0.5) * step;
      [s.get(k) ?? 0, t.get(k) ?? 0].forEach((v, j) => {
        const wide = Math.min(26, step * 0.34);
        const x0 = x + (j ? 2 : -wide - 2);
        const high = ((h - 58) * v) / most;
        ctx.fillStyle = INKS[k % INKS.length];
        ctx.globalAlpha = j ? 0.55 : 1;
        ctx.fillRect(x0, h - 30 - high, wide, high);
        ctx.globalAlpha = 1;
        if (step > 34) label(ctx, String(v), x0 + wide / 2, h - 38 - high, INK.text, 'center');
      });
      disc(ctx, x, h - 14, 8, INKS[k % INKS.length]);
      ctx.fillStyle = '#0a0a1a';
      ctx.font = '600 10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(k + 1), x, h - 13);
    });
  }, [c, d, kinds]);
  const pin = (v: number) => {
    const k = v < n ? 0 : 1;
    const u = v - k * n;
    setPins((p) => (k ? [p[0], p[1] === u ? -1 : u] : [p[0] === u ? -1 : u, p[1]]));
    setRound(0);
  };
  return (
    <DemoFrame>
      <GraphBoard
        graph={whole}
        at={at}
        over={over}
        onVertex={pin}
        node={(v) => {
          const k = v < n ? c[v] : d[v - n];
          return { r: n > 12 ? 9.5 : 12, fill: INKS[k % INKS.length], label: String(k + 1), ring: pins[v < n ? 0 : 1] === v % n ? '#ffffff' : undefined };
        }}
        edge={() => ({ width: n > 12 ? 1.2 : 2 })}
        className="h-[330px] sm:h-[420px]"
        label="Two graphs side by side, their vertices coloured by what they see."
      />
      <canvas ref={bars} role="img" aria-label={`Colour by colour: ${kinds.map((k) => `${tally(c).get(k) ?? 0} and ${tally(d).get(k) ?? 0} of colour ${k + 1}`).join('; ')}.`} className="block h-[140px] w-full border-t border-white/10" style={{ background: INK.background }} />
      <DemoControls>
        <OptionGroup aria-label="Pair of graphs" value={name} onValueChange={load} options={(Object.keys(PAIRS) as Name[]).map((k) => ({ value: k, label: PAIRS[k].name }))} />
        <LabeledSlider label="Round" value={r} displayValue={`${r} of ${rounds.length - 1}`} min={0} max={Math.max(1, rounds.length - 1)} step={1} onValueChange={setRound} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRound(r + 1)} disabled={last}>Next round</ActionButton>
          <ActionButton onClick={() => setPairsRun(true)} disabled={pairsRun || !last || told}>Colour pairs of vertices instead</ActionButton>
          <ActionButton onClick={() => (setPins([-1, -1]), setRound(0))} disabled={pins[0] < 0 && pins[1] < 0}>Take the pins out</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={kinds.length} label={kinds.length === 1 ? 'colour' : 'colours'} />
          <DemoStat value={told ? 'yes' : 'no'} label="told apart by counting colours" />
          <DemoStat value={same ? 'yes' : 'no'} label="really the same graph" />
        </div>
        <DemoCallout>
          {pairsRun && !told
            ? deeper
              ? 'Colouring all pairs of vertices, by what every third vertex makes of them, does tell these two apart. It costs more, as there are many more pairs than vertices.'
              : 'Even colouring all pairs of vertices cannot tell these two apart. In both graphs every vertex has six neighbours, and any two vertices have exactly two neighbours in common, whether they are joined or not. Yet they are different.'
            : told
              ? both ? 'With these two vertices pinned the counts differ, so no way of matching the graphs sends the one pin to the other. That alone does not show that the graphs differ, unless it happens for every choice of the second pin.' : `The counts differ, so the graphs are not the same. It took ${several(rounds.findIndex(([p, q]) => !sameTally(p, q)), 'round', 'rounds')}.`
              : last
                ? `Nothing splits any more, and the counts agree. ${same ? '' : 'The graphs are different, but this test cannot see it. '}${both ? '' : name === 'sixteen' ? 'Every vertex sees the same.' : 'Tap a vertex in each graph to pin it with a colour of its own.'}`
                : pins[0] >= 0 !== pins[1] >= 0
                  ? 'Now pin a vertex in the other graph as well.'
                  : r === 0 ? 'At first all vertices look alike. In each round two vertices keep the same colour only if they see the same colours around them.' : 'Vertices that saw different colours have been parted. Go on.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
