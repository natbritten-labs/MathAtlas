'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Formula } from '@/components/ProofTechniques/shared/Proof';
import { chromaticPolynomial, evaluate } from '@/lib/graph-theory/coloring';
import { indexOfEdge, makeGraph, neighbours, withEdge, withoutEdge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { GraphBoard } from '../shared/GraphBoard';
import { DemoCallout, INK, chart, count, disc, letter, line, piece, polyline, usePositions, useCanvas } from '../shared/kit';

const triangleStrip = (): P.Drawn => ({ graph: makeGraph(6, [[0, 1], [1, 2], [0, 2], [2, 3], [1, 3], [3, 4], [2, 4], [4, 5], [3, 5]]), at: [[-0.85, 0.5], [-0.5, -0.55], [-0.17, 0.5], [0.17, -0.55], [0.5, 0.5], [0.85, -0.55]] });
const PRESETS = {
  square: ['Square', () => P.cycle(4)],
  strip: ['Strip of triangles', triangleStrip],
  tree: ['A tree', () => ({ graph: makeGraph(6, [[0, 1], [1, 2], [1, 3], [3, 4], [3, 5]]), at: [[-0.85, -0.6], [-0.4, 0], [-0.85, 0.6], [0.3, 0], [0.8, -0.6], [0.8, 0.6]] as Pt[] })],
  octa: ['Octahedron', P.octahedron],
  cube: ['Cube', () => P.hypercube(3)],
  petersen: ['Petersen', P.petersen],
} as const;
type Preset = keyof typeof PRESETS;

/** The first few colourings with k colours, in order. */
export function firstColourings(g: Graph, k: number, most: number): number[][] {
  const adj = neighbours(g);
  const out: number[][] = [];
  const c: number[] = [];
  const go = () => {
    if (out.length >= most) return;
    if (c.length === g.n) return void out.push([...c]);
    const v = c.length;
    for (let i = 0; i < k; i++) {
      if (adj[v].some((w) => w < v && c[w] === i)) continue;
      c.push(i);
      go();
      c.pop();
    }
  };
  go();
  return out;
}
/** Joins the ends of an edge into one vertex. */
export const merge = (g: Graph, k: number): Graph => {
  const [a, b] = g.edges[k];
  const to = (v: number) => (v === b ? a : v > b ? v - 1 : v);
  return makeGraph(g.n - 1, g.edges.filter((_, i) => i !== k).map(([p, q]) => [to(p), to(q)]).filter(([p, q]) => p !== q));
};

function Poly({ p }: { p: readonly number[] }) {
  const terms = p.map((c, i) => [c, i] as const).filter(([c]) => c).reverse();
  return (
    <>
      {terms.map(([c, i], j) => (
        <React.Fragment key={i}>
          {j ? (c < 0 ? ' − ' : ' + ') : c < 0 ? '−' : ''}
          {Math.abs(c) !== 1 || !i ? Math.abs(c) : ''}
          {i ? <i>k</i> : null}
          {i > 1 ? <sup>{i}</sup> : null}
        </React.Fragment>
      ))}
    </>
  );
}

export function CountingColorings() {
  const [preset, setPreset] = useState<Preset | ''>('strip');
  const [graph, setGraph] = useState<Graph>(() => triangleStrip().graph);
  const { at, set, move } = usePositions(() => triangleStrip().at);
  const [k, setK] = useState(3);
  const [tool, setTool] = useState<'draw' | 'split' | 'move'>('split');
  const [split, setSplit] = useState(-1);
  const poly = useMemo(() => chromaticPolynomial(graph), [graph]);
  const ways = evaluate(poly, k);
  const shown = useMemo(() => firstColourings(graph, k, 32), [graph, k]);
  const load = (d: { graph: Graph; at: readonly Pt[] }) => (setGraph(d.graph), set(d.at), setSplit(-1));
  const edit = (a: number, b: number) => {
    const e = indexOfEdge(graph, a, b);
    setGraph(e >= 0 ? withoutEdge(graph, e) : withEdge(graph, a, b));
    setSplit(-1);
    setPreset('');
  };
  const small = useCanvas((ctx, w) => {
    const across = 8;
    const cell = w / across;
    shown.forEach((c, i) => {
      const [cx, cy] = [(i % across + 0.5) * cell, (Math.floor(i / across) + 0.5) * cell];
      const [x, y] = [(v: number) => cx + at[v][0] * cell * 0.36, (v: number) => cy + at[v][1] * cell * 0.36];
      for (const [a, b] of graph.edges) line(ctx, x(a), y(a), x(b), y(b), INK.edge, 1);
      c.forEach((s, v) => disc(ctx, x(v), y(v), Math.min(5.5, cell * 0.075), piece(s)));
    });
  }, [shown, graph, at]);
  const plotRef = useCanvas((ctx, w, h) => {
    // Enough height to see the wiggle between the zeros as well as the climb after them.
    const values = Array.from({ length: 401 }, (_, i): [number, number] => [-0.3 + (i / 400) * (k + 1.3), 0]).map(([x]): [number, number] => [x, evaluate(poly, x)]);
    const bend = (v: number) => Math.sign(v) * Math.log10(1 + Math.abs(v));
    const ys = values.map((p) => bend(p[1]));
    const [lo, hi] = [Math.min(-0.3, ...ys), Math.max(1, ...ys)];
    const marks = [0, 1, 10, 100, 1000, 1e4, 1e5, 1e6, 1e7, 1e8].filter((v) => bend(v) <= hi);
    const plot = chart(ctx, w, h, {
      x: [-0.3, k + 1], y: [lo * 1.1, hi * 1.06], xName: 'colours to choose from', yName: `value of the polynomial (steps of ten)`,
      xTicks: Array.from({ length: k + 2 }, (_, i) => i), yTicks: marks.filter((v, i) => i < 2 || marks.length < 7 || i % 2 === 0).map(bend), fmtY: (b) => count(Math.round(10 ** Math.abs(b) - 1)), left: 66,
    });
    line(ctx, plot.x(-0.3), plot.y(0), plot.x(k + 1), plot.y(0), INK.axis);
    polyline(ctx, values.map(([x], i) => [plot.x(x), plot.y(ys[i])]), INK.node, 2.5);
    for (let i = 0; i <= k + 1; i++) {
      const v = evaluate(poly, i);
      disc(ctx, plot.x(i), plot.y(bend(v)), i === k ? 7 : 4.5, v === 0 ? INK.warn : i === k ? INK.pick : INK.node);
    }
  }, [poly, k, graph.n]);
  const parts = split >= 0 && split < graph.edges.length ? { less: chromaticPolynomial(withoutEdge(graph, split)), one: chromaticPolynomial(merge(graph, split)), ends: graph.edges[split] } : null;
  const rows = Math.ceil(Math.max(1, shown.length) / 8);
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at}
        onMove={tool === 'move' ? move : undefined}
        onLink={tool === 'draw' ? edit : undefined}
        onEdge={tool === 'draw' ? (e) => edit(graph.edges[e][0], graph.edges[e][1]) : tool === 'split' ? (e) => setSplit(e === split ? -1 : e) : undefined}
        node={(v) => ({ label: letter(v), r: 13, fill: shown.length ? piece(shown[0][v]) : '#64748b', ring: parts?.ends.includes(v) ? '#ffffff' : undefined })}
        edge={(e) => (e === split ? { colour: INK.pick, width: 6 } : {})}
        className="h-[280px] sm:h-[340px]"
        label="A graph whose colourings are counted."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Graph" value={preset as Preset} onValueChange={(p) => (setPreset(p), load(PRESETS[p][1]()))} options={(Object.keys(PRESETS) as Preset[]).map((p) => ({ value: p, label: PRESETS[p][0] }))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'split', label: 'Choose an edge' }, { value: 'draw', label: 'Change edges' }, { value: 'move', label: 'Move' }]} />
          <ActionButton onClick={() => setSplit((split + 1) % graph.edges.length)} disabled={!graph.edges.length}>Next edge</ActionButton>
        </div>
        <LabeledSlider label="Colours to choose from" value={k} displayValue={String(k)} min={1} max={8} step={1} onValueChange={setK} />
        <Formula>
          P(<i>k</i>) = <Poly p={poly} />
        </Formula>
        <DemoStat value={count(ways)} label={`${ways === 1 ? 'colouring' : 'colourings'} with ${k === 1 ? 'one colour' : `${k} colours`} to choose from`} alarming={ways === 0} />
        <canvas ref={small} role="img" aria-label={`The first ${shown.length} of ${ways} colourings.`} className={shown.length ? 'block w-full' : 'hidden'} style={{ background: INK.background, aspectRatio: `8 / ${rows}` }} />
        <p className="text-xs text-muted-foreground">{shown.length === 0 ? 'No colouring to show.' : shown.length === ways ? 'All of them.' : `The first ${shown.length} of ${count(ways)}.`}</p>
        <canvas ref={plotRef} role="img" aria-label={`Graph of the polynomial. It is zero at ${Array.from({ length: k + 2 }, (_, i) => i).filter((i) => evaluate(poly, i) === 0).join(', ')}.`} className="block h-[240px] w-full" style={{ background: INK.background }} />
        <DemoCallout>
          {parts
            ? `Take the amber edge ${letter(parts.ends[0])}${letter(parts.ends[1])} away, and ${count(evaluate(parts.less, k))} colourings are allowed. In ${count(evaluate(parts.one, k))} of them its two ends have the same colour, as if they were one vertex. The rest are the colourings of the graph with the edge: ${count(evaluate(parts.less, k))} − ${count(evaluate(parts.one, k))} = ${count(ways)}.`
            : ways === 0
              ? `With ${k === 1 ? 'one colour' : `${k} colours`} there is no way at all, so the polynomial is zero at ${k}. The fewest colours that work are the first whole number where it is not zero.`
              : 'Tap an edge to see where the polynomial comes from.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
