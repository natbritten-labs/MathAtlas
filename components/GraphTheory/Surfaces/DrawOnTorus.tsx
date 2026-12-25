'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import type { Edge, Pt } from '@/lib/graph-theory/graph';
import * as P from '@/lib/graph-theory/presets';
import { sevenOnTorus, torusCrossings, type TorusEdge } from '@/lib/graph-theory/surfaces';
import { BOLD, DemoCallout, INK, cssPoint, disc, letter, list, several, useCanvas } from '../shared/kit';
import { TorusView, stageName } from './TorusView';

interface Task {
  name: string;
  n: number;
  goal: readonly Edge[];
  at: Pt[];
  drawn: TorusEdge[];
  /** A drawing without crossings. */
  answer: { at: Pt[]; edges: TorusEdge[] };
  /** Vertices of the second kind, drawn in blue. */
  second?: number;
}

const seven = sevenOnTorus();
/** Drawing for the complete graph on n ≤ 7 vertices: the one on seven with vertices left out. */
const some = (n: number) => ({ at: seven.at.slice(0, n), edges: seven.edges.filter((e) => e.a < n && e.b < n) });
/** Four and four on a slanted net of squares: even places are houses, odd ones wells. */
function fours() {
  const name = (i: number) => (i % 2 ? 4 + (i - 1) / 2 : i / 2);
  const at: Pt[] = Array.from({ length: 8 }, () => [0, 0]);
  for (let i = 0; i < 8; i++) at[name(i)] = [((i + 0.5) / 8) % 1, ((3 * i + 0.5) / 8) % 1];
  const edges = [[1, 1 / 8, 3 / 8], [3, 3 / 8, 1 / 8]].flatMap(([k, dx, dy]) =>
    Array.from({ length: 8 }, (_, i): TorusEdge => {
      const [a, b] = [name(i), name((i + k) % 8)];
      return { a, b, turns: [Math.round(at[a][0] + dx - at[b][0]), Math.round(at[a][1] + dy - at[b][1])] };
    }),
  );
  return { at, edges };
}
const houses: Pt[] = [[0.11, 0.56], [0.71, 0.1], [0.5, 0.46], [0.8, 0.73], [0.42, 0.85], [0.23, 0.11]];
const paths = P.bipartite(3, 3).graph.edges.map(([a, b]): TorusEdge => ({ a, b, turns: a === 0 && b === 3 ? [-1, 0] : a === 1 && b === 4 ? [0, -1] : [0, 0] }));
export const TASKS = {
  wells: { name: 'Three houses, three wells', n: 6, goal: P.bipartite(3, 3).graph.edges, at: houses, drawn: paths.filter((e) => !(e.a === 1 && e.b === 4)), answer: { at: houses, edges: paths }, second: 3 },
  five: { name: 'Five, all joined', n: 5, goal: P.complete(5).graph.edges, at: some(5).at, drawn: some(5).edges.slice(0, 6), answer: some(5) },
  seven: { name: 'Seven, all joined', n: 7, goal: P.complete(7).graph.edges, at: seven.at, drawn: seven.edges.slice(0, 7), answer: seven },
  fours: { name: 'Four houses, four wells', n: 8, goal: P.bipartite(4, 4).graph.edges, at: fours().at, drawn: fours().edges.slice(0, 5), answer: fours(), second: 4 },
} satisfies Record<string, Task>;
type Name = keyof typeof TASKS;

const same = (e: { a: number; b: number }, a: number, b: number) => (e.a === a && e.b === b) || (e.a === b && e.b === a);
const floor = Math.floor;

