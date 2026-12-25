'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { components } from '@/lib/graph-theory/graph';
import { betweenness } from '@/lib/graph-theory/networks';
import { NetworkView, bytes, makeNet, type NetPen } from '../shared/NetworkView';
import { venice, type City } from '../shared/venice';
import { BOLD, DemoCallout, INK, Key, Legend, count, list, percent, useSimLoop } from '../shared/kit';

export interface Bridge {
  name: string;
  edges: number[];
  x: number;
  y: number;
}
/** Bridges of the city; stretches with the same name close together are one bridge. */
export function bridges(city: City): Bridge[] {
  const out: Bridge[] = [];
  city.edges.forEach(([a, b], k) => {
    if (!city.bridge[k]) return;
    const [x, y] = [(city.x[a] + city.x[b]) / 2, (city.y[a] + city.y[b]) / 2];
    const name = city.name.get(k) ?? '';
    const same = name && out.find((o) => o.name === name && Math.hypot(o.x - x, o.y - y) < 90);
    if (same) same.edges.push(k);
    else out.push({ name, edges: [k], x, y });
  });
  return out;
}
const GRAND = ['Ponte di Rialto', 'Ponte dell’Accademia', 'Ponte degli Scalzi', 'Ponte della Costituzione'];
const BATCH = 60;

/** Starting points in an order that samples the whole city early. */
const starts = (n: number, from: number, size: number) => Array.from({ length: Math.min(size, n - from) }, (_, i) => ((from + i) * 1327) % n);

/** Pairs of junctions that can still reach each other. */
const linked = (sizes: readonly number[]) => sizes.reduce((s, c) => s + (c * (c - 1)) / 2, 0);

