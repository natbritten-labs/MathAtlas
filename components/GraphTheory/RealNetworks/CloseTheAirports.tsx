'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { AIRPORTS, ROUTES } from '@/lib/graph-theory/data/airports';
import { components, degrees, makeGraph, unpackEdges, type Graph } from '@/lib/graph-theory/graph';
import { attack, byLinksLeft } from '@/lib/graph-theory/networks';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { NetworkView, bytes, makeNet, type NetPen } from '../shared/NetworkView';
import { BOLD, DemoCallout, INK, Key, Legend, chart, count, percent, polyline, useCanvas, useSimLoop } from '../shared/kit';

interface Airport {
  code: string;
  city: string;
  lat: number;
  lon: number;
}
let world: { graph: Graph; airports: Airport[] } | null = null;
/** The airports and routes, unpacked once. */
export function airports() {
  if (world) return world;
  const { n, edges } = unpackEdges(ROUTES);
  return (world = {
    graph: makeGraph(n, edges),
    airports: AIRPORTS.split(';').map((s) => {
      const [code, city, lat, lon] = s.split(',');
      return { code, city, lat: Number(lat) / 10, lon: Number(lon) / 10 };
    }),
  });
}
const MOST = 400;
type Order = 'links' | 'chance' | 'own';

export function CloseTheAirports() {
  const box = useRef<HTMLDivElement>(null);
  const { graph, airports: list } = useMemo(airports, []);
  const degree = useMemo(() => degrees(graph), [graph]);
  const [order, setOrder] = useState<Order>('links');
  const [own, setOwn] = useState<readonly number[]>([]);
  const [closed, setClosed] = useState(320);
  const [seed, setSeed] = useState(1);
  const [run, setRun] = useState(false);
  const due = useRef(0);
  const hubs = useMemo(() => byLinksLeft(graph, MOST), [graph]);
  const chance = useMemo(() => {
    const rand = makeRandom(seed);
    const all = Array.from({ length: graph.n }, (_, v) => v);
    for (let i = graph.n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    return all.slice(0, MOST);
  }, [graph, seed]);
  const sizes = useMemo(() => ({ links: attack(graph, hubs), chance: attack(graph, chance), own: attack(graph, own) }), [graph, hubs, chance, own]);
  const k = order === 'own' ? own.length : closed;
  const gone = useMemo(() => new Set((order === 'links' ? hubs : order === 'chance' ? chance : own).slice(0, k)), [order, hubs, chance, own, k]);
  const net = useMemo(() => {
    const out = makeNet(graph.n, graph.edges, { x: Float32Array.from(list, (a) => a.lon), y: Float32Array.from(list, (a) => -a.lat) });
    out.edgeColour = new Uint8Array(4 * graph.edges.length);
    return out;
  }, [graph, list]);
  const rest = useMemo(() => {
    const { of, sizes: s } = components({ n: graph.n, edges: graph.edges.filter(([a, b]) => !gone.has(a) && !gone.has(b)) });
    // Closed airports look like pieces of one; they are taken out of the count.
    let main = 0;
    s.forEach((size, i) => size > s[main] && (main = i));
    const [teal, amber, rose, line] = [bytes(INK.node), bytes(INK.pick), bytes('rgba(251, 113, 133, 0.75)'), bytes('rgba(148, 163, 184, 0.13)')];
    for (let v = 0; v < graph.n; v++) {
      net.colour.set(gone.has(v) ? rose : of[v] === main ? teal : amber, 4 * v);
      net.size[v] = gone.has(v) ? 1.6 : 1.4 + 0.28 * Math.sqrt(degree[v]);
    }
    graph.edges.forEach(([a, b], i) => {
      net.edgeColour.set(line, 4 * i);
      if (gone.has(a) || gone.has(b)) net.edgeColour[4 * i + 3] = 0;
    });
    return { largest: s[main], pieces: s.length - gone.size };
  }, [graph, gone, net, degree]);
  useSimLoop((dt) => {
    due.current += 25 * dt;
    const by = Math.floor(due.current);
    due.current -= by;
    if (by) setClosed((c) => Math.min(MOST, c + by));
    if (closed >= MOST) setRun(false);
  }, run && order !== 'own', box);
  const over = useMemo(() => {
    const big = [...degree.keys()].sort((a, b) => degree[b] - degree[a]);
    return ({ ctx, x, y, width, height }: NetPen) => {
      ctx.font = BOLD;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const boxes: number[][] = [];
      // The largest airports still open, as far as their names don't collide.
      for (const v of big) {
        if (boxes.length > (width < 500 ? 7 : 13)) break;
        if (gone.has(v)) continue;
        const [px, py] = [x(v) + 7, y(v)];
        if (px < 4 || px > width - 34 || py < 10 || py > height - 10 || boxes.some(([a, b]) => Math.abs(a - px) < 40 && Math.abs(b - py) < 16)) continue;
        boxes.push([px, py]);
        ctx.strokeStyle = 'rgba(10, 10, 26, 0.85)';
        ctx.lineWidth = 3;
        ctx.strokeText(list[v].code, px, py);
        ctx.fillStyle = INK.text;
        ctx.fillText(list[v].code, px, py);
      }
    };
  }, [degree, gone, list]);
  const canvas = useCanvas((ctx, w, h) => {
    const plot = chart(ctx, w, h, { x: [0, MOST], y: [0, 1], xName: 'airports closed', yName: 'share still connected with each other', yTicks: [0, 0.5, 1], fmtY: (v) => percent(v, 0) });
    for (const [o, c] of [['chance', INK.other], ['links', INK.warn], ['own', INK.pick]] as const) polyline(ctx, sizes[o].map((s, i): [number, number] => [plot.x(i), plot.y(s / graph.n)]), c, o === order ? 3 : 1.6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(plot.x(k), plot.y(sizes[order][k] / graph.n), 4.5, 0, 2 * Math.PI);
    ctx.fill();
  }, [sizes, order, k, graph]);
  const last = order === 'own' ? own[own.length - 1] : (order === 'links' ? hubs : chance)[k - 1];
  return (
    <DemoFrame>
      <div ref={box}>
        <NetworkView
          net={net}
          version={rest}
          over={over}
          onVertex={(v) => {
            setRun(false);
            setOwn(order !== 'own' ? [v] : own.includes(v) ? own.filter((w) => w !== v) : own.length < MOST ? [...own, v] : own);
            setOrder('own');
          }}
          label={`A map of ${count(graph.n)} airports and their direct routes. ${k} are closed.`}
          className="h-[230px] sm:h-[460px]"
        />
        <canvas ref={canvas} role="img" aria-label={`After ${k} closures the largest connected part has ${rest.largest} airports.`} className="block h-[210px] w-full border-t border-white/10" style={{ background: INK.background }} />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.warn}>closing the best connected first</Key>
          <Key colour={INK.other}>closing at random</Key>
          <Key colour={INK.pick}>your own choice, and airports cut off</Key>
        </Legend>
        <OptionGroup aria-label="Order of closing" value={order} onValueChange={(o) => (setOrder(o), setRun(false))} options={[{ value: 'links', label: 'Best connected first' }, { value: 'chance', label: 'At random' }, { value: 'own', label: 'Tap to close' }]} />
        {order === 'own' ? (
          <ActionButton onClick={() => setOwn([])} disabled={!own.length}>Open them all</ActionButton>
        ) : (
          <>
            <LabeledSlider label="Airports closed" value={closed} displayValue={String(closed)} min={0} max={MOST} step={1} onValueChange={(v) => (setClosed(v), setRun(false))} />
            <div className="flex flex-wrap gap-2">
              <ActionButton primary onClick={() => (!run && closed >= MOST ? setClosed(0) : undefined, setRun(!run))}>{run ? 'Pause' : 'Close one after another'}</ActionButton>
              {order === 'chance' && <ActionButton onClick={() => setSeed(seed + 1)}>Other airports</ActionButton>}
            </div>
          </>
        )}
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={k} label={`of ${count(graph.n)} airports closed`} />
          <DemoStat value={percent(rest.largest / graph.n, 1)} label="still connected with each other" />
          <DemoStat value={count(rest.pieces)} label={rest.pieces === 1 ? 'piece' : 'pieces'} />
        </div>
        <DemoCallout>
          {last === undefined
            ? 'Every airport can be reached from every other. Tap one to close it.'
            : `The last to close was ${list[last].city} (${list[last].code}), with ${degree[last]} direct connections at the start. `}
          {last !== undefined && (order === 'links' ? rest.largest > 0.9 * (graph.n - k) ? 'Nearly all the open airports are still connected, by way of smaller ones.' : 'Without its hubs the network has broken into regions, shown in amber.' : order === 'chance' ? 'Most airports are small, so closing them at random hardly hurts the rest.' : 'Zoom in and see which closures leave others cut off, shown in amber.')}
        </DemoCallout>
        <DemoNote>
          Data: <a className="text-module hover:underline" href="https://openflights.org/data">OpenFlights</a>, under the <a className="text-module hover:underline" href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License</a>. The route list was last updated in June 2014, so today’s routes differ. Shown are the 998 airports with the most direct connections.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