/** A way for the edge that crosses nothing drawn so far, trying the shortest first, or null. */
export function freeWay(at: readonly Pt[], drawn: readonly TorusEdge[], a: number, b: number): TorusEdge | null {
  const ways: { e: TorusEdge; long: number }[] = [];
  for (let m = -2; m <= 2; m++) for (let n = -2; n <= 2; n++) {
    const turns = [m + Math.round(at[a][0] - at[b][0]), n + Math.round(at[a][1] - at[b][1])] as const;
    ways.push({ e: { a, b, turns }, long: Math.hypot(at[b][0] + turns[0] - at[a][0], at[b][1] + turns[1] - at[a][1]) });
  }
  ways.sort((p, q) => p.long - q.long);
  const through = (e: TorusEdge) => {
    // A straight way may not run over another vertex.
    const [dx, dy] = [at[b][0] + e.turns[0] - at[a][0], at[b][1] + e.turns[1] - at[a][1]];
    return at.some((p, v) => {
      for (let m = -3; m <= 3; m++) for (let n = -3; n <= 3; n++) {
        const [x, y] = [p[0] + m - at[a][0], p[1] + n - at[a][1]];
        const t = (x * dx + y * dy) / (dx * dx + dy * dy);
        if (t > 1e-6 && t < 1 - 1e-6 && Math.hypot(x - t * dx, y - t * dy) < (v === a || v === b ? 1e-6 : 0.02)) return true;
      }
      return false;
    });
  };
  return ways.find(({ e }) => !through(e) && torusCrossings(at, [...drawn, e]).every(({ pair }) => !pair.includes(drawn.length)))?.e ?? null;
}

