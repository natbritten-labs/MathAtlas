'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { distances, makeGraph, neighbours, type Edge } from '@/lib/graph-theory/graph';
import { wayThrough, wilson } from '@/lib/graph-theory/trees';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { DemoCallout, INK, count, cssPoint, percent, useCanvas, useSimLoop, useStill } from '../shared/kit';

type How = 'fair' | 'deep' | 'broad';

const wall = (w: number, h: number) =>
  neighbours(makeGraph(w * h, Array.from({ length: w * h }, (_, i) => [...(i % w < w - 1 ? [[i, i + 1]] : []), ...(i + w < w * h ? [[i, i + w]] : [])]).flat()));

/** Three ways to grow a maze. Only the first makes every maze equally likely. */
export function growMaze(w: number, h: number, how: How, seed: number): Edge[] {
  const adj = wall(w, h);
  const rand = makeRandom(seed);
  if (how === 'fair') return wilson(adj, Math.floor(rand() * w * h), rand);
  const start = Math.floor(rand() * w * h);
  const seen = new Uint8Array(w * h);
  seen[start] = 1;
  const edges: Edge[] = [];
  if (how === 'deep') {
    const stack = [start];
    while (stack.length) {
      const v = stack[stack.length - 1];
      const free = adj[v].filter((u) => !seen[u]);
      if (!free.length) {
        stack.pop();
        continue;
      }
      const u = free[Math.floor(rand() * free.length)];
      seen[u] = 1;
      edges.push([v, u]);
      stack.push(u);
    }
    return edges;
  }
  const front: Edge[] = adj[start].map((u) => [start, u]);
  while (front.length) {
    const k = Math.floor(rand() * front.length);
    const [v, u] = front[k];
    front[k] = front[front.length - 1];
    front.pop();
    if (seen[u]) continue;
    seen[u] = 1;
    edges.push([v, u]);
    for (const x of adj[u]) if (!seen[x]) front.push([u, x]);
  }
  return edges;
}

const TINT = ['#1d4ed8', '#0ea5e9', '#2dd4bf', '#a3e635', '#fbbf24', '#fb7185', '#c084fc'];
const mix = (t: number) => {
  const s = Math.min(0.9999, Math.max(0, t)) * (TINT.length - 1);
  const [a, b] = [TINT[Math.floor(s)], TINT[Math.floor(s) + 1]];
  const f = s % 1;
  const ch = (k: number) => Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - f) + parseInt(b.slice(k, k + 2), 16) * f);
  return `rgb(${ch(1)}, ${ch(3)}, ${ch(5)})`;
};

