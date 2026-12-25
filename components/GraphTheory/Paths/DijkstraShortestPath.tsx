'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { cheapest, roadMap, routeTo } from '@/lib/graph-theory/routes';
import { NetworkView, bytes, makeNet, type NetPen } from '../shared/NetworkView';
import { near, venice } from '../shared/venice';
import { DemoCallout, INK, count, label, list, several, useStill } from '../shared/kit';

const TRIPS = {
  mark: ['Station to San Marco', [12.3208, 45.4407], [12.3386, 45.4339]],
  east: ['Station to Sant’Elena', [12.3208, 45.4407], [12.3634, 45.4283]],
  north: ['Fondamente Nove to Zattere', [12.3425, 45.442], [12.3275, 45.4295]],
} as const;
type Trip = keyof typeof TRIPS;
const WARMTH = ['#fbbf24', '#2dd4bf', '#38bdf8', '#818cf8'].map(bytes);

export function DijkstraShortestPath() {
  const city = venice();
  const map = useMemo(() => roadMap(city.n, city.edges), [city]);
  const [ends, setEnds] = useState<readonly [number, number]>(() => [near(city, ...TRIPS.mark[1]), near(city, ...TRIPS.mark[2])]);
  const [toll, setToll] = useState(0);
  const [first, setFirst] = useState(false);
  const still = useStill();
  const [shown, setShown] = useState(true);
  const radius = useRef(Infinity);
  const [running, setRunning] = useState(false);
  const [from, to] = ends;
  const net = useMemo(() => makeNet(city.n, city.edges, { x: city.x, y: city.y, size: 1.6, edge: 'rgba(148, 163, 184, 0.55)' }), [city]);
  const plans = useMemo(() => {
    const plan = (price: number) => {
      const cost = city.metres.map((m, k) => m + (city.bridge[k] ? price : 0));
      const found = cheapest(map, cost, from);
      const links = routeTo(city.edges, found, to) ?? [];
      return { found, links, metres: links.reduce((s, k) => s + city.metres[k], 0), bridges: links.filter((k) => city.bridge[k]).length };
    };
    return { now: plan(toll), short: plan(0), few: plan(1e6) };
  }, [city, map, from, to, toll]);
  const { now, short, few } = plans;
  const goal = now.found.cost[to];

  const tint = () => {
    const r = shown ? radius.current : Infinity;
    for (let v = 0; v < net.n; v++) {
      const c = now.found.cost[v];
      const lit = shown && c <= Math.min(r, goal);
      const t = lit ? (3 * c) / Math.max(1, goal) : 0;
      const k = Math.min(2, Math.floor(t));
      const b = lit ? [0, 1, 2, 3].map((i) => WARMTH[k][i] + (t - k) * (WARMTH[k + 1][i] - WARMTH[k][i])) : [100, 116, 139, 255];
      net.colour.set(b, 4 * v);
      net.size[v] = lit ? 2.8 : 1.4;
    }
  };
  const version = useMemo(() => {
    tint();
    return {};
    // The ring is moved by the animation, outside React.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [net, now, shown, goal, running]);
  const start = () => {
    if (still) return;
    radius.current = 0;
    setShown(true);
    setRunning(true);
  };
  const over = ({ ctx, x, y, scale }: NetPen) => {
    const stroke = (links: readonly number[], colour: string, width: number) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const k of links) {
        const [a, b] = city.edges[k];
        ctx.moveTo(x(a), y(a));
        ctx.lineTo(x(b), y(b));
      }
      ctx.stroke();
    };
    stroke(city.bridge.flatMap((b, k) => (b ? [k] : [])), 'rgba(251, 113, 133, 0.75)', Math.max(1.6, Math.min(5, 5 * scale)));
    if (radius.current >= goal && now.links.length) {
      stroke(now.links, '#0a0a1a', 7);
      stroke(now.links, '#ffffff', 4);
      stroke(now.links.filter((k) => city.bridge[k]), INK.warn, 5);
    }
    if (scale > 0.9) for (const k of now.links) if (city.name.has(k)) label(ctx, city.name.get(k)!, x(city.edges[k][0]) + 8, y(city.edges[k][0]) - 8, INK.text);
    for (const [v, name, c] of [[from, 'A', INK.pick], [to, 'B', INK.other]] as const) {
      ctx.fillStyle = c;
      ctx.strokeStyle = '#0a0a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x(v), y(v), 10, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0a0a1a';
      ctx.font = '700 12px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, x(v), y(v) + 0.5);
    }
  };
  const names = now.links.flatMap((k) => (city.name.has(k) ? [city.name.get(k)!] : []));
  const same = now.links.length === short.links.length && now.links.every((k, i) => k === short.links[i]);
  return (
    <DemoFrame>
      <NetworkView
        net={net}
        version={version}
        over={over}
        moving={running}
        onFrame={(dt) => {
          radius.current += dt * Math.max(500, goal / 3);
          if (radius.current >= goal) {
            radius.current = Infinity;
            setRunning(false);
          }
          tint();
        }}
        onVertex={(v) => {
          if (first ? v === to : v === from) return;
          setEnds(first ? [v, to] : [from, v]);
          radius.current = Infinity;
          setRunning(false);
        }}
        className="h-[300px] sm:h-[540px]"
        label={`The streets of Venice as a graph of ${count(city.n)} junctions.`}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TRIPS) as Trip[]).map((k) => (
            <ActionButton key={k} onClick={() => (setEnds([near(city, TRIPS[k][1][0], TRIPS[k][1][1]), near(city, TRIPS[k][2][0], TRIPS[k][2][1])]), start())}>{TRIPS[k][0]}</ActionButton>
          ))}
          <OptionGroup aria-label="A tap on the map moves" value={first ? 'a' : 'b'} onValueChange={(v) => setFirst(v === 'a')} options={[{ value: 'b', label: 'Tap moves B' }, { value: 'a', label: 'Tap moves A' }]} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={start} disabled={still || running}>Watch the search spread</ActionButton>
          <ToggleButton pressed={shown} onPressedChange={setShown}>Colour what was searched</ToggleButton>
        </div>
        <LabeledSlider label="A bridge counts as" value={toll} displayValue={toll ? `${toll} m extra` : 'nothing extra'} min={0} max={600} step={10} onValueChange={setToll} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={now.links.length ? `${count(now.metres)} m` : 'no way'} label="this route (white)" />
          <DemoStat value={now.bridges} label="bridges on it" />
          <DemoStat value={`${count(short.metres)} m, ${short.bridges}`} label="shortest route and its bridges" />
          <DemoStat value={`${few.bridges} in ${count(few.metres)} m`} label="fewest bridges, and how far" />
        </div>
        <DemoCallout>
          {!now.links.length
            ? 'There is no way on foot between these two places in the data.'
            : same && toll
              ? `The shortest route is still the best, at ${toll} metres for a bridge.`
              : toll
                ? `Going ${count(now.metres - short.metres)} metres further saves ${several(short.bridges - now.bridges, 'bridge', 'bridges')}. ${now.bridges === few.bridges ? 'No route has fewer.' : 'Raise the price and more can be saved.'}`
                : `The shortest way has ${several(short.bridges, 'bridge', 'bridges')}, and nearly every bridge in Venice has steps. With a suitcase or a pushchair you might rather walk further. Raise the price of a bridge and see what changes.`}
          {names.length > 0 && names.length < 9 && ` Named bridges on the way: ${list([...new Set(names)])}.`}
        </DemoCallout>
        <DemoNote>
          Map data © <a className="text-module hover:underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, under the <a className="text-module hover:underline" href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License</a>, retrieved on 25 December 2026 and simplified: distances are approximate, and passages closed at night or by high water are not marked.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
