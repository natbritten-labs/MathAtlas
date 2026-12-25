'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { graphical, havelHakimi } from '@/lib/graph-theory/connectivity';
import { components, degrees, makeGraph, type Edge } from '@/lib/graph-theory/graph';
import { ring } from '@/lib/graph-theory/presets';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { GraphBoard } from '../shared/GraphBoard';
import { BOLD, DemoCallout, INK, clamp, cssPoint, letter, several, useCanvas } from '../shared/kit';

const MOST = 12;
const STARTS: [string, number[]][] = [
  ['Two hubs', [6, 6, 3, 3, 2, 2, 2, 2, 2, 2]],
  ['All alike', [3, 3, 3, 3, 3, 3, 3, 3]],
  ['Just too greedy', [6, 6, 6, 2, 2, 2, 2, 2]],
  ['An odd total', [4, 3, 3, 2, 2, 2, 1]],
];

/** Two edges ab and cd become ad and cb, when that makes no loop and no double edge: every degree stays as it was. */
export function swapEnds(edges: readonly Edge[], rand: () => number, times: number): Edge[] {
  const out = edges.map((e) => [...e] as [number, number]);
  const key = (a: number, b: number) => `${Math.min(a, b)},${Math.max(a, b)}`;
  const has = new Set(out.map(([a, b]) => key(a, b)));
  for (let k = 0; k < times && out.length > 1; k++) {
    const [i, j] = [Math.floor(rand() * out.length), Math.floor(rand() * out.length)];
    const [a, b] = out[i];
    const [c, d] = rand() < 0.5 ? out[j] : [out[j][1], out[j][0]];
    if (i === j || a === d || c === b || has.has(key(a, d)) || has.has(key(c, b))) continue;
    has.delete(key(a, b));
    has.delete(key(c, d));
    has.add(key(a, d));
    has.add(key(c, b));
    out[i] = [a, d];
    out[j] = [c, b];
  }
  return out;
}

