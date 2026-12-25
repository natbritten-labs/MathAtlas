'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { makeGraph, neighbours, twoSides, type Graph } from '@/lib/graph-theory/graph';
import { completePath } from '@/lib/graph-theory/tours';
import { DemoCallout, INK, cssPoint, letter, several, useCanvas, useSimLoop, useStill } from '../shared/kit';

type V3 = [number, number, number];
const PHI = (1 + Math.sqrt(5)) / 2;
const signs = [-1, 1];
const cube: V3[] = signs.flatMap((x) => signs.flatMap((y) => signs.map((z): V3 => [x, y, z])));
const turned = (p: V3): V3[] => [p, [p[1], p[2], p[0]], [p[2], p[0], p[1]]];
const SOLIDS: Record<string, { name: string; points: V3[]; edge: number }> = {
  dodeca: { name: 'Dodecahedron', edge: 2 / PHI, points: [...cube, ...signs.flatMap((a) => signs.flatMap((b) => turned([0, a / PHI, b * PHI])))] },
  cube: { name: 'Cube', edge: 2, points: cube },
  icosa: { name: 'Icosahedron', edge: 2, points: signs.flatMap((a) => signs.flatMap((b) => turned([0, a, b * PHI]))) },
  rhombic: { name: 'Rhombic dodecahedron', edge: Math.sqrt(3), points: [...cube, ...signs.flatMap((a) => turned([2 * a, 0, 0]))] },
};
type Solid = 'dodeca' | 'cube' | 'icosa' | 'rhombic';

export function solidGraph(name: string): Graph {
  const { points, edge } = SOLIDS[name];
  return makeGraph(points.length, points.flatMap((p, i) => points.flatMap((q, j) => (i < j && Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - edge) < 1e-6 ? [[i, j]] : []))));
}

const spin = ([x, y, z]: V3, m: number[]): V3 => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
const times = (a: number[], b: number[]) => Array.from({ length: 9 }, (_, k) => [0, 1, 2].reduce((s, i) => s + a[3 * Math.floor(k / 3) + i] * b[3 * i + (k % 3)], 0));
const about = (dx: number, dy: number) => times([1, 0, 0, 0, Math.cos(dy), -Math.sin(dy), 0, Math.sin(dy), Math.cos(dy)], [Math.cos(dx), 0, Math.sin(dx), 0, 1, 0, -Math.sin(dx), 0, Math.cos(dx)]);

