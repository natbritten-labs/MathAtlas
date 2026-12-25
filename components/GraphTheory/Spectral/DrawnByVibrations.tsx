'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { makeGraph, type Graph } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { eigen } from '@/lib/graph-theory/spectral';
import { laplacian } from '@/lib/graph-theory/trees';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, cssPoint, useCanvas, useSimLoop, useStill } from '../shared/kit';

const tube = (round: number, long: number) =>
  makeGraph(round * long, Array.from({ length: round * long }, (_, i) => [[i, Math.floor(i / round) * round + ((i + 1) % round)], ...(i + round < round * long ? [[i, i + round]] : [])]).flat());

const SHAPES = {
  football: ['Sixty dots', P.football, 'Out comes a football. The list of edges says nothing about pentagons, a sphere or space, and yet the three slowest vibrations know.'],
  dodeca: ['Twenty dots', () => P.dodecahedron().graph, 'Twenty vertices with three neighbours each turn out to be the corners of a dodecahedron, and a perfectly regular one.'],
  sheet: ['A net', () => P.grid(8, 8).graph, 'A square net, bent like a saddle. The first two vibrations run along its two sides, and the third is their product, which bends it.'],
  tube: ['A tube', () => tube(12, 7), 'A tube of seven rings. Two of the three vibrations go round it, and one goes along it.'],
  tree: ['A tree', () => makeGraph(31, Array.from({ length: 30 }, (_, i) => [Math.floor(i / 2), i + 1])), 'A tree has no loops to spread out. Its slowest vibrations push the large branches apart and leave the twigs crowded together.'],
} as const;
type Shape = keyof typeof SHAPES;
type P3 = [number, number, number];

/** Columns of length one with sum zero, as eigenvectors have, but made by chance. */
function jumble(n: number, seed: number): P3[] {
  const rand = makeRandom(seed);
  const cols = [0, 1, 2].map(() => {
    const c = Array.from({ length: n }, () => rand() - 0.5);
    const mean = c.reduce((s, v) => s + v, 0) / n;
    const size = Math.hypot(...c.map((v) => v - mean));
    return c.map((v) => (v - mean) / size);
  });
  return cols[0].map((_, v) => [cols[0][v], cols[1][v], cols[2][v]]);
}
/** The sum of the squares of all edge lengths. */
export const pull = (g: Graph, at: readonly (readonly number[])[]) => g.edges.reduce((s, [a, b]) => s + at[a].reduce((t, x, i) => t + (x - at[b][i]) ** 2, 0), 0);