export function SpanningTreeFinder() {
  const [w, setW] = useState(32);
  const [how, setHow] = useState<How>('fair');
  const [seed, setSeed] = useState(3);
  const still = useStill();
  const [shown, setShown] = useState(0.35);
  const [running, setRunning] = useState(!still);
  const [tint, setTint] = useState(true);
  const [trail, setTrail] = useState<readonly number[]>([0]);
  const [solve, setSolve] = useState(false);
  const h = Math.round(w * 0.62);
  const edges = useMemo(() => growMaze(w, h, how, seed), [w, h, how, seed]);
  const adj = useMemo(() => neighbours(makeGraph(w * h, edges)), [edges, w, h]);
  const far = useMemo(() => distances(adj, [0]), [adj]);
  const answer = useMemo(() => wayThrough(adj, 0, w * h - 1), [adj, w, h]);
  const ends = useMemo(() => adj.filter((a) => a.length === 1).length / (w * h), [adj, w, h]);
  const deepest = useMemo(() => far.reduce((a, b) => Math.max(a, b), 1), [far]);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    setShown((s) => Math.min(1, s + dt * 0.28));
    if (shown >= 1) setRunning(false);
  }, running, box);
  const k = Math.floor(shown * edges.length);
  const done = k >= edges.length;
  const fresh = () => (setTrail([0]), setSolve(false), setShown(still ? 1 : 0), setRunning(!still));

  const grid = (cw: number, ch: number) => {
    const s = Math.min((cw - 20) / w, (ch - 20) / h);
    return { s, x: (cw - s * w) / 2, y: (ch - s * h) / 2 };
  };
  const canvas = useCanvas((ctx, cw, ch) => {
    const { s, x, y } = grid(cw, ch);
    const thick = s * 0.68;
    const at = (v: number): [number, number] => [x + ((v % w) + 0.5) * s, y + (Math.floor(v / w) + 0.5) * s];
    ctx.lineCap = 'square';
    ctx.lineWidth = thick;
    for (let i = 0; i < k; i++) {
      const [a, b] = edges[i];
      ctx.strokeStyle = tint && done ? mix(Math.max(far[a], far[b]) / deepest) : i > k - 14 && !done ? INK.pick : '#155e75';
      ctx.beginPath();
      ctx.moveTo(...at(a));
      ctx.lineTo(...at(b));
      ctx.stroke();
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const draw = (cells: readonly number[], colour: string, width: number) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      cells.forEach((v, i) => (i ? ctx.lineTo(...at(v)) : ctx.moveTo(...at(v))));
      ctx.stroke();
    };
    if (done && solve) draw(answer, 'rgba(10, 10, 26, 0.75)', Math.max(2, s * 0.24));
    if (done) {
      draw(trail, '#0a0a1a', Math.max(4, s * 0.44));
      draw(trail, '#ffffff', Math.max(2.5, s * 0.26));
    }
    for (const [v, c] of [[w * h - 1, INK.pick], [done ? trail[trail.length - 1] : 0, '#ffffff']] as const) {
      ctx.fillStyle = c;
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(...at(v), Math.max(4, s * 0.36), 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }
  }, [edges, k, w, h, tint, trail, solve, far, deepest, answer, done]);

  /** Walk towards a cell: along the corridor there, when it is near enough to be meant. */
  const go = (to: number) => {
    if (!done) return;
    setTrail((t) => {
      const way = wayThrough(adj, t[t.length - 1], to);
      if (way.length > 60) return t;
      const out = [...t];
      for (const v of way.slice(1)) {
        if (out.length > 1 && out[out.length - 2] === v) out.pop();
        else out.push(v);
      }
      return out;
    });
  };
  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = cssPoint(e);
    const { s, x, y } = grid(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const [i, j] = [Math.floor((px - x) / s), Math.floor((py - y) / s)];
    if (i >= 0 && j >= 0 && i < w && j < h) go(j * w + i);
  };
  const drag = useSinglePointerDrag<true>({ onStart: (e) => (point(e), true), onMove: (e) => point(e) });
  const home = trail[trail.length - 1] === w * h - 1;
  return (
    <DemoFrame>
      <div ref={box}>
        <canvas
          ref={canvas}
          {...drag}
          tabIndex={0}
          data-keyboard-scope
          role="application"
          aria-label="A maze. Drag through it, or use the arrow keys, from the top corner to the amber dot in the opposite corner."
          onKeyDown={(e) => {
            const d = { ArrowUp: -w, ArrowDown: w, ArrowLeft: -1, ArrowRight: 1 }[e.key];
            if (d === undefined) return;
            e.preventDefault();
            const v = trail[trail.length - 1];
            if (adj[v].includes(v + d)) go(v + d);
          }}
          className="block h-[300px] w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[560px]"
          style={{ background: INK.background, touchAction: 'pinch-zoom' }}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="How the maze is grown" value={how} onValueChange={(v) => (setHow(v), fresh())} options={[{ value: 'fair', label: 'Every maze equally likely' }, { value: 'deep', label: 'Wander till stuck' }, { value: 'broad', label: 'Grow at the edge' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (setSeed((v) => v + 1), fresh())}>New maze</ActionButton>
          <ActionButton onClick={() => setTrail([0])} disabled={trail.length < 2}>Back to the start</ActionButton>
          <ToggleButton pressed={solve} onPressedChange={setSolve}>Show the way</ToggleButton>
          <ToggleButton pressed={tint} onPressedChange={setTint}>Colour by distance</ToggleButton>
          {!done && <ActionButton onClick={() => (setShown(1), setRunning(false))}>Finish it</ActionButton>}
        </div>
        <LabeledSlider label="Size" value={w} displayValue={`${w} × ${h}`} min={8} max={70} onValueChange={(v) => (setW(v), setTrail([0]), setShown(1), setRunning(false))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count(edges.length)} label={`openings for ${count(w * h)} cells`} />
          <DemoStat value={percent(ends, 1)} label="of the cells are dead ends" />
          <DemoStat value={answer.length - 1} label="steps from corner to corner" />
        </div>
        <DemoCallout>
          {!done
            ? how === 'fair' ? 'A walker sets off from a cell not yet joined and wanders blindly. Whenever it crosses its own path, the loop is rubbed out. When it meets the maze, its path becomes part of it.' : how === 'deep' ? 'One walker digs until it is walled in by its own tunnels, then backs up to the last place where it had a choice.' : 'A random wall at the edge of the maze is opened, again and again.'
            : home
              ? `You are through, in ${trail.length - 1} steps. ${trail.length === answer.length ? 'There is no other way: in a tree, any two places are joined by exactly one path.' : ''}`
              : `Drag the white dot to the amber one. ${how === 'fair' ? 'Among all mazes of this size, each had the same chance of being this one.' : how === 'deep' ? 'This method favours long, winding corridors with few dead ends.' : 'This method favours short, bushy branches with many dead ends.'}`}
        </DemoCallout>
        <DemoNote>For mazes chosen fairly on a very large board, the share of dead ends tends to 8/π<sup>2</sup> · (1 − 2/π), or 29.5% (Manna, Dhar and Majumdar, 1992). A small board can differ by a few percent.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
