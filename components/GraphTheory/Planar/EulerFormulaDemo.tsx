'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { components, indexOfEdge, makeGraph, withEdge, withoutEdge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { crossings, faceOutside, facesOfDrawing, segmentsMeet } from '@/lib/graph-theory/planarity';
import * as P from '@/lib/graph-theory/presets';
import { GraphBoard, type Pen } from '../shared/GraphBoard';
import { DemoCallout, INK, Key, Legend, clamp, disc, piece, several, usePositions } from '../shared/kit';

const PRESETS = {
  dodeca: ['Dodecahedron', P.dodecahedron],
  cube: ['Cube', () => P.hypercube(3)],
  icosa: ['Icosahedron', P.icosahedron],
  grid: ['A small town', () => P.grid(5, 4)],
  pieces: ['Two pieces', () => ({ graph: makeGraph(9, [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [4, 5], [5, 6], [6, 7], [7, 4], [7, 8]]), at: [[-0.9, -0.6], [-0.3, -0.7], [-0.2, 0.1], [-0.85, 0.2], [0.2, -0.3], [0.8, -0.5], [0.9, 0.4], [0.3, 0.5], [0.05, 0.85]] as Pt[] })],
} as const;
type Preset = keyof typeof PRESETS;

/** The pieces of the plane cut out by a drawing without crossings: the walk round each, with holes put in the face around them. */
export function regions(g: Graph, at: readonly Pt[]) {
  const walks = facesOfDrawing(g, at);
  const { count } = components(g);
  const inner = walks.filter((f) => !f.outer).map((f) => f.walk);
  const outer = walks.filter((f) => f.outer).map((f) => f.walk);
  return { inner, outer, count: inner.length + 1, pieces: count };
}

/** A spanning tree, as the set of its edges, grown from the first vertex of each piece. */
export function spanning(g: Graph): Set<number> {
  const of = Array.from({ length: g.n }, (_, i) => i);
  const root = (v: number): number => (of[v] === v ? v : (of[v] = root(of[v])));
  return new Set(g.edges.flatMap(([a, b], k) => (root(a) === root(b) ? [] : ((of[root(a)] = root(b)), [k]))));
}
const inPolygon = ([x, y]: Pt, walk: readonly Pt[]) => {
  let odd = false;
  walk.forEach(([ax, ay], i) => {
    const [bx, by] = walk[(i + 1) % walk.length];
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) odd = !odd;
  });
  return odd;
};
/** A point well inside a polygon: the best of a small grid. */
function heart(walk: readonly Pt[]): Pt {
  const c: Pt = [walk.reduce((s, p) => s + p[0], 0) / walk.length, walk.reduce((s, p) => s + p[1], 0) / walk.length];
  const [x0, x1, y0, y1] = [Math.min(...walk.map((p) => p[0])), Math.max(...walk.map((p) => p[0])), Math.min(...walk.map((p) => p[1])), Math.max(...walk.map((p) => p[1]))];
  let [best, room] = [c, -1];
  for (let i = -1; i < 81; i++) {
    const p: Pt = i < 0 ? c : [x0 + ((x1 - x0) * ((i % 9) + 0.5)) / 9, y0 + ((y1 - y0) * (Math.floor(i / 9) + 0.5)) / 9];
    if (!inPolygon(p, walk)) continue;
    let d = Infinity;
    walk.forEach((a, k) => {
      const b = walk[(k + 1) % walk.length];
      const t = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1), 0, 1);
      d = Math.min(d, Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1])));
    });
    if (d > room * (i < 0 ? 1 : 1.15)) [best, room] = [p, d];
  }
  return best;
}

