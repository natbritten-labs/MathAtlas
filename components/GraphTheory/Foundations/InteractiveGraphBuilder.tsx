'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { components, degrees, diameter, girth, indexOfEdge, twoSides, withEdge, withoutEdge, withoutVertex, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { edgeConnectivity, vertexConnectivity, weakPoints } from '@/lib/graph-theory/connectivity';
import { chromatic } from '@/lib/graph-theory/coloring';
import { crossings, flatDrawing, isPlanar, kuratowski } from '@/lib/graph-theory/planarity';
import { countSpanningTrees } from '@/lib/graph-theory/trees';
import { symmetries } from '@/lib/graph-theory/same';
import * as P from '@/lib/graph-theory/presets';
import { GraphBoard, type EdgeLook, type NodeLook } from '../shared/GraphBoard';
import { DemoCallout, INK, big, letter, list, piece, several, usePositions } from '../shared/kit';

const MOST = 20;
const PRESETS = {
  petersen: ['Petersen', P.petersen],
  cube: ['Cube', () => P.hypercube(3)],
  dodeca: ['Dodecahedron', P.dodecahedron],
  k5: ['K5', () => P.complete(5)],
  k33: ['K3,3', () => P.bipartite(3, 3)],
  grotzsch: ['Grötzsch', P.grotzsch],
  heawood: ['Heawood', () => P.lcf([5, -5], 7)],
  empty: ['Empty page', () => ({ graph: { n: 0, edges: [] }, at: [] })],
} as const;
type Preset = keyof typeof PRESETS;
type Tool = 'move' | 'draw' | 'erase';
type Look = 'degrees' | 'colours' | 'sides' | 'weak' | 'flat';

/** Everything the panel says about a graph. */
function measure(g: Graph) {
  const whole = g.n > 0 && components(g).count === 1;
  return {
    degrees: degrees(g),
    pieces: g.n ? components(g).count : 0,
    whole,
    kappa: vertexConnectivity(g).count,
    lambda: edgeConnectivity(g).count,
    girth: girth(g),
    diameter: whole ? diameter(g) : Infinity,
    colouring: chromatic(g),
    sides: twoSides(g),
    weak: weakPoints(g),
    culprit: kuratowski(g),
    trees: countSpanningTrees(g),
    symmetry: g.n ? symmetries(g) : null,
  };
}