export function HamiltonianPathExplorer() {
  const [solid, setSolid] = useState<Solid>('dodeca');
  const [turn, setTurn] = useState(() => about(0.45, 0.35));
  const [way, setWay] = useState<readonly number[]>([]);
  const [hint, setHint] = useState<'' | 'yes' | 'none' | 'unknown'>('');
  const still = useStill();
  const [idle, setIdle] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const graph = useMemo(() => solidGraph(solid), [solid]);
  const adj = useMemo(() => neighbours(graph), [graph]);
  const { points } = SOLIDS[solid];
  const size = Math.max(...points.map((p) => Math.hypot(...p)));
  useSimLoop((dt) => setTurn((m) => times(about(0.22 * dt, 0), m)), idle && !still, box);

  const last = way[way.length - 1];
  const all = way.length === graph.n;
  const home = all && adj[last].includes(way[0]);
  const next = last === undefined ? [...Array(graph.n).keys()] : all ? [] : adj[last].filter((v) => !way.includes(v));
  const place = (cw: number, ch: number) => {
    const r = Math.min(cw, ch) * 0.42;
    return points.map((p) => {
      const [x, y, z] = spin(p, turn);
      const f = 3.6 / (3.6 - z / size);
      return { x: cw / 2 + (r * f * x) / size, y: ch / 2 + (r * f * y) / size, z: z / size, f };
    });
  };
  const canvas = useCanvas((ctx, w, h) => {
    const at = place(w, h);
    const step = new Map(way.slice(1).map((v, i) => [`${Math.min(v, way[i])},${Math.max(v, way[i])}`, i]));
    const glow = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.min(w, h) * 0.55);
    glow.addColorStop(0, 'rgba(45, 212, 191, 0.13)');
    glow.addColorStop(1, 'rgba(10, 10, 26, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.lineCap = 'round';
    const homeKey = home ? `${Math.min(last, way[0])},${Math.max(last, way[0])}` : '';
    const items = [
      ...graph.edges.map(([a, b]) => ({ z: (at[a].z + at[b].z) / 2, a, b })),
      ...at.map((p, v) => ({ z: p.z + 0.01, a: v, b: -1 })),
    ].sort((p, q) => p.z - q.z);
    for (const { z, a, b } of items) {
      const near = 0.28 + 0.72 * ((z + 1) / 2);
      const [p, q] = [at[a], at[b]];
      if (b >= 0) {
        const key = `${Math.min(a, b)},${Math.max(a, b)}`;
        const on = step.has(key) || key === homeKey;
        ctx.globalAlpha = on ? 0.45 + 0.55 * near : near;
        ctx.strokeStyle = on ? INK.pick : 'rgb(148, 163, 184)';
        ctx.lineWidth = (on ? 7 : 2.4) * (0.6 + 0.6 * near);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
      } else {
        const r = 12 * p.f * (0.75 + 0.25 * near);
        const offer = way.length > 0 && next.includes(a);
        ctx.globalAlpha = 1;
        ctx.fillStyle = a === last ? '#ffffff' : way.includes(a) ? INK.pick : offer ? INK.node : near > 0.62 ? '#64748b' : '#334155';
        ctx.strokeStyle = INK.background;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = way.includes(a) || offer ? '#0a0a1a' : '#e2e8f0';
        ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(letter(a), p.x, p.y + 0.5);
      }
    }
    ctx.globalAlpha = 1;
  }, [turn, way, graph, solid]);

  const go = (v: number) => {
    setIdle(false);
    setHint('');
    if (v === last) setWay(way.slice(0, -1));
    else if (next.includes(v)) setWay([...way, v]);
  };
  const drag = useSinglePointerDrag<{ x: number; y: number; moved: boolean }>({
    onStart: (e) => {
      const [x, y] = cssPoint(e);
      setIdle(false);
      return { x, y, moved: false };
    },
    onMove: (e, s) => {
      const [x, y] = cssPoint(e);
      if (!s.moved && Math.hypot(x - s.x, y - s.y) < 5) return;
      const [dx, dy] = [x - s.x, y - s.y];
      setTurn((m) => times(about(0.011 * dx, 0.011 * -dy), m));
      [s.x, s.y, s.moved] = [x, y, true];
    },
    onEnd: (s) => {
      const el = canvas.current;
      if (s.moved || !el) return;
      let [best, near] = [-1, 26];
      place(el.clientWidth, el.clientHeight).forEach((p, v) => {
        // Of two vertices under a finger, the one in front is meant.
        const d = Math.hypot(p.x - s.x, p.y - s.y) + 6 * (1 - p.z);
        if (d < near) [best, near] = [v, d];
      });
      if (best >= 0) go(best);
    },
  });
  const ask = (finish: boolean) => {
    const got = completePath(adj, way.length ? way : [0], { closed: true });
    if (got === 'none' || got === 'unknown') return setHint(got);
    setHint('yes');
    if (finish) {
      setIdle(false);
      setWay(got.path);
    }
  };
  const sides = twoSides(graph);
  const split = 'side' in sides ? sides.side.reduce((a, b) => a + b, 0) : 0;
  const unequal = 'side' in sides && split !== graph.n - split;
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas
          ref={canvas}
          {...drag}
          tabIndex={0}
          data-keyboard-scope
          role="application"
          aria-label={`${SOLIDS[solid].name}. Arrow keys turn it. The buttons below go to the next corner.`}
          onKeyDown={(e) => {
            const d = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.15], ArrowDown: [0, -0.15] }[e.key];
            if (!d) return;
            e.preventDefault();
            setIdle(false);
            setTurn((m) => times(about(d[0], d[1]), m));
          }}
          className="block h-[360px] w-full cursor-grab outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 active:cursor-grabbing sm:h-[520px]"
          style={{ background: INK.background, touchAction: 'pinch-zoom' }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Solid" value={solid} onValueChange={(s) => (setSolid(s), setWay([]), setHint(''))} options={(Object.keys(SOLIDS) as Solid[]).map((k) => ({ value: k, label: SOLIDS[k].name }))} />
        <div className="flex min-h-9 flex-wrap items-center gap-2">
          {way.length > 0 && next.map((v) => <ActionButton key={v} onClick={() => go(v)}>To {letter(v)}</ActionButton>)}
          {way.length === 0 && <ActionButton onClick={() => go(0)}>Begin at A</ActionButton>}
          <ActionButton onClick={() => (setHint(''), setWay(way.slice(0, -1)))} disabled={!way.length}>Step back</ActionButton>
          <ActionButton onClick={() => ask(false)} disabled={all}>Can it still be done?</ActionButton>
          <ActionButton onClick={() => ask(true)} disabled={all}>Finish it for me</ActionButton>
          <ActionButton onClick={() => (setHint(''), setWay([]))} disabled={!way.length}>Clear</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${way.length} of ${graph.n}`} label="corners visited" />
          <DemoStat value={graph.edges.length} label="edges to travel on" />
          <DemoStat value={home ? 'yes' : all ? 'no' : '—'} label="round trip" />
        </div>
        <DemoCallout>
          {home
            ? 'A Hamiltonian cycle: every corner once, and home along an edge.'
            : all
              ? 'Every corner visited, but no edge leads home. That is a Hamiltonian path and not yet a cycle.'
              : hint === 'none'
                ? unequal ? `It cannot be done here. Every edge joins one of ${Math.max(split, graph.n - split)} corners to one of the other ${Math.min(split, graph.n - split)}, so a round trip would have to visit as many of the one kind as of the other.` : `No. From ${way.length > 1 ? 'this path' : 'here'} there is no way to finish. Step back.`
                : hint === 'yes'
                  ? 'Yes, there is still a round trip that begins like this.'
                  : hint === 'unknown'
                    ? 'The search reached its limit without an answer.'
                    : way.length
                      ? next.length ? `${several(graph.n - way.length, 'corner', 'corners')} left. The teal corners are next.` : `Stuck at ${letter(last)}, with ${several(graph.n - way.length, 'corner', 'corners')} left.`
                      : solid === 'rhombic' ? 'Fourteen corners. Try to visit each once and return, or ask whether it can be done at all.' : 'Tap a corner to begin, then go along the edges. Visit every corner once and come home. Drag to turn the solid.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