export function EulerFormulaDemo() {
  const [preset, setPreset] = useState<Preset | ''>('dodeca');
  const [graph, setGraph] = useState<Graph>(() => P.dodecahedron().graph);
  const { at, set, move, glide } = usePositions(() => P.dodecahedron().at);
  const [tool, setTool] = useState<'face' | 'draw' | 'move'>('face');
  const [show, setShow] = useState<'faces' | 'dual' | 'trees'>('faces');
  const [word, setWord] = useState('');
  const crossed = useMemo(() => crossings(graph, at).length > 0, [graph, at]);
  const land = useMemo(() => (crossed ? null : regions(graph, at)), [graph, at, crossed]);
  const hearts = useMemo(() => land?.inner.map((w) => heart(w.map((v) => at[v]))) ?? [], [land, at]);
  const tree = useMemo(() => spanning(graph), [graph]);
  /** The face on each side of each edge; -1 for the outside. */
  const beside = useMemo(() => {
    const side = new Map<string, number>();
    land?.inner.forEach((w, f) => w.forEach((v, i) => side.set(`${v},${w[(i + 1) % w.length]}`, f)));
    return graph.edges.map(([a, b]) => [side.get(`${a},${b}`) ?? -1, side.get(`${b},${a}`) ?? -1]);
  }, [land, graph]);
  /** Colours for the faces, different on the two sides of every edge. */
  const hues = useMemo(() => {
    const out: number[] = [];
    land?.inner.forEach((_, f) => {
      const near = new Set(beside.flatMap(([l, r]) => (l === f ? [out[r]] : r === f ? [out[l]] : [])));
      let h = f % 3;
      while (near.has([0, 1, 2, 3, 4, 7, 6][h])) h = (h + 1) % 7;
      out.push([0, 1, 2, 3, 4, 7, 6][h]);
    });
    return out;
  }, [land, beside]);
  const start = (d: { graph: Graph; at: Pt[] }) => (setGraph(d.graph), set(d.at), setWord(''));
  const change = (a: number, b: number) => {
    const k = indexOfEdge(graph, a, b);
    if (k < 0 && graph.edges.some(([c, d]) => ![c, d].includes(a) && ![c, d].includes(b) && segmentsMeet(at[a], at[b], at[c], at[d]))) return setWord('That edge would cross another. Move a vertex first, or choose a different one.');
    const next = k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b);
    if (k < 0 && crossings(next, at).length) return setWord('That edge would run through a vertex or along another edge.');
    const before = regions(graph, at);
    const after = regions(next, at);
    setWord(
      k < 0
        ? after.pieces < before.pieces ? 'The new edge joined two pieces. One edge more, one piece less, and no new face.' : 'The new edge cut a face in two. One edge more, one face more, and the sum is unchanged.'
        : after.pieces > before.pieces ? 'Without that edge a piece came loose. One edge less, one piece more.' : 'Two faces ran together. One edge less, one face less, and the sum is unchanged.',
    );
    setGraph(next);
    setPreset('');
  };
  const turnOut = (p: Pt) => {
    if (!land) return;
    const f = land.inner.findIndex((w) => inPolygon(p, w.map((v) => at[v])));
    if (land.pieces > 1) return setWord('Turning inside out needs a graph in one piece.');
    if (f < 0) return setWord('That is the outer face already. It counts like any other.');
    const to = faceOutside(graph, [...land.inner, land.outer[0]], f);
    if (!to) return setWord('This face meets a vertex twice, or shares too much with its neighbours, so it cannot be put round the outside with straight edges like this.');
    glide(to, 1700);
    setWord(`The face with ${land.inner[f].length} sides now lies outside. The faces are the same as before, and so is their number. A drawing on a sphere has no outside at all.`);
  };
  const under = ({ ctx, x, y, width, height }: Pen) => {
    if (!land) return;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.fillRect(0, 0, width, height);
    land.inner.forEach((w, f) => {
      ctx.fillStyle = show === 'trees' ? '#111a2e' : piece(hues[f]);
      ctx.globalAlpha = show === 'faces' ? 0.34 : show === 'dual' ? 0.16 : 1;
      ctx.beginPath();
      w.forEach((v, i) => (i ? ctx.lineTo(x(at[v][0]), y(at[v][1])) : ctx.moveTo(x(at[v][0]), y(at[v][1]))));
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  };
  const over = ({ ctx, x, y, width, height }: Pen) => {
    if (!land || show === 'faces') return;
    // The dual: from the middle of one face across the middle of an edge to the next. The outer face is the whole border.
    beside.forEach(([l, r], k) => {
      const inTree = tree.has(k);
      if (show === 'trees' && inTree) return;
      const [a, b] = graph.edges[k];
      const mid: Pt = [x((at[a][0] + at[b][0]) / 2), y((at[a][1] + at[b][1]) / 2)];
      ctx.strokeStyle = INK.pick;
      ctx.lineWidth = show === 'trees' ? 4 : 2;
      ctx.lineCap = 'round';
      for (const [f, side] of [[l, 1], [r, -1]]) {
        let end: Pt;
        if (f >= 0) end = [x(hearts[f][0]), y(hearts[f][1])];
        else {
          // Outwards, square to the edge, as far as the border.
          let [nx, ny] = [y(at[b][1]) - y(at[a][1]), -(x(at[b][0]) - x(at[a][0]))];
          const long = Math.hypot(nx, ny) || 1;
          [nx, ny] = [(-side * nx) / long, (-side * ny) / long];
          const reach = Math.min(nx > 0 ? (width - mid[0]) / nx : nx < 0 ? -mid[0] / nx : Infinity, ny > 0 ? (height - mid[1]) / ny : ny < 0 ? -mid[1] / ny : Infinity);
          end = [mid[0] + reach * nx, mid[1] + reach * ny];
        }
        ctx.beginPath();
        ctx.moveTo(...mid as [number, number]);
        ctx.lineTo(...end as [number, number]);
        ctx.stroke();
      }
    });
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, width, height);
    hearts.forEach(([p, q]) => disc(ctx, x(p), y(q), show === 'trees' ? 6 : 5, INK.pick));
  };
  const [V, E, F, C] = [graph.n, graph.edges.length, land?.count ?? 0, land?.pieces ?? 0];
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at}
        under={under}
        over={over}
        onMove={tool === 'move' ? move : undefined}
        onLink={tool === 'draw' ? change : undefined}
        onEdge={tool === 'draw' ? (k) => change(graph.edges[k][0], graph.edges[k][1]) : undefined}
        onGround={tool === 'face' ? turnOut : undefined}
        node={() => ({ r: show === 'trees' ? 7 : 9 })}
        edge={(k) => (show === 'trees' ? (tree.has(k) ? { colour: INK.node, width: 5 } : { colour: INK.faint, width: 1 }) : { colour: show === 'dual' ? INK.edge : '#cbd5e1', width: show === 'dual' ? 2 : 2.5 })}
        className="h-[380px] sm:h-[500px]"
        label="A graph drawn without crossings, with its faces."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Graph" value={preset as Preset} onValueChange={(k) => (setPreset(k), start(PRESETS[k][1]() as P.Drawn))} options={(Object.keys(PRESETS) as Preset[]).map((k) => ({ value: k, label: PRESETS[k][0] }))} />
        </div>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Tool" value={tool} onValueChange={(t) => (setTool(t), setWord(''))} options={[{ value: 'face', label: 'Turn a face outside' }, { value: 'draw', label: 'Change edges' }, { value: 'move', label: 'Move' }]} />
          <OptionGroup aria-label="Show" value={show} onValueChange={setShow} options={[{ value: 'faces', label: 'Faces' }, { value: 'dual', label: 'Dual graph' }, { value: 'trees', label: 'Two trees' }]} />
          {tool === 'face' && <ActionButton onClick={() => hearts.length && turnOut(hearts[Math.floor(hearts.length / 2)])} disabled={!hearts.length || C > 1}>Turn one for me</ActionButton>}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={V} label="vertices" />
          <DemoStat value={E} label="edges" />
          <DemoStat value={land ? F : '—'} label="faces, with the outer one" />
          <DemoStat value={land ? V - E + F : '—'} label="vertices − edges + faces" />
        </div>
        {show !== 'faces' && (
          <Legend>
            {show === 'trees' ? (<><Key colour={INK.node}>tree on the vertices</Key><Key colour={INK.pick}>edges between faces that do not cross it</Key></>) : <Key colour={INK.pick}>dual: faces joined when they share an edge</Key>}
            <Key colour={INK.pick} dot>a face; the border is the outer one</Key>
          </Legend>
        )}
        <DemoCallout tone={crossed ? 'rose' : undefined}>
          {crossed
            ? 'Two edges cross now, so there are no faces to count. Move the vertex back.'
            : word
              || (show === 'trees' && C === 1
                ? `The teal tree reaches all ${V} vertices with ${V - 1} edges. The amber links avoid it and reach all ${F} faces with ${F - 1}. Every edge of the graph belongs to exactly one of the two, so ${V - 1} + ${F - 1} = ${E}.`
                : show === 'dual'
                  ? 'Each face has become a vertex and each edge is crossed by one amber edge. Do it twice and you are back where you began.'
                  : C > 1
                    ? `The sum is 2 for a graph in one piece, and it goes up by one with each further piece. Here there are ${several(C, 'piece', 'pieces')}.`
                    : 'Change the graph as you like. As long as it stays in one piece and nothing crosses, the last number is 2.')}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