export function InteractiveGraphBuilder() {
  const [graph, setGraph] = useState<Graph>(() => P.petersen().graph);
  const [preset, setPreset] = useState<Preset | ''>('petersen');
  const { at, set, move, glide } = usePositions(() => P.petersen().at);
  const [tool, setTool] = useState<Tool>('move');
  const [look, setLook] = useState<Look>('colours');
  const [last, setLast] = useState('');
  const m = useMemo(() => measure(graph), [graph]);
  const crossed = useMemo(() => crossings(graph, at).length, [graph, at]);

  const change = (g: Graph, points: readonly Pt[], said: string) => {
    setGraph(g);
    if (points !== at) set(points);
    setPreset('');
    setLast(said);
  };
  const choose = (name: Preset) => {
    const d = PRESETS[name][1]();
    setGraph(d.graph);
    set(d.at);
    setPreset(name);
    setTool(name === 'empty' ? 'draw' : 'move');
    setLast('');
  };
  const link = (a: number, b: number) => {
    const k = indexOfEdge(graph, a, b);
    if (k >= 0) change(withoutEdge(graph, k), at, `You took the edge ${letter(a)}${letter(b)} away.`);
    else change(withEdge(graph, a, b), at, `You joined ${letter(a)} and ${letter(b)}.`);
  };
  const add = (p: Pt) => {
    if (graph.n >= MOST) return setLast(`The studio stops at ${MOST} vertices, so that every answer below can be exact.`);
    change({ n: graph.n + 1, edges: graph.edges }, [...at, p], `You added ${letter(graph.n)}, with no edges yet.`);
  };

  const culprit = new Set(m.culprit?.edges);
  const odd = 'oddCycle' in m.sides ? m.sides.oddCycle : [];
  const node = (v: number): NodeLook => {
    const base = { label: letter(v), r: 12 };
    if (look === 'degrees') return { ...base, label: String(m.degrees[v]), r: 9 + Math.min(12, 1.6 * m.degrees[v]) };
    if (look === 'colours') return { ...base, fill: piece(m.colouring.colour[v] ?? 0), label: String((m.colouring.colour[v] ?? 0) + 1) };
    if (look === 'sides') return 'side' in m.sides ? { ...base, fill: m.sides.side[v] ? INK.other : INK.node } : { ...base, fill: odd.includes(v) ? INK.warn : '#475569', ink: odd.includes(v) ? undefined : '#e2e8f0' };
    if (look === 'weak') return { ...base, fill: m.weak.cutVertices.includes(v) ? INK.warn : INK.node };
    return { ...base, fill: m.culprit ? (m.culprit.corners.includes(v) ? INK.warn : m.culprit.edges.some((k) => graph.edges[k].includes(v)) ? INK.pick : '#475569') : INK.node, ink: m.culprit && !m.culprit.edges.some((k) => graph.edges[k].includes(v)) ? '#e2e8f0' : undefined };
  };
  const edge = (k: number): EdgeLook => {
    const [a, b] = graph.edges[k];
    if (look === 'weak' && m.weak.bridges.includes(k)) return { colour: INK.warn, width: 4 };
    if (look === 'flat' && culprit.has(k)) return { colour: INK.warn, width: 3.5 };
    if (look === 'sides' && odd.some((v, i) => (v === a && odd[(i + 1) % odd.length] === b) || (v === b && odd[(i + 1) % odd.length] === a))) return { colour: INK.warn, width: 3.5 };
    return look === 'flat' && m.culprit ? { colour: INK.faint } : {};
  };

  const chi = m.colouring;
  const words: Record<Look, string> = {
    degrees: graph.n
      ? `The number in each vertex is its degree, how many edges it has. They add up to ${2 * graph.edges.length}, twice the number of edges, because every edge has two ends.`
      : 'Tap the page to put down a vertex.',
    colours: chi.low === chi.high
      ? `${several(chi.high, 'colour')} ${chi.high === 1 ? 'is' : 'are'} enough to keep neighbours different, and an exhaustive search shows that ${chi.high <= 1 ? 'none can be saved' : `${chi.high - 1} ${chi.high === 2 ? 'is' : 'are'} not`}.${chi.clique.length < chi.high && chi.high > 2 ? ` No ${chi.high} vertices are all joined to one another, so the reason lies in the whole graph and not in one corner of it.` : ''}`
      : `Between ${chi.low} and ${chi.high} colours are needed. The search stopped at its limit.`,
    sides: 'side' in m.sides
      ? graph.edges.length ? 'Every edge runs between the two colours: the graph is bipartite. Teams and players, films and viewers, jobs and workers make graphs like this.' : 'With no edges there is nothing to separate.'
      : `The rose cycle has ${odd.length} vertices, an odd number. Go round it giving two colours in turn and you come back wrong, so no split into two sides exists.`,
    weak: !graph.edges.length ? 'There are no edges to lose.'
      : m.weak.bridges.length || m.weak.cutVertices.length
        ? `Losing ${list([...(m.weak.bridges.length ? [several(m.weak.bridges.length, 'edge')] : []), ...(m.weak.cutVertices.length ? [several(m.weak.cutVertices.length, 'vertex', 'vertices')] : [])])} (in rose), any one of them, would break a piece in two.`
        : 'No single edge or vertex holds this graph together. Take away what you like, once, and it stays in one piece.',
    flat: m.culprit
      ? `This graph cannot be drawn flat without a crossing. The rose edges are why: they form ${m.culprit.kind}, with ${m.culprit.edges.length > (m.culprit.kind === 'K5' ? 10 : 9) ? 'extra vertices along some of its edges' : 'nothing added'}.`
      : crossed ? `This drawing has ${several(crossed, 'crossing')}, and none is needed. Press Untangle.` : graph.edges.length ? 'No two edges cross. The graph is planar, and here is the proof.' : 'Nothing to cross.',
  };

  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at}
        node={node}
        edge={edge}
        onMove={tool === 'move' ? move : undefined}
        onVertex={tool === 'erase' ? (v) => change(withoutVertex(graph, v), at.filter((_, i) => i !== v), `You took ${letter(v)} away with its edges.`) : undefined}
        onEdge={tool === 'erase' ? (k) => change(withoutEdge(graph, k), at, `You took the edge ${graph.edges[k].map(letter).join('')} away.`) : undefined}
        onLink={tool === 'draw' ? link : undefined}
        onGround={tool === 'draw' ? add : undefined}
        className="h-[360px] sm:h-[500px]"
        label={`Graph with ${graph.n} vertices and ${graph.edges.length} edges.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'move', label: 'Move' }, { value: 'draw', label: 'Draw' }, { value: 'erase', label: 'Erase' }]} />
          <ActionButton onClick={() => {
            const flat = flatDrawing(graph);
            glide(flat ?? P.ring(graph.n));
            setLast(flat ? '' : 'It cannot be drawn flat, so the vertices went to a ring instead.');
          }} disabled={graph.n < 2}>Untangle</ActionButton>
        </div>
        <OptionGroup aria-label="Graph" value={preset as Preset} onValueChange={choose} options={(Object.keys(PRESETS) as Preset[]).map((k) => ({ value: k, label: PRESETS[k][0] }))} />
        <OptionGroup
          aria-label="Show"
          value={look}
          onValueChange={setLook}
          options={[
            { value: 'colours', label: 'Fewest colours' },
            { value: 'degrees', label: 'Degrees' },
            { value: 'sides', label: 'Two sides?' },
            { value: 'weak', label: 'Weak points' },
            { value: 'flat', label: 'Can it lie flat?' },
          ]}
        />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          <DemoStat value={graph.n} label="vertices" />
          <DemoStat value={graph.edges.length} label="edges" />
          <DemoStat value={m.pieces} label={m.pieces === 1 ? 'piece' : 'pieces'} />
          <DemoStat value={chi.low === chi.high ? chi.high : `${chi.low}–${chi.high}`} label="colours needed" />
          <DemoStat value={Number.isFinite(m.girth) ? m.girth : 'none'} label="shortest cycle" />
          <DemoStat value={Number.isFinite(m.diameter) ? m.diameter : 'no route'} label="longest shortest route" />
          <DemoStat value={m.kappa} label="vertices to lose before it breaks" />
          <DemoStat value={m.lambda} label="edges to lose before it breaks" />
          <DemoStat value={big(m.trees)} label="spanning trees" />
          <DemoStat value={m.symmetry ? big(m.symmetry.order) : '—'} label="symmetries" />
          <DemoStat value={isPlanar(graph) ? 'yes' : 'no'} label="can lie flat" />
          <DemoStat value={crossed} label="crossings in this drawing" />
        </div>
        <DemoCallout>
          {last && `${last} `}
          {words[look]}
        </DemoCallout>
        <DemoNote>
          Draw: tap the page for a vertex, and drag from one vertex to another for an edge (or tap both). Do it again to remove the edge. All numbers are exact, with up to {MOST} vertices. For a complete graph on n vertices the count of vertices to lose is n − 1 by custom, since it
          never comes apart.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
