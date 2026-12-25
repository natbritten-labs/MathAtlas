'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { ForceLayout } from '@/lib/graph-theory/layout';
import { makeGraph, type Edge } from '@/lib/graph-theory/graph';
import { isPlanar } from '@/lib/graph-theory/planarity';
import { Merger, sunflower } from '@/lib/graph-theory/random';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { NetworkView, bytes, makeNet } from '../shared/NetworkView';
import { DemoCallout, INK, percent, useSimLoop } from '../shared/kit';

const N = 80;

export interface Story {
  edges: Edge[];
  /** The number of edges at which each thing first happened. */
  events: { at: number; name: string; say: string }[];
}

/** All edges in the order they arrive, up to a little after the graph is in one piece. */
export function story(n: number, seed: number): Story {
  const rand = makeRandom(seed);
  const all: Edge[] = [];
  for (let a = 0; a < n; a++) for (let b = 0; b < a; b++) all.push([b, a]);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const m = new Merger(n);
  const adj: Set<number>[] = Array.from({ length: n }, () => new Set());
  const at: Record<string, number> = {};
  let lonely = n;
  let k = 0;
  while (!at.joined && k < all.length) {
    const [a, b] = all[k++];
    lonely -= (adj[a].size ? 0 : 1) + (adj[b].size ? 0 : 1);
    if (!at.triangle && [...adj[a]].some((v) => adj[b].has(v))) at.triangle = k;
    if (!m.join(a, b)) at.cycle ??= k;
    adj[a].add(b);
    adj[b].add(a);
    if (m.largest > n / 2) at.half ??= k;
    if (!lonely) at.lonely ??= k;
    if (m.count === 1) at.joined = k;
  }
  const end = Math.min(all.length, Math.max(k, at.triangle ?? 0) + 12);
  // Crossings that can't be avoided never go away again, so the first time can be found by halving.
  let [lo, hi] = [0, end + 1];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (isPlanar(makeGraph(n, all.slice(0, mid)))) lo = mid;
    else hi = mid;
  }
  if (hi <= end) at.flat = hi;
  const words: [string, string, string][] = [
    ['cycle', 'first cycle', 'This edge joined two vertices that were already connected and closed the first cycle. Until now every piece was a tree.'],
    ['triangle', 'first triangle', 'The first triangle: three vertices who all know each other.'],
    ['half', 'over half in one piece', 'More than half of the vertices now hang together.'],
    ['flat', 'crossings', 'From now on the graph can’t be drawn in the plane without crossings.'],
    ['lonely', 'nobody alone', 'The last vertex without a link has found one.'],
    ['joined', 'one piece', 'The whole graph is in one piece.'],
  ];
  return { edges: all.slice(0, end), events: words.flatMap(([key, name, say]) => (at[key] ? [{ at: at[key], name, say }] : [])).sort((a, b) => a.at - b.at) };
}

export function OneEdgeAtATime() {
  const box = useRef<HTMLDivElement>(null);
  const [seed, setSeed] = useState(2);
  const tale = useMemo(() => story(N, seed), [seed]);
  const [k, setK] = useState(38);
  const [run, setRun] = useState(false);
  const due = useRef(0);
  const last = tale.edges.length;
  const m = Math.min(k, last);
  const spots = useMemo(() => {
    const at = Array.from({ length: N }, (_, i) => sunflower((i * 37) % N, N));
    return { x: Float32Array.from(at, (p) => 9 * p[0]), y: Float32Array.from(at, (p) => 9 * p[1]) };
  }, []);
  const { net, layout, sizes } = useMemo(() => {
    const edges = tale.edges.slice(0, m);
    const pieces = new Merger(N);
    edges.forEach(([a, b]) => pieces.join(a, b));
    const degree = new Array<number>(N).fill(0);
    edges.forEach((e) => e.forEach((v) => degree[v]++));
    const top = Array.from({ length: N }, (_, v) => v).find((v) => pieces.size[pieces.find(v)] === pieces.largest)!;
    const made = makeNet(N, edges, { x: spots.x, y: spots.y, edge: 'rgba(148, 163, 184, 0.7)' });
    for (let v = 0; v < N; v++) {
      made.colour.set(bytes(!degree[v] ? '#64748b' : pieces.find(v) === pieces.find(top) ? INK.node : INK.other), 4 * v);
      made.size[v] = 4 + Math.min(4, degree[v] * 0.8);
    }
    const colours = new Uint8Array(4 * edges.length);
    edges.forEach((_, i) => colours.set(bytes(i === m - 1 ? INK.pick : 'rgba(148, 163, 184, 0.7)'), 4 * i));
    if (edges.length) made.edgeColour = colours;
    const l = new ForceLayout(N, edges, makeRandom(1), spots);
    l.heat = 0.45;
    return { net: made, layout: l, sizes: pieces.sizes() };
  }, [tale, m, spots]);
  useSimLoop((dt) => {
    due.current += 5 * dt;
    if (due.current < 1) return;
    due.current = 0;
    if (m + 1 >= last) setRun(false);
    setK(Math.min(last, m + 1));
  }, run, box);
  const now = tale.events.filter((e) => e.at === m);
  const next = tale.events.find((e) => e.at > m);
  return (
    <DemoFrame>
      <div ref={box}>
        <NetworkView
          net={net}
          version={m}
          moving
          onFrame={() => {
            if (layout.heat < 0.03) return { fresh: false };
            layout.step();
            spots.x.set(layout.x);
            spots.y.set(layout.y);
            return { fresh: true };
          }}
          fitKey={String(seed)}
          label={`${N} vertices and ${m} random edges.`}
          className="h-[340px] sm:h-[460px]"
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Edges" value={m} displayValue={String(m)} min={0} max={last} step={1} onValueChange={(v) => (setK(v), setRun(false))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (!run && m >= last ? setK(0) : undefined, setRun(!run))}>{run ? 'Pause' : 'Let it grow'}</ActionButton>
          <ActionButton onClick={() => (setRun(false), setK(m + 1))} disabled={m >= last}>One edge</ActionButton>
          <ActionButton onClick={() => (setRun(false), next && setK(next.at))} disabled={!next}>To the next event</ActionButton>
          <ActionButton onClick={() => (setSeed(seed + 1), setK(0), setRun(true))}>Another graph</ActionButton>
        </div>
        <ol className="grid gap-1.5 text-sm sm:grid-cols-3" aria-label="Events so far">
          {tale.events.map((e) => (
            <li key={e.name}>
              <button type="button" onClick={() => (setRun(false), setK(e.at))} className={`w-full rounded-md border px-3 py-1.5 text-left ${e.at === m ? 'border-amber-400 bg-amber-400/10' : e.at < m ? 'border-teal-500/50 bg-teal-500/10' : 'border-border text-muted-foreground'}`}>
                <span className="font-mono tabular-nums">{e.at}</span> {e.name}
              </button>
            </li>
          ))}
        </ol>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={((2 * m) / N).toFixed(2)} label="links per vertex on average" />
          <DemoStat value={sizes.length} label={sizes.length === 1 ? 'piece' : 'pieces'} />
          <DemoStat value={percent(sizes[0] / N, 0)} label="of the vertices in the largest" />
        </div>
        <DemoCallout>{now.length ? now.map((e) => e.say).join(' ') : m === 0 ? `${N} vertices and no edge yet.` : `The amber edge came last. Teal is the largest piece, sky the others. ${next ? 'Go on to the next event.' : 'Everything on the list has happened.'}`}</DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
