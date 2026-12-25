'use client';

import React, { useMemo, useState } from 'react';
import { Delaunay } from 'd3';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { degrees, makeGraph, withoutVertex, type Graph, type Pt } from '@/lib/graph-theory/graph';
import { weakPoints } from '@/lib/graph-theory/connectivity';
import { coins } from '@/lib/graph-theory/planarity';
import { intoDisc, slide, type Coin } from '@/lib/graph-theory/packing';
import * as P from '@/lib/graph-theory/presets';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, clamp, cssPoint, piece, useCanvas } from '../shared/kit';

interface Sheet {
  graph: Graph;
  /** Where each vertex was before the coins were laid, in the unit square. */
  from: Pt[];
}
const fromPoints = (points: Pt[]): Graph => {
  const t = Delaunay.from(points as [number, number][]).triangles;
  const pairs: number[][] = [];
  for (let i = 0; i < t.length; i += 3) pairs.push([t[i], t[i + 1]], [t[i + 1], t[i + 2]], [t[i + 2], t[i]]);
  return makeGraph(points.length, pairs);
};
/** Points at random, but none too near another, joined into triangles. */
export function randomSheet(n: number, seed: number): Sheet {
  const rand = makeRandom(seed);
  const from: Pt[] = [];
  for (let k = 0; k < n; k++) {
    let [best, room]: [Pt, number] = [[rand(), rand()], -1];
    for (let j = 0; j < 6; j++) {
      const p: Pt = [rand(), rand()];
      const d = Math.min(1, ...from.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1])));
      if (d > room) [best, room] = [p, d];
    }
    from.push(best);
  }
  return { graph: fromPoints(from), from };
}
/** A square sheet of equal coins, packed as in a honeycomb, each touching its neighbours. */
export function honeycomb(n: number): Sheet {
  const w = Math.max(3, Math.round(Math.sqrt(n * 0.87)));
  const h = Math.max(3, Math.round(w / 0.87));
  const from: Pt[] = [];
  const pairs: number[][] = [];
  const id = (i: number, j: number) => j * w + i;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    from.push([(i + (j % 2) / 2) / (w - 0.5), j / (h - 1)]);
    if (i + 1 < w) pairs.push([id(i, j), id(i + 1, j)]);
    if (j + 1 < h) {
      pairs.push([id(i, j), id(i, j + 1)]);
      const k = j % 2 ? i + 1 : i - 1;
      if (k >= 0 && k < w) pairs.push([id(i, j), id(k, j + 1)]);
    }
  }
  return { graph: makeGraph(w * h, pairs), from };
}
const solid = (d: P.Drawn): Sheet => ({ graph: d.graph, from: d.at.map(([x, y]): Pt => [(x + 1) / 2, (y + 1) / 2]) });
const KINDS = { sheet: 'Square sheet', chance: 'By chance', icosa: 'Icosahedron', dodeca: 'Dodecahedron', town: 'A small town' } as const;
type Kind = keyof typeof KINDS;
const make = (kind: Kind, n: number, seed: number): Sheet => (kind === 'sheet' ? honeycomb(n) : kind === 'chance' ? randomSheet(n, seed) : solid(kind === 'icosa' ? P.icosahedron() : kind === 'dodeca' ? P.dodecahedron() : P.grid(6, 5)));
const pack = (g: Graph) => intoDisc(coins(g)!);