export function DegreeCalculator() {
  const [want, setWant] = useState(STARTS[0][1]);
  const [swaps, setSwaps] = useState(0);
  const [cursor, setCursor] = useState(0);
  const n = want.length;
  const answer = useMemo(() => graphical(want), [want]);
  const graph = useMemo(() => {
    const made = havelHakimi(want);
    if (made) return makeGraph(n, swaps ? swapEnds(made, makeRandom(swaps), 400) : made);
    // No graph has these degrees. Join the neediest to the next neediest for as long as that works.
    const left = [...want];
    const edges: Edge[] = [];
    const done = new Set<number>();
    while (done.size < n) {
      const v = left.map((_, i) => i).filter((i) => !done.has(i)).sort((a, b) => left[b] - left[a] || a - b)[0];
      done.add(v);
      for (const w of left.map((_, i) => i).filter((i) => !done.has(i) && left[i] > 0).sort((a, b) => left[b] - left[a] || a - b).slice(0, left[v])) {
        edges.push([v, w]);
        left[w]--;
        left[v]--;
      }
    }
    return makeGraph(n, edges);
  }, [want, n, swaps]);
  const have = degrees(graph);
  const at = useMemo(() => ring(n, 0.84), [n]);
  const change = (v: number, d: number) => (setSwaps(0), setCursor(v), setWant((w) => w.map((x, i) => (i === v ? clamp(d, 0, w.length - 1) : x))));

  const scale = (w: number, h: number) => ({ left: 14, step: (w - 28) / n, base: h - 30, unit: (h - 62) / Math.max(1, n - 1) });
  const canvas = useCanvas((ctx, w, h) => {
    const s = scale(w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    want.forEach((d, v) => {
      const x = s.left + (v + 0.5) * s.step;
      const wide = Math.min(34, s.step * 0.7);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.09)';
      ctx.fillRect(x - wide / 2, s.base - (n - 1) * s.unit, wide, (n - 1) * s.unit);
      for (let k = 0; k < d; k++) {
        ctx.fillStyle = k < have[v] ? INK.node : 'rgba(251, 113, 133, 0.25)';
        ctx.strokeStyle = INK.warn;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x - wide / 2, s.base - (k + 1) * s.unit + 1.5, wide, Math.max(1, s.unit - 3), 3);
        ctx.fill();
        if (k >= have[v]) ctx.stroke();
      }
      ctx.fillStyle = v === cursor ? INK.pick : INK.text;
      ctx.font = BOLD;
      ctx.fillText(String(d), x, s.base - d * s.unit - 11);
      ctx.fillStyle = INK.dim;
      ctx.fillText(letter(v), x, s.base + 14);
    });
  }, [want, have, cursor, n]);
  const point = (e: React.PointerEvent<HTMLCanvasElement>, v?: number) => {
    const [x, y] = cssPoint(e);
    const s = scale(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const who = v ?? clamp(Math.floor((x - s.left) / s.step), 0, n - 1);
    change(who, Math.round((s.base - y) / s.unit));
    return who;
  };
  const drag = useSinglePointerDrag<number>({ onStart: (e) => point(e), onMove: (e, v) => void point(e, v) });

  const total = want.reduce((a, b) => a + b, 0);
  const pieces = components(graph).count;
  const missing = want.reduce((s, d, v) => s + d - have[v], 0);
  return (
    <DemoFrame>
      <div className="grid grid-cols-1 md:grid-cols-2">
        <canvas
          ref={canvas}
          {...drag}
          tabIndex={0}
          data-keyboard-scope
          role="application"
          aria-label={`Wanted degrees: ${want.join(', ')}. Left and right choose a vertex, up and down change its degree.`}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') setCursor(clamp(cursor + (e.key === 'ArrowLeft' ? -1 : 1), 0, n - 1));
            else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') change(cursor, want[cursor] + (e.key === 'ArrowUp' ? 1 : -1));
            else return;
            e.preventDefault();
          }}
          className="block h-[280px] w-full cursor-ns-resize outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[400px]"
          style={{ background: INK.background, touchAction: 'pinch-zoom' }}
        />
        <GraphBoard graph={graph} at={at} square node={(v) => ({ label: String(have[v]), fill: have[v] < want[v] ? INK.warn : INK.node, r: 13, ring: v === cursor ? INK.pick : undefined })} onVertex={setCursor} className="h-[320px] sm:h-[400px]" label="A graph built to those degrees." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {STARTS.map(([name, d]) => (
            <ActionButton key={name} onClick={() => (setWant(d), setSwaps(0), setCursor(0))}>{name}</ActionButton>
          ))}
          <ActionButton onClick={() => (setSwaps(0), setWant((w) => [...w, 1]))} disabled={n >= MOST}>Add a vertex</ActionButton>
          <ActionButton onClick={() => (setSwaps(0), setCursor((c) => Math.min(c, n - 2)), setWant((w) => w.slice(0, -1).map((d) => Math.min(d, w.length - 2))))} disabled={n <= 3}>Remove one</ActionButton>
          <ActionButton primary onClick={() => setSwaps((s) => s + 1)} disabled={!answer.ok || graph.edges.length < 2}>Another graph, same degrees</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={total} label={`sum of the degrees${total % 2 ? ', odd' : ''}`} alarming={total % 2 === 1} />
          <DemoStat value={answer.ok ? graph.edges.length : 'none'} label={answer.ok ? 'edges in the graph' : 'graph with these degrees'} alarming={!answer.ok} />
          <DemoStat value={pieces} label={pieces === 1 ? 'piece in this picture' : 'pieces in this picture'} />
        </div>
        <DemoCallout tone={answer.ok ? undefined : 'rose'}>
          {answer.ok
            ? `A graph with these degrees exists, and here is one. It was built by joining the neediest vertex to the next neediest until everyone was served${swaps ? ', and then 400 random swaps of ends tried to change who is joined to whom, and never how many' : ''}.`
            : answer.why === 'odd'
              ? `No graph can do this. The degrees add up to ${total}, an odd number, and every edge adds two. Change any one of them by one.`
              : `No graph can do this. The ${answer.k === 1 ? 'greediest vertex needs' : `${answer.k} greediest vertices need`} ${answer.need} edge ends between them. ${answer.k > 1 ? `They can serve each other ${answer.k * (answer.k - 1)} times, and the others can offer them` : 'The others can offer'} only ${answer.room - answer.k * (answer.k - 1)}. In the picture ${several(missing, 'end is', 'ends are')} left hanging, in rose.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