export function DrawOnTorus() {
  const [name, setName] = useState<Name>('wells');
  const task: Task = TASKS[name];
  const [at, setAt] = useState<readonly Pt[]>(task.at);
  const [drawn, setDrawn] = useState<readonly TorusEdge[]>(task.drawn);
  const [tool, setTool] = useState<'draw' | 'move'>('draw');
  const [stage, setStage] = useState(2);
  const [thread, setThread] = useState<{ v: number; shift: Pt; x: number; y: number } | null>(null);
  const [picked, setPicked] = useState<{ v: number; shift: Pt } | null>(null);
  const [cursor, setCursor] = useState<{ v: number; shift: Pt } | null>(null);
  const [word, setWord] = useState('');
  const bad = useMemo(() => torusCrossings(at, drawn), [at, drawn]);
  const crossed = useMemo(() => new Set(bad.flatMap((c) => c.pair)), [bad]);
  const missing = task.goal.filter(([a, b]) => !drawn.some((e) => same(e, a, b)));
  const load = (k: Name) => (setName(k), setAt(TASKS[k].at), setDrawn(TASKS[k].drawn), setWord(''), setPicked(null), setCursor(null));
  const colour = useCallback((v: number) => (task.second && v >= task.second ? INK.other : INK.node), [task]);

  /** Draws every copy of the drawing that meets the given window, in units of the sheet. */
  const copies = useCallback(
    (ctx: CanvasRenderingContext2D, X: (u: number) => number, Y: (v: number) => number, [x0, x1, y0, y1]: number[], scale: number) => {
      drawn.forEach((e, k) => {
        const [ax, ay] = at[e.a];
        const [bx, by] = [at[e.b][0] + e.turns[0], at[e.b][1] + e.turns[1]];
        ctx.strokeStyle = crossed.has(k) ? INK.warn : '#e2e8f0';
        ctx.lineWidth = 2.4 * scale;
        for (let m = Math.ceil(x0 - Math.max(ax, bx)); m <= x1 - Math.min(ax, bx); m++) for (let n = Math.ceil(y0 - Math.max(ay, by)); n <= y1 - Math.min(ay, by); n++) {
          ctx.beginPath();
          ctx.moveTo(X(ax + m), Y(ay + n));
          ctx.lineTo(X(bx + m), Y(by + n));
          ctx.stroke();
        }
      });
      for (const { point: [px, py] } of bad) for (let m = floor(x0); m <= x1; m++) for (let n = floor(y0); n <= y1; n++) disc(ctx, X(px + m), Y(py + n), 4 * scale, INK.warn);
      at.forEach(([px, py], v) => {
        for (let m = floor(x0 - px); m <= x1 - px + 0.1; m++) for (let n = floor(y0 - py); n <= y1 - py + 0.1; n++) {
          ctx.fillStyle = colour(v);
          ctx.strokeStyle = '#0a0a1a';
          ctx.lineWidth = 2 * scale;
          ctx.beginPath();
          ctx.arc(X(px + m), Y(py + n), 12 * scale, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0a0a1a';
          ctx.font = scale === 1 ? BOLD : `700 ${Math.round(13 * scale)}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(letter(v), X(px + m), Y(py + n) + 0.5);
        }
      });
    },
    [at, drawn, bad, crossed, colour],
  );
  const seat = (w: number, h: number) => {
    const S = Math.min(w, h) / 1.45;
    return { S, X: (u: number) => w / 2 + (u - 0.5) * S, Y: (v: number) => h / 2 + (v - 0.5) * S, back: (x: number, y: number): Pt => [(x - w / 2) / S + 0.5, (y - h / 2) / S + 0.5] };
  };
  const canvas = useCanvas((ctx, w, h) => {
    const { S, X, Y, back } = seat(w, h);
    const [p, q] = [back(0, 0), back(w, h)];
    ctx.fillStyle = '#12263a';
    ctx.fillRect(X(0), Y(0), S, S);
    copies(ctx, X, Y, [p[0], q[0], p[1], q[1]], 1);
    // Everything beyond the sheet is a repeat of it.
    ctx.fillStyle = 'rgba(10, 10, 26, 0.62)';
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.rect(X(0), Y(0), S, S);
    ctx.fill('evenodd');
    // Sides that are the same line carry the same arrows.
    for (const [x0, y0, x1, y1, col, count] of [[0, 0, 1, 0, INK.pick, 1], [0, 1, 1, 1, INK.pick, 1], [0, 0, 0, 1, '#a78bfa', 2], [1, 0, 1, 1, '#a78bfa', 2]] as const) {
      ctx.strokeStyle = ctx.fillStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(X(x0), Y(y0));
      ctx.lineTo(X(x1), Y(y1));
      ctx.stroke();
      for (let i = 0; i < count; i++) {
        const [mx, my] = [X((x0 + x1) / 2) + (x1 - x0) * i * 12, Y((y0 + y1) / 2) + (y1 - y0) * i * 12];
        const [dx, dy] = [x1 - x0, y1 - y0];
        ctx.beginPath();
        ctx.moveTo(mx + 8 * dx, my + 8 * dy);
        ctx.lineTo(mx - 6 * dx - 7 * dy, my - 6 * dy - 7 * dx);
        ctx.lineTo(mx - 6 * dx + 7 * dy, my - 6 * dy + 7 * dx);
        ctx.fill();
      }
    }
    const from = thread ?? picked;
    for (const [mark, dash] of [[from, false], [cursor, true]] as const) {
      if (!mark) continue;
      ctx.strokeStyle = dash ? '#ffffff' : INK.pick;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(X(at[mark.v][0] + mark.shift[0]), Y(at[mark.v][1] + mark.shift[1]), dash ? 18 : 15, 0, 2 * Math.PI);
      ctx.stroke();
    }
    if (thread) {
      ctx.strokeStyle = INK.pick;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(X(at[thread.v][0] + thread.shift[0]), Y(at[thread.v][1] + thread.shift[1]));
      ctx.lineTo(thread.x, thread.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [copies, thread, picked, cursor, at]);

  /** All copies of vertices that can be seen, with their places on the canvas. */
  const visible = (el: HTMLCanvasElement) => {
    const { X, Y } = seat(el.clientWidth || 1, el.clientHeight || 1);
    return at.flatMap(([px, py], v) =>
      Array.from({ length: 25 }, (_, i): { v: number; shift: Pt; x: number; y: number } => {
        const shift: Pt = [(i % 5) - 2 - floor(px), floor(i / 5) - 2 - floor(py)];
        return { v, shift, x: X(px + shift[0]), y: Y(py + shift[1]) };
      }).filter((c) => c.x > -4 && c.y > -4 && c.x < el.clientWidth + 4 && c.y < el.clientHeight + 4),
    );
  };
  const find = (el: HTMLCanvasElement, x: number, y: number) => {
    const best = visible(el).reduce<{ d: number; c: ReturnType<typeof visible>[number] | null }>((b, c) => (Math.hypot(c.x - x, c.y - y) < b.d ? { d: Math.hypot(c.x - x, c.y - y), c } : b), { d: 24, c: null });
    return best.c;
  };
  const join = (p: { v: number; shift: Pt }, q: { v: number; shift: Pt }) => {
    setPicked(null);
    if (p.v === q.v) return;
    if (!task.goal.some(([a, b]) => same({ a, b }, p.v, q.v))) return setWord(`${letter(p.v)} and ${letter(q.v)} are of the same kind and need not be joined.`);
    const e: TorusEdge = { a: p.v, b: q.v, turns: [q.shift[0] - p.shift[0], q.shift[1] - p.shift[1]] };
    setWord('');
    setDrawn([...drawn.filter((o) => !same(o, p.v, q.v)), e]);
  };
  const cut = (el: HTMLCanvasElement, x: number, y: number) => {
    const { X, Y } = seat(el.clientWidth || 1, el.clientHeight || 1);
    let [best, near] = [-1, 11];
    drawn.forEach((e, k) => {
      for (let m = -3; m <= 3; m++) for (let n = -3; n <= 3; n++) {
        const [ax, ay, bx, by] = [X(at[e.a][0] + m), Y(at[e.a][1] + n), X(at[e.b][0] + e.turns[0] + m), Y(at[e.b][1] + e.turns[1] + n)];
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
        const d = Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay));
        if (d < near) [best, near] = [k, d];
      }
    });
    if (best >= 0) setDrawn(drawn.filter((_, k) => k !== best));
    setWord('');
  };
  const drag = useSinglePointerDrag<{ from: ReturnType<typeof find>; x: number; y: number; moved: boolean; home: readonly Pt[] }>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      setCursor(null);
      return { from: find(e.currentTarget as HTMLCanvasElement, x, y), x, y, moved: false, home: at };
    },
    onMove: (e, s) => {
      const [x, y] = cssPoint(e);
      if (!s.moved && Math.hypot(x - s.x, y - s.y) < 5) return;
      [s.x, s.y, s.moved] = [x, y, true];
      if (!s.from) return;
      if (tool === 'draw') return setThread({ v: s.from.v, shift: s.from.shift, x, y });
      const el = e.currentTarget as HTMLCanvasElement;
      const p = seat(el.clientWidth || 1, el.clientHeight || 1).back(x, y);
      const { v, shift } = s.from;
      setWord('');
      setAt((now) => now.map((q, i): Pt => (i === v ? [p[0] - shift[0], p[1] - shift[1]] : q)));
    },
    onEnd: (s) => {
      setThread(null);
      const el = canvas.current;
      if (!el) return;
      const here = find(el, s.x, s.y);
      if (tool === 'move') return;
      if (s.moved) return s.from && here ? join(s.from, here) : undefined;
      if (!here) return cut(el, s.x, s.y);
      if (picked) join(picked, here);
      else setPicked(here);
    },
    onCancel: (s) => (setThread(null), setAt(s.home)),
  });
  const onKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const el = e.currentTarget;
    const all = visible(el);
    const now = all.find((c) => cursor && c.v === cursor.v && c.shift[0] === cursor.shift[0] && c.shift[1] === cursor.shift[1]) ?? find(el, el.clientWidth / 2, el.clientHeight / 2) ?? all[0];
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!now) return;
    if (dir && e.shiftKey) {
      setWord('');
      setAt(at.map((q, i): Pt => (i === now.v ? [q[0] + 0.02 * dir[0], q[1] + 0.02 * dir[1]] : q)));
    } else if (dir) {
      let [best, least] = [now, Infinity];
      for (const c of all) {
        const [dx, dy] = [c.x - now.x, c.y - now.y];
        const along = dx * dir[0] + dy * dir[1];
        const cost = along + 2.5 * Math.abs(dx * dir[1] + dy * dir[0]);
        if (along > 1 && cost < least) [best, least] = [c, cost];
      }
      setCursor(cursor ? best : now);
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (picked) join(picked, now);
      else setPicked(now);
    } else if (e.key === 'Escape') setPicked(null);
    else return;
    e.preventDefault();
  };
  const next = () => {
    for (const [a, b] of missing) {
      const e = freeWay(at, drawn, a, b);
      if (e) return setDrawn([...drawn, e]), setWord(`${letter(a)} and ${letter(b)} are joined now${e.turns[0] || e.turns[1] ? ', by a way that leaves the sheet on one side and comes back on the other' : ''}.`);
    }
    setWord('None of the missing edges has a free straight way at the moment. Take an edge away, or move a vertex.');
  };
  const done = !missing.length && !bad.length;
  const rest = missing.map(([a, b]) => `${letter(a)}${letter(b)}`);
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={canvas}
          {...drag}
          tabIndex={0}
          data-keyboard-scope
          role="application"
          aria-label="The torus as a square sheet, with repeats of it all round. Arrow keys go from vertex to vertex, also outside the sheet, Enter chooses the two ends of an edge, Shift with an arrow moves a vertex."
          onKeyDown={onKeyDown}
          onBlur={() => setCursor(null)}
          className="block h-[360px] w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[430px]"
          style={{ background: INK.background, touchAction: 'pinch-zoom' }}
        />
        <TorusView
          version={copies}
          stage={stage}
          height={380}
          label="The same drawing on the sheet rolled up into a torus."
          paint={(ctx, size) => {
            ctx.fillStyle = '#16324a';
            ctx.fillRect(0, 0, size, size);
            for (const [c, r] of [[INK.pick, [0, 0, size, 6]], [INK.pick, [0, size - 6, size, 6]], ['#a78bfa', [0, 0, 6, size]], ['#a78bfa', [size - 6, 0, 6, size]]] as const) {
              ctx.fillStyle = c;
              ctx.fillRect(r[0], r[1], r[2], r[3]);
            }
            copies(ctx, (u) => u * size, (v) => v * size, [-0.1, 1.1, -0.1, 1.1], 2.2);
          }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Graph" value={name} onValueChange={load} options={(Object.keys(TASKS) as Name[]).map((k) => ({ value: k, label: TASKS[k].name }))} />
        <div className="flex flex-wrap gap-2">
          <OptionGroup aria-label="Tool" value={tool} onValueChange={setTool} options={[{ value: 'draw', label: 'Draw' }, { value: 'move', label: 'Move' }]} />
          <ActionButton primary onClick={next} disabled={!missing.length}>Draw one for me</ActionButton>
          <ActionButton onClick={() => (setAt(task.answer.at), setDrawn(task.answer.edges), setWord(''))} disabled={done}>Show a whole drawing</ActionButton>
          <ActionButton onClick={() => (setDrawn([]), setWord(''))} disabled={!drawn.length}>Clear</ActionButton>
        </div>
        <LabeledSlider label="Roll the sheet up" value={stage} displayValue={stageName(stage)} min={0} max={2} step={0.02} onValueChange={setStage} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${task.goal.length - missing.length} of ${task.goal.length}`} label="edges drawn" />
          <DemoStat value={bad.length} label={bad.length === 1 ? 'crossing' : 'crossings'} alarming={bad.length > 0} />
          <DemoStat value={done ? 'yes' : 'not yet'} label="complete, with no crossing" />
        </div>
        <DemoCallout tone={bad.length ? 'rose' : undefined}>
          {word
            || (done
              ? 'Every edge is there and none cross. In the plane this graph cannot be drawn like that.'
              : bad.length
                ? `${several(bad.length, 'crossing', 'crossings')}. Tap an edge to take it away, or draw it again another way.`
                : `Drag from one vertex to another. To go off the edge of the sheet, drag to one of the dim repeats. Still to draw: ${rest.length > 6 ? `${rest.slice(0, 5).join(', ')} and ${rest.length - 5} more` : list(rest)}.`)}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
