'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { indexOfEdge, makeGraph, withEdge, withoutEdge, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { alternatingPath, berge, flipPath, maxMatching, type Growth } from '@/lib/graph-theory/matching';
import * as P from '@/lib/graph-theory/presets';
import { GraphBoard, type Pen } from '../shared/GraphBoard';
import { DemoCallout, INK, letter, list, piece, several, usePositions } from '../shared/kit';

const flower: P.Drawn = {
  graph: makeGraph(12, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 2], [5, 7], [7, 8], [8, 9], [9, 10], [10, 7], [4, 11]]),
  at: [[-0.95, 0.35], [-0.68, 0.1], [-0.38, 0], [-0.16, -0.5], [0.2, -0.42], [0.24, 0.32], [-0.14, 0.5], [0.55, 0.55], [0.9, 0.75], [0.95, 0.15], [0.62, -0.05], [0.5, -0.85]],
};
const three: P.Drawn = {
  // One vertex holding together three odd pieces.
  graph: makeGraph(12, [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [4, 5], [5, 6], [4, 6], [7, 8], [8, 9], [7, 9], [11, 0], [11, 4], [11, 7], [10, 11], [2, 3]].filter(([a, b]) => !(a === 0 && b === 3) && !(a === 1 && b === 3) && !(a === 2 && b === 3)).concat([[3, 11]])),
  at: [[-0.35, -0.25], [-0.85, -0.45], [-0.6, -0.9], [-0.7, 0.4], [0.4, -0.3], [0.65, -0.9], [0.95, -0.35], [0.25, 0.35], [0.1, 0.9], [0.65, 0.8], [-0.3, 0.75], [0, 0]],
};
const PRESETS = {
  flower: ['A flower', () => flower, [[2, 1], [3, 4], [5, 6], [8, 9], [7, 10]]],
  three: ['A weak point', () => three, [[1, 2], [5, 6], [8, 9], [0, 11]]],
  petersen: ['Petersen', P.petersen, []],
  dodeca: ['Dodecahedron', P.dodecahedron, []],
  grotzsch: ['Grötzsch', P.grotzsch, []],
} as const;
type Preset = keyof typeof PRESETS;
const mates = (n: number, pairs: readonly (readonly number[])[]) => {
  const m = new Array<number>(n).fill(-1);
  for (const [a, b] of pairs) [m[a], m[b]] = [b, a];
  return m;
};