export function TouchingCoins() {
  const [kind, setKind] = useState<Kind>('sheet');
  const [n, setN] = useState(150);
  const [seed, setSeed] = useState(3);
  const [sheet, setSheet] = useState<Sheet>(() => honeycomb(150));
  const [list, setList] = useState<Coin[]>(() => pack(sheet.graph));
  const [full, setFull] = useState(100);
  const [paint, setPaint] = useState<'check' | 'count'>('check');
  const [held, setHeld] = useState(false);
  const { graph, from } = sheet;
  const degree = useMemo(() => degrees(graph), [graph]);
  const load = (s: Sheet) => (setSheet(s), setList(pack(s.graph)), setHeld(false));
  const seat = (w: number, h: number) => ({ cx: w / 2, cy: h / 2, R: Math.max(1, Math.min(w, h) / 2 - 14) });
  const canvas = useCanvas((ctx, w, h) => {
    const { cx, cy, R } = seat(w, h);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    const size = full / 100;
    list.forEach((c, v) => {
      if (c.r * R < 0.3) return;
      const filler = v >= graph.n;
      const r = Math.max(filler ? 0 : 2.5, c.r * R * size);
      if (r <= 0) return;
      const [x, y] = [cx + c.x * R, cy + c.y * R];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      if (filler) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        return;
      }
      const light = (Math.floor(from[v][0] * 3.999) + Math.floor(from[v][1] * 3.999)) % 2 === 0;
      const base = paint === 'count' ? piece(clamp(degree[v], 1, 8) - 1) : light ? INK.node : '#0e7490';
      ctx.fillStyle = base;
      ctx.fill();
      if (r > 5) {
        const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r);
        g.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
        g.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
        g.addColorStop(1, 'rgba(2, 6, 23, 0.35)');
        ctx.fillStyle = g;
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(2, 6, 23, 0.6)';
      ctx.lineWidth = Math.min(1, r / 6);
      ctx.stroke();
    });
    ctx.strokeStyle = full > 75 ? 'rgba(2, 6, 23, 0.55)' : 'rgba(226, 232, 240, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (const [a, b] of graph.edges) {
      if (Math.min(list[a].r, list[b].r) * R < 1.2) continue;
      ctx.moveTo(cx + list[a].x * R, cy + list[a].y * R);
      ctx.lineTo(cx + list[b].x * R, cy + list[b].y * R);
    }
    ctx.stroke();
  }, [list, graph, full, paint, degree, from]);

  const inside = (x: number, y: number): Pt => {
    const el = canvas.current!;
    const { cx, cy, R } = seat(el.clientWidth, el.clientHeight);
    const p = [(x - cx) / R, (y - cy) / R];
    const long = Math.hypot(p[0], p[1]);
    const cap = Math.min(1, 0.93 / (long || 1));
    return [p[0] * cap, p[1] * cap];
  };
  const remove = (p: Pt) => {
    const v = list.findIndex((c, i) => i < graph.n && Math.hypot(c.x - p[0], c.y - p[1]) < c.r);
    if (v < 0) return;
    const next = withoutVertex(graph, v);
    if (next.n < 4 || weakPoints(next).cutVertices.length || weakPoints(next).bridges.length || degrees(next).some((d) => d < 2)) return setHeld(true);
    load({ graph: next, from: from.filter((_, i) => i !== v) });
  };
  const drag = useSinglePointerDrag<{ x: number; y: number; moved: boolean }>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      return { x, y, moved: false };
    },
    onMove: (e, s) => {
      const [x, y] = cssPoint(e);
      if (!s.moved && Math.hypot(x - s.x, y - s.y) < 5) return;
      const [a, b] = [inside(s.x, s.y), inside(x, y)];
      setList((l) => slide(l, a, b));
      [s.x, s.y, s.moved] = [x, y, true];
    },
    onEnd: (s) => {
      if (!s.moved && canvas.current) remove(inside(s.x, s.y));
    },
  });
  return (
    <DemoFrame>
      <canvas
        ref={canvas}
        {...drag}
        tabIndex={0}
        data-keyboard-scope
        role="application"
        aria-label="Coins in a disc, one for each vertex, touching where there is an edge. Arrow keys push them about, Delete takes the middle coin away."
        onKeyDown={(e) => {
          const d = { ArrowLeft: [-0.08, 0], ArrowRight: [0.08, 0], ArrowUp: [0, -0.08], ArrowDown: [0, 0.08] }[e.key];
          if (d) setList((l) => slide(l, [0, 0], [d[0], d[1]]));
          else if (e.key === 'Delete' || e.key === 'Backspace') remove([0, 0]);
          else return;
          e.preventDefault();
        }}
        className="block h-[370px] w-full cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 active:cursor-grabbing sm:h-[600px]"
        style={{ background: INK.background, touchAction: 'pinch-zoom' }}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Graph" value={kind} onValueChange={(k) => (setKind(k), load(make(k, n, seed)))} options={(Object.keys(KINDS) as Kind[]).map((k) => ({ value: k, label: KINDS[k] }))} />
          <ActionButton onClick={() => (setSeed(seed + 1), setKind('chance'), load(randomSheet(n, seed + 1)))}>Another by chance</ActionButton>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Size of the coins" value={full} displayValue={`${full}%`} min={0} max={100} step={5} onValueChange={setFull} />
          {(kind === 'sheet' || kind === 'chance') && <LabeledSlider label="Vertices, about" value={n} displayValue={String(n)} min={12} max={200} step={1} onValueChange={(v) => (setN(v), load(make(kind, v, seed)))} />}
        </div>
        <OptionGroup aria-label="Colours" value={paint} onValueChange={setPaint} options={[{ value: 'check', label: 'Squares of the first sheet' }, { value: 'count', label: 'Number of neighbours' }]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={graph.n} label="coins, one for each vertex" />
          <DemoStat value={graph.edges.length} label="places where two touch, one for each edge" />
        </div>
        <DemoCallout>
          {held
            ? 'That coin has to stay. Without it the others would come apart or hang by a single touch.'
            : full < 60
              ? 'With the coins small you see the graph itself. Its edges are straight and none cross.'
              : kind === 'sheet'
                ? 'These coins began as a square sheet of equal coins, coloured like a chessboard. In the disc they have different sizes, yet each still touches the same neighbours. Drag to push them about.'
                : 'Two coins touch exactly when there is an edge between them. Drag to push the coins about, or tap one to take it away and have the rest laid again.'}
        </DemoCallout>
        {list.length > graph.n + 1 && <DemoNote>Dashed circles are fillers for faces with more than three sides. They belong to no vertex.</DemoNote>}
      </DemoControls>
    </DemoFrame>
  );
}