export function BusyBridges() {
  const box = useRef<HTMLDivElement>(null);
  const city = useMemo(venice, []);
  const all = useMemo(() => bridges(city), [city]);
  const [closed, setClosed] = useState<ReadonlySet<number>>(new Set());
  const [picked, setPicked] = useState(() => all.findIndex((b) => b.name === GRAND[0]));
  const open = useMemo(() => {
    const gone = new Set([...closed].flatMap((b) => all[b].edges));
    const keep = city.edges.flatMap((_, k) => (gone.has(k) ? [] : [k]));
    const graph = { n: city.n, edges: keep.map((k) => city.edges[k]) };
    return { keep, graph, metres: keep.map((k) => city.metres[k]), sizes: components(graph).sizes };
  }, [city, all, closed]);
  /** Traffic so far: sums over the starting points done, along every stretch. */
  const [work, setWork] = useState<{ open: typeof open; done: number; load: Float64Array }>(() => ({ open, done: 0, load: new Float64Array(city.edges.length) }));
  const [usual, setUsual] = useState<number | null>(null);
  const add = (w: typeof work, size: number) => {
    const { edge } = betweenness(w.open.graph, w.open.metres, starts(city.n, w.done, size));
    const load = w.load.slice();
    w.open.keep.forEach((k, i) => (load[k] += edge[i]));
    return { open: w.open, done: Math.min(city.n, w.done + size), load };
  };
  useEffect(() => {
    if (work.open !== open || !work.done) setWork(add({ open, done: 0, load: new Float64Array(city.edges.length) }, 2 * BATCH));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- starts afresh only when the bridges change
  }, [open]);
  useSimLoop(() => setWork(add(work, BATCH)), work.done > 0 && work.open === open && work.done < city.n, box);
  const scale = work.done ? city.n / work.done : 0;
  const pairs = linked(work.open.sizes);
  const mean = (scale * work.load.reduce((s, l, k) => s + l * city.metres[k], 0)) / pairs;
  const finished = work.done >= city.n;
  useEffect(() => {
    if (finished && !work.open.sizes[1] && work.open.keep.length === city.edges.length) setUsual(mean);
  }, [finished, work, mean, city]);
  const share = (b: Bridge) => (scale * Math.max(...b.edges.map((k) => work.load[k]))) / pairs;
  const ranking = useMemo(() => all.map((_, i) => i).filter((i) => !closed.has(i)).sort((a, b) => Math.max(...all[b].edges.map((k) => work.load[k])) - Math.max(...all[a].edges.map((k) => work.load[k]))), [all, closed, work]);
  // Junctions are invisible and only carry the streets; the bridges are extra dots to tap.
  const net = useMemo(() => {
    const n = city.n + all.length;
    const out = makeNet(n, city.edges, { x: Float32Array.from({ length: n }, (_, v) => (v < city.n ? city.x[v] : all[v - city.n].x)), y: Float32Array.from({ length: n }, (_, v) => (v < city.n ? city.y[v] : all[v - city.n].y)), edge: 'rgba(148, 163, 184, 0.45)', size: 3 });
    for (let v = 0; v < city.n; v++) out.colour[4 * v + 3] = 0;
    return out;
  }, [city, all]);
  useMemo(() => all.forEach((_, i) => {
    net.colour.set(bytes(closed.has(i) ? INK.warn : i === picked ? '#ffffff' : INK.other), 4 * (city.n + i));
    net.size[city.n + i] = i === picked || closed.has(i) ? 6 : 2.6;
  }), [net, all, closed, picked, city]);
  const over = useMemo(() => ({ ctx, x, y, width }: NetPen) => {
    const top = work.load.reduce((a, b) => Math.max(a, b), 1);
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK.pick;
    city.edges.forEach(([a, b], k) => {
      const u = work.load[k] / top;
      if (u < 0.03) return;
      ctx.globalAlpha = 0.25 + 0.75 * u;
      ctx.lineWidth = 0.6 + 7 * u;
      ctx.beginPath();
      ctx.moveTo(x(a), y(a));
      ctx.lineTo(x(b), y(b));
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.font = BOLD;
    ctx.textBaseline = 'middle';
    for (const i of new Set([picked, ...closed])) {
      if (!all[i]) continue;
      const v = city.n + i;
      ctx.fillStyle = closed.has(i) ? INK.warn : '#ffffff';
      ctx.beginPath();
      ctx.arc(x(v), y(v), 5, 0, 2 * Math.PI);
      ctx.fill();
      const name = all[i].name || 'a bridge without a name here';
      ctx.textAlign = x(v) < width / 2 ? 'left' : 'right';
      const px = x(v) + (x(v) < width / 2 ? 10 : -10);
      ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
      ctx.lineWidth = 4;
      ctx.strokeText(name, px, y(v) - 12);
      ctx.fillStyle = INK.text;
      ctx.fillText(name, px, y(v) - 12);
    }
  }, [work, city, all, picked, closed]);
  const flip = (i: number) => {
    const next = new Set(closed);
    if (!next.delete(i)) next.add(i);
    setClosed(next);
    setPicked(i);
  };
  const grand = GRAND.map((name) => all.findIndex((b) => b.name === name));
  // A junction on a closed bridge is left alone, and is no part of the city.
  const parts = open.sizes.filter((s) => s > 1).length;
  const cut = parts > 1;
  const chosen = all[picked];
  return (
    <DemoFrame>
      <div ref={box}>
        <NetworkView net={net} version={`${[...closed].join()} ${picked} ${work.done}`} over={over} onVertex={(v) => v >= city.n && setPicked(v - city.n)} label={`The streets of Venice with ${all.length} bridges.`} className="h-[320px] sm:h-[500px]" />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.pick}>streets on many shortest walks</Key>
          <Key dot colour={INK.other}>bridges</Key>
          <Key dot colour={INK.warn}>closed</Key>
        </Legend>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Close the bridges over the Grand Canal">
          {grand.map((i, k) => i >= 0 && <ToggleButton key={i} pressed={closed.has(i)} onPressedChange={() => flip(i)}>Close {GRAND[k].replace(/^Ponte (di |dell’|degli |della )/, '')}</ToggleButton>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => flip(picked)}>{closed.has(picked) ? 'Reopen' : 'Close'} the chosen bridge</ActionButton>
          <ActionButton onClick={() => setPicked(ranking[(ranking.indexOf(picked) + 1) % ranking.length])}>Choose the next busiest</ActionButton>
          <ActionButton onClick={() => setClosed(new Set())} disabled={!closed.size}>Reopen all</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={closed.has(picked) ? 'closed' : percent(share(chosen), 1)} label={closed.has(picked) ? 'the chosen bridge' : 'of all shortest walks use the chosen bridge'} />
          <DemoStat value={`${count(Math.round(mean))} m`} label={`mean walk${closed.size && usual ? `, ${count(Math.round(usual))} m with all bridges` : ''}`} />
          <DemoStat value={`${percent(work.done / city.n, 0)}`} label={finished ? 'of the starting points counted: exact for this map' : 'of the starting points counted so far'} />
        </div>
        <DemoCallout>
          {cut
            ? `The city has come apart into ${parts} pieces. Walks are counted only within each piece, and from one to another there is no way on foot in this map.`
            : closed.size
              ? `With ${closed.size > 3 ? `${closed.size} bridges` : list([...closed].map((i) => all[i].name || 'a bridge'))} closed, the walks move elsewhere. Watch which bridges grow busier.`
              : 'Take every pair of junctions and the shortest walk between them. The more of these walks pass along a street, the thicker it is drawn. Close a bridge and see where they go instead.'}
        </DemoCallout>
        <DemoNote>
          Map data © <a className="text-module hover:underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, under the Open Database License, retrieved on 25 December 2026 and simplified. Distances are approximate. Counting walks between all pairs of junctions says nothing about how many people really walk there.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

