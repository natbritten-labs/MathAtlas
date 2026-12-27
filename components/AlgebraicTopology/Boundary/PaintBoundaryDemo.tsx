'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { addTo, boundary, combine, orderOf, quotient, type Column } from '@/lib/algebraic-topology/algebra';
import { complexOf, gluedSquare, keyOf } from '@/lib/algebraic-topology/simplicial';
import { arrow, Callout, disc, INK, Key, label, Legend, line, plural, signed, SMALL, Stage } from '../shared/kit';

const N = 4;
const KINDS = [
  { id: 'sheet', name: 'Plain sheet', across: 'open', upwards: 'open' },
  { id: 'torus', name: 'Torus', across: 'straight', upwards: 'straight' },
  { id: 'mobius', name: 'Möbius band', across: 'flipped', upwards: 'open' },
  { id: 'klein', name: 'Klein bottle', across: 'flipped', upwards: 'straight' },
] as const;
type P = [number, number];
/** The triangles of the grid as drawn, all listed anticlockwise. */
const DRAWN: P[][] = Array.from({ length: N * N }, (_, k) => {
  const [i, j] = [Math.floor(k / N), k % N];
  return [[[i, j], [i + 1, j], [i + 1, j + 1]], [[i, j], [i + 1, j + 1], [i, j + 1]]] as P[][];
}).flat();
const EDGES: [P, P][] = [];
for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) for (const [a, b] of [[1, 0], [0, 1], [1, 1]]) if (i + a <= N && j + b <= N) EDGES.push([[i, j], [i + a, j + b]]);
const parity = (v: readonly number[]) => v.reduce((s, x, i) => s * v.slice(i + 1).reduce((t, y) => (y < x ? -t : t), 1), 1);
/** Paint triangles, and the edges left over at the rim light up; or lay edges yourself and ask what they surround. */
export function PaintBoundaryDemo() {
  const [kind, setKind] = useState<(typeof KINDS)[number]['id']>('sheet');
  const [tool, setTool] = useState<'plus' | 'minus' | 'edge'>('plus');
  const { across, upwards } = KINDS.find((k) => k.id === kind)!;
  const { c, faces, edges, name, classes } = useMemo(() => {
    const facets = gluedSquare(N, across, upwards);
    const complex = complexOf(facets);
    // The first corner of each drawn triangle pair tells the glued name of every grid point.
    const names = new Map<string, number>();
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const [t, u] = [facets[2 * (i * N + j)], facets[2 * (i * N + j) + 1]];
      ([[i, j, t[0]], [i + 1, j, t[1]], [i + 1, j + 1, t[2]], [i, j + 1, u[1]]] as const).forEach(([x, y, v]) => names.set(`${x},${y}`, v));
    }
    const of = ([x, y]: P) => names.get(`${x},${y}`)!;
    const up = (v: number[]) => v.slice().sort((a, b) => a - b);
    return {
      c: complex,
      name: of,
      faces: DRAWN.map((t) => { const v = t.map(of); return { at: complex.index[2].get(keyOf(up(v)))!, sign: parity(v) }; }),
      edges: EDGES.map(([a, b]) => ({ at: complex.index[1].get(keyOf(up([of(a), of(b)])))!, sign: of(a) < of(b) ? 1 : -1 })),
      classes: quotient(complex.sizes[1], complex.d[2]),
    };
  }, [across, upwards]);
  const [paint, setPaint] = useState<Map<number, number>>(() => new Map([2, 3, 10, 11, 12, 13, 18, 19, 20, 29, 21, 28].map((t) => [t, 1])));
  const [laid, setLaid] = useState<Map<number, number>>(new Map());
  const chain = useMemo(() => {
    const two: Column = new Map();
    paint.forEach((v, t) => addTo(two, new Map([[faces[t].at, faces[t].sign]]), v));
    const one = boundary(c, 2, two);
    laid.forEach((v, e) => addTo(one, new Map([[edges[e].at, edges[e].sign]]), v));
    return one;
  }, [paint, laid, c, faces, edges]);
  const ends = useMemo(() => boundary(c, 1, chain), [c, chain]);
  const place = combine(classes, [...chain].map(([e, v]) => [classes.places[e], v] as const));
  const order = orderOf(classes, place);
  const change = (m: Map<number, number>, k: number, by: number) => {
    const next = new Map(m);
    const v = Math.max(-3, Math.min(3, (m.get(k) ?? 0) + by));
    if (v) next.set(k, v);
    else next.delete(k);
    return next;
  };
  const clear = () => {
    setPaint(new Map());
    setLaid(new Map());
  };
  const box = (w: number, h: number) => {
    const k = Math.min(w - 70, h - 60) / N;
    return { k, X: (x: number) => w / 2 + k * (x - N / 2), Y: (y: number) => h / 2 - k * (y - N / 2) };
  };
  const last = useRef(-1);
  const all = paint.size === DRAWN.length && [...paint.values()].every((v) => v === 1);
  const closed = ends.size === 0;
  return (
    <DemoFrame>
      <Stage
        label={`A sheet of triangles. ${chain.size} edges are lit.`}
        height={(w) => Math.min(520, Math.max(330, w * 0.62))}
        draw={(ctx, w, h) => {
          const { k, X, Y } = box(w, h);
          DRAWN.forEach((t, i) => {
            const v = paint.get(i) ?? 0;
            ctx.fillStyle = v > 0 ? INK.fill : v < 0 ? INK.wrong : '#1e1b2e';
            ctx.globalAlpha = v ? 0.25 + 0.15 * Math.abs(v) : 1;
            ctx.beginPath();
            t.forEach(([x, y], j) => (j ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
            ctx.fill();
            ctx.globalAlpha = 1;
            if (!v) return;
            const [mx, my] = [0, 1].map((a) => (t[0][a] + t[1][a] + t[2][a]) / 3);
            const r = k * 0.13;
            const s = Math.sign(v);
            ctx.strokeStyle = INK.law;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(X(mx), Y(my), r, 0.6, 5.6);
            ctx.stroke();
            const a = s > 0 ? 0.6 : 5.6;
            const tip = r * 0.75;
            const [px, py] = [X(mx) + r * Math.cos(a), Y(my) + r * Math.sin(a)];
            const [dx, dy] = [s * Math.sin(a), -s * Math.cos(a)];
            ctx.fillStyle = INK.law;
            ctx.beginPath();
            ctx.moveTo(px + dx * tip, py + dy * tip);
            ctx.lineTo(px + dy * tip * 0.6, py - dx * tip * 0.6);
            ctx.lineTo(px - dy * tip * 0.6, py + dx * tip * 0.6);
            ctx.fill();
            if (Math.abs(v) > 1) label(ctx, String(Math.abs(v)), X(mx), Y(my), INK.law, 'center', SMALL);
          });
          EDGES.forEach(([a, b]) => line(ctx, X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), 'rgba(148, 163, 184, 0.35)', 1));
          EDGES.forEach(([a, b], e) => {
            const v = (chain.get(edges[e].at) ?? 0) * edges[e].sign;
            if (!v) return;
            const [p, q] = v > 0 ? [a, b] : [b, a];
            const m = (t: number): [number, number] => [X(p[0] + t * (q[0] - p[0])), Y(p[1] + t * (q[1] - p[1]))];
            line(ctx, ...m(0), ...m(1), INK.loop, 2 + 1.6 * Math.abs(v));
            arrow(ctx, ...m(0.5), ...m(0.66), INK.loop, 3, 12);
            if (Math.abs(v) > 1) label(ctx, `${Math.abs(v)}`, ...m(0.36), INK.loop, 'center');
          });
          for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
            const v = ends.get(name([i, j])) ?? 0;
            disc(ctx, X(i), Y(j), v ? 9 : 3, v ? INK.wrong : INK.mute);
            if (v) label(ctx, signed(v, true), X(i), Y(j) - 17, INK.wrong, 'center');
          }
          const side = (x0: number, y0: number, x1: number, y1: number, colour: string) => arrow(ctx, X(x0), Y(y0), X(x1), Y(y1), colour, 2.5, 11);
          if (across !== 'open') {
            side(-0.22, 1.5, -0.22, 2.5, INK.hollow);
            if (across === 'flipped') side(N + 0.22, 2.5, N + 0.22, 1.5, INK.hollow);
            else side(N + 0.22, 1.5, N + 0.22, 2.5, INK.hollow);
          }
          if (upwards !== 'open') {
            side(1.5, -0.2, 2.5, -0.2, INK.twist);
            side(1.5, N + 0.2, 2.5, N + 0.2, INK.twist);
          }
        }}
        pointer={{
          start: (x, y, w, h) => {
            const { k, X, Y } = box(w, h);
            const [u, v] = [(x - X(0)) / k, (Y(0) - y) / k];
            if (tool === 'edge') {
              const d = EDGES.map(([a, b]) => {
                const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
                const t = Math.max(0, Math.min(1, ((u - a[0]) * dx + (v - a[1]) * dy) / (dx * dx + dy * dy)));
                return Math.hypot(u - a[0] - t * dx, v - a[1] - t * dy);
              });
              const e = d.indexOf(Math.min(...d));
              if (d[e] < 0.3) setLaid(change(laid, e, (laid.get(e) ?? 0) === 1 ? -2 : 1));
              return null;
            }
            const hit = (px: number, py: number) => {
              const [i, j] = [Math.floor(px), Math.floor(py)];
              return i < 0 || j < 0 || i >= N || j >= N ? -1 : 2 * (i * N + j) + (py - j > px - i ? 1 : 0);
            };
            const first = hit(u, v);
            if (first >= 0) setPaint((m) => change(m, first, tool === 'plus' ? 1 : -1));
            last.current = first;
            return 0;
          },
          move: (_, x, y, w, h) => {
            const { k, X, Y } = box(w, h);
            const [u, v] = [(x - X(0)) / k, (Y(0) - y) / k];
            const [i, j] = [Math.floor(u), Math.floor(v)];
            const t = i < 0 || j < 0 || i >= N || j >= N ? -1 : 2 * (i * N + j) + (v - j > u - i ? 1 : 0);
            if (t < 0 || t === last.current) return;
            last.current = t;
            const goal = tool === 'plus' ? 1 : -1;
            setPaint((m) => new Map(m).set(t, goal));
          },
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="How the sides are glued" value={kind} onValueChange={setKind} options={KINDS.map((k) => ({ value: k.id, label: k.name }))} />
        <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'plus', label: 'Paint, turning left' }, { value: 'minus', label: 'Paint, turning right' }, { value: 'edge', label: 'Lay single edges' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { setLaid(new Map()); setPaint(new Map(DRAWN.map((_, i) => [i, 1]))); }}>Paint everything</ActionButton>
          <ActionButton onClick={() => { setPaint(new Map()); setLaid(new Map(EDGES.flatMap(([a, b], e) => (a[1] === 2 && b[1] === 2 ? [[e, 1] as [number, number]] : [])))); }}>Lay a line across</ActionButton>
          <ActionButton onClick={clear}>Clear</ActionButton>
        </div>
        <Legend><Key colour={INK.fill}>turning left</Key><Key colour={INK.wrong}>turning right</Key><Key colour={INK.loop}>the boundary: edges that do not cancel</Key></Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={plural(chain.size, 'edge')} label="in the boundary, plus what you laid" tone="amber" />
          <DemoStat value={closed ? 'none' : ends.size} label="corners where the edges have an end" alarming={!closed} />
        </div>
        <Callout>
          {!closed ? 'The edges stop somewhere: at the orange corners more runs in than out, or the other way round. A chain with ends surrounds nothing.'
            : chain.size === 0 ? (all ? 'Every edge is used twice, once each way, and all of it cancels. The sheet has become a closed surface with nothing left over: that is what a class of dimension two is.' : 'Nothing is lit. Paint some triangles.')
              : order === 1 ? `The lit edges have no ends${laid.size ? ', and they are the rim of some painted patch, even if you have not painted it' : ', and never will have, however you paint. The boundary of a boundary is zero'}.`
                : order === 0 ? 'The lit edges have no ends, yet no patch has them as its rim, and no patch has any multiple of them. They go round a hole.' : `The lit edges have no ends and are not the rim of any patch. Taken ${order === 2 ? 'twice' : `${order} times`}, they are.`}
          {all && across === 'flipped' ? ' On this surface the seam that was glued with a flip does not cancel: the arrows on its two sides agree, so each of its edges counts twice.' : ''}
        </Callout>
        <DemoNote>Neighbouring triangles that turn the same way run along their common edge in opposite directions, so that edge drops out. Points and edges on sides with matching arrows are the same points and edges.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