export function DrawnByVibrations() {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [shape, setShape] = useState<Shape>('football');
  const [first, setFirst] = useState(1);
  const [sorted, setSorted] = useState(false);
  const graph = useMemo(() => SHAPES[shape][1](), [shape]);
  const { values, vectors } = useMemo(() => eigen(laplacian(graph)), [graph]);
  const mess = useMemo(() => jumble(graph.n, 5), [graph]);
  const aim = useMemo(() => (sorted ? Array.from({ length: graph.n }, (_, v): P3 => [vectors[first][v], vectors[first + 1][v], vectors[first + 2][v]]) : mess), [sorted, vectors, first, mess, graph]);
  const [at, setAt] = useState<P3[]>(mess);
  const [view, setView] = useState<[number, number]>([0.5, 0.35]);
  const [held, setHeld] = useState(false);
  const now = at.length === graph.n ? at : mess;
  const settled = now === aim;
  useSimLoop((dt) => {
    if (!settled) {
      const u = 1 - Math.exp(-3.5 * dt);
      const next = now.map((p, v): P3 => [0, 1, 2].map((i) => p[i] + u * (aim[v][i] - p[i])) as P3);
      setAt(Math.max(...next.map((p, v) => Math.hypot(...p.map((x, i) => x - aim[v][i])))) < 1e-3 ? aim : next);
    }
    if (!held && !still) setView(([a, b]) => [a + 0.3 * dt, b]);
  }, !still || !settled, box);
  const arrange = (on: boolean, k = first) => {
    setSorted(on);
    setFirst(k);
  };
  const canvas = useCanvas((ctx, w, h) => {
    const [ca, sa, cb, sb] = [Math.cos(view[0]), Math.sin(view[0]), Math.cos(view[1]), Math.sin(view[1])];
    const reach = Math.max(...now.map((p) => Math.hypot(...p)));
    const s = (Math.min(w, h) / 2 - 22) / reach;
    const pts = now.map(([x, y, z]) => {
      const [u, d] = [ca * x + sa * z, -sa * x + ca * z];
      return [w / 2 + s * u, h / 2 + s * (cb * y - sb * d), (sb * y + cb * d) / reach];
    });
    const deep = (d: number) => 0.28 + 0.72 * (0.5 + 0.5 * d);
    ctx.lineCap = 'round';
    for (const [a, b] of [...graph.edges].sort((e, f) => pts[e[0]][2] + pts[e[1]][2] - pts[f[0]][2] - pts[f[1]][2])) {
      const d = (pts[a][2] + pts[b][2]) / 2;
      ctx.strokeStyle = `rgba(148, 163, 184, ${deep(d).toFixed(3)})`;
      ctx.lineWidth = 1 + 1.6 * deep(d);
      ctx.beginPath();
      ctx.moveTo(pts[a][0], pts[a][1]);
      ctx.lineTo(pts[b][0], pts[b][1]);
      ctx.stroke();
    }
    const most = Math.max(...vectors[first].map(Math.abs));
    for (const v of [...pts.keys()].sort((a, b) => pts[a][2] - pts[b][2])) {
      const c = vectors[first][v] / most;
      ctx.globalAlpha = deep(pts[v][2]);
      ctx.fillStyle = Math.abs(c) < 0.08 ? '#cbd5e1' : c > 0 ? INK.pick : INK.other;
      ctx.beginPath();
      ctx.arc(pts[v][0], pts[v][1], 3 + 4 * deep(pts[v][2]), 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }, [now, view, graph, vectors, first]);
  const turn = (dx: number, dy: number) => setView(([a, b]) => [a + dx, Math.max(-1.5, Math.min(1.5, b + dy))]);
  const drag = useSinglePointerDrag<{ x: number; y: number }>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      setHeld(true);
      return { x, y };
    },
    onMove: (e, s) => {
      const [x, y] = cssPoint(e);
      turn((x - s.x) / 120, (y - s.y) / 120);
      [s.x, s.y] = [x, y];
    },
    onEnd: () => setHeld(false),
    onCancel: () => setHeld(false),
  });
  const least = values[first] + values[first + 1] + values[first + 2];
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas
          ref={canvas}
          {...drag}
          tabIndex={0}
          role="application"
          data-keyboard-scope
          aria-label={`${graph.n} vertices in space, ${sorted ? 'placed by three vibrations' : 'in a jumble'}. Drag or use the arrow keys to turn it.`}
          onKeyDown={(e) => {
            const by = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
            if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
            e.preventDefault();
            turn(by[0], by[1]);
          }}
          className="block h-[340px] w-full cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 active:cursor-grabbing sm:h-[460px]"
          style={{ background: INK.background, touchAction: 'pan-y pinch-zoom' }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Graph" value={shape} onValueChange={(k) => (setShape(k), arrange(false, 1))} options={(Object.keys(SHAPES) as Shape[]).map((k) => ({ value: k, label: SHAPES[k][0] }))} />
        <ActionButton primary onClick={() => arrange(!sorted)}>{sorted ? 'Jumble them again' : 'Let the vibrations place them'}</ActionButton>
        <LabeledSlider label="Vibrations used, from the slowest" value={first} displayValue={`${first}, ${first + 1} and ${first + 2}`} min={1} max={Math.min(12, graph.n - 3)} step={1} onValueChange={(k) => arrange(true, k)} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={pull(graph, now).toFixed(2)} label="sum of the squares of the edge lengths" />
          <DemoStat value={least.toFixed(2)} label="sum of the three eigenvalues" />
        </div>
        <DemoCallout>
          {!sorted
            ? `${graph.n} vertices thrown down at random, and all that is known is who is joined to whom. Let three vibrations of the graph give each vertex its three coordinates.`
            : first === 1
              ? SHAPES[shape][2]
              : 'Faster vibrations send neighbours to opposite sides, so the edges grow long and the picture folds up. The two numbers agree for every choice, once the vertices have come to rest.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