export function Blossoms() {
  const [preset, setPreset] = useState<Preset | ''>('flower');
  const [graph, setGraph] = useState<Graph>(flower.graph);
  const { at, set, move } = usePositions(flower.at);
  const [mate, setMate] = useState<readonly number[]>(() => mates(12, PRESETS.flower[2]));
  const [found, setFound] = useState<Growth | null>(null);
  const [tool, setTool] = useState<'pair' | 'draw' | 'move'>('pair');
  const [why, setWhy] = useState(false);
  const size = mate.filter((m) => m >= 0).length / 2;
  const best = useMemo(() => maxMatching(graph).size, [graph]);
  const wall = useMemo(() => berge(graph), [graph]);
  const reset = (g: Graph, m: readonly number[], points: readonly Pt[]) => (setGraph(g), setMate(m), setFound(null), setWhy(false), points !== at && set(points));
  const toggle = (a: number, b: number) => {
    setFound(null);
    setWhy(false);
    const next = [...mate];
    const on = mate[a] === b;
    for (const v of [a, b]) {
      if (next[v] >= 0) next[next[v]] = -1;
      next[v] = -1;
    }
    if (!on) [next[a], next[b]] = [b, a];
    setMate(next);
  };
  const edit = (a: number, b: number) => {
    const k = indexOfEdge(graph, a, b);
    const next = [...mate];
    if (k >= 0 && mate[a] === b) next[a] = next[b] = -1;
    setPreset('');
    reset(k >= 0 ? withoutEdge(graph, k) : withEdge(graph, a, b), next, at);
  };
  const onPath = new Set<number>();
  found?.path?.slice(1).forEach((v, i) => onPath.add(indexOfEdge(graph, found.path![i], v)));
  const ring = found?.blossoms.filter((b) => b.some((v) => found.path?.includes(v))) ?? [];
  const under = ({ ctx, x, y }: Pen) => {
    ring.forEach((b, i) => {
      const c = b.reduce(([p, q], v) => [p + x(at[v][0]) / b.length, q + y(at[v][1]) / b.length], [0, 0]);
      const hull = b.map((v) => [x(at[v][0]), y(at[v][1])]).sort((p, q) => Math.atan2(p[1] - c[1], p[0] - c[0]) - Math.atan2(q[1] - c[1], q[0] - c[0]));
      ctx.fillStyle = ctx.strokeStyle = ['rgba(167, 139, 250, 0.22)', 'rgba(251, 146, 60, 0.2)', 'rgba(163, 230, 53, 0.16)'][i % 3];
      ctx.lineWidth = 46;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      hull.forEach(([p, q], j) => (j ? ctx.lineTo(p, q) : ctx.moveTo(p, q)));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  };
  const group = new Map<number, number>();
  if (why) wall.odd.forEach((o, i) => o.forEach((v) => group.set(v, i)));
  const alone = mate.flatMap((m, v) => (m < 0 ? [v] : []));
  return (
    <DemoFrame>
      <GraphBoard
        graph={graph}
        at={at}
        under={under}
        onMove={tool === 'move' ? move : undefined}
        onLink={tool === 'draw' ? edit : undefined}
        onEdge={tool === 'pair' ? (k) => toggle(graph.edges[k][0], graph.edges[k][1]) : undefined}
        node={(v) =>
          why && wall.removed.includes(v)
            ? { label: letter(v), fill: INK.background, ring: INK.warn, ink: INK.warn }
            : { label: letter(v), fill: why ? (group.has(v) ? piece([0, 2, 4, 6, 7, 1][group.get(v)! % 6]) : '#64748b') : mate[v] >= 0 ? INK.pick : INK.node, ring: mate[v] < 0 && !why ? '#ffffff' : undefined }
        }
        edge={(k) => {
          const [a, b] = graph.edges[k];
          const on = mate[a] === b;
          if (why && (wall.removed.includes(a) || wall.removed.includes(b))) return { colour: on ? INK.pick : INK.faint, width: on ? 4 : 1.5, dash: [4, 5] };
          if (onPath.has(k)) return on ? { colour: INK.pick, width: 8 } : { colour: INK.node, width: 5, dash: [9, 7] };
          return on ? { colour: INK.pick, width: 7 } : { width: 2 };
        }}
        className="h-[360px] sm:h-[480px]"
        label="A graph and a pairing of its vertices."
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Graph" value={preset as Preset} onValueChange={(k) => { const d = PRESETS[k][1](); setPreset(k); reset(d.graph, mates(d.graph.n, PRESETS[k][2]), d.at); }} options={(Object.keys(PRESETS) as Preset[]).map((k) => ({ value: k, label: PRESETS[k][0] }))} />
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'pair', label: 'Pair up' }, { value: 'draw', label: 'Change edges' }, { value: 'move', label: 'Move' }]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (setWhy(false), setFound(alternatingPath(graph, mate)))} disabled={!!found || size === best}>Look for a longer pairing</ActionButton>
          <ActionButton onClick={() => { if (found?.path) setMate(flipPath(mate, found.path)); setFound(null); }} disabled={!found?.path}>Swap along the path</ActionButton>
          <ActionButton onClick={() => (setFound(null), setWhy(!why))} disabled={size < best || wall.short === 0}>{why ? 'Hide the reason' : 'Why not more?'}</ActionButton>
          <ActionButton onClick={() => reset(graph, mate.map(() => -1), at)} disabled={!size}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={size} label={size === 1 ? 'pair' : 'pairs'} />
          <DemoStat value={alone.length} label="vertices alone (ringed)" />
          <DemoStat value={best} label="the most pairs possible" />
        </div>
        <DemoCallout>
          {found?.path
            ? `From ${letter(found.path[0])} to ${letter(found.path[found.path.length - 1])} runs a path that is ${found.path.length === 2 ? 'a single edge' : 'by turns outside and inside the pairing'}, with both ends alone. Swap, and there is one pair more.${ring.length ? ` To find it, ${several(ring.length, 'odd ring was', 'odd rings were')} shrunk to a point: the shaded ${ring.length === 1 ? 'blossom' : 'blossoms'}.` : ''}`
            : why
              ? wall.removed.length
                ? `Take away ${list(wall.removed.map(letter))}. That leaves ${several(wall.odd.length, 'piece', 'pieces')} with an odd number of vertices, each in its own colour. A piece like that cannot be paired off inside itself, so one of its vertices needs a partner among the ${several(wall.removed.length, 'vertex', 'vertices')} taken. There are ${wall.short} too few.`
                : `${several(wall.odd.length, 'piece has', 'pieces have')} an odd number of vertices, so at least ${several(wall.short, 'vertex', 'vertices')} must stay alone.`
              : size === best
                ? alone.length ? `No pairing is larger, although ${list(alone.map(letter))} ${alone.length === 1 ? 'is' : 'are'} alone. Ask why.` : 'Everyone is paired: a perfect matching.'
                : 'Tap an edge to pair its ends. The present pairing can be improved, though perhaps not by adding an edge: some pairs may have to change.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
