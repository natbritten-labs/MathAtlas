'use client';

import React, { useMemo, useRef, useState } from 'react';
import { CELL_METRES, flow, flowWithoutDawdling } from '@/lib/cellular-automata/traffic';
import { Chart, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, Key, LabeledSlider, Legend, Stats, count, share, useSimLoop, useTick } from '../shared/Kit';

const DENSITIES = Array.from({ length: 50 }, (_, i) => 0.02 * (i + 0.5));
const PER_KM = 1000 / CELL_METRES;

export function HowManyCars() {
  const [dawdle, setDawdle] = useState(0.3);
  const [top, setTop] = useState(5);
  const [at, setAt] = useState(0.2);
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = [dawdle, top].join();
  const first = useMemo(() => ({ tag, points: [] as [number, number][] }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = { tag, points: [] };
  const p = held.current.points;
  useSimLoop(
    () => {
      const until = performance.now() + 12;
      while (p.length < DENSITIES.length && performance.now() < until) {
        const d = DENSITIES[p.length];
        p.push([d * PER_KM, flow(500, d, { top, dawdle, seed: p.length + 1 }) * 3600]);
      }
      redraw();
    },
    p.length < DENSITIES.length,
    box,
  );
  const best = p.reduce((b, q) => (q[1] > b[1] ? q : b), [0, 0]);
  const near = p.reduce((b, q) => (Math.abs(q[0] - at * PER_KM) < Math.abs(b[0] - at * PER_KM) ? q : b), p[0] ?? [0, 0]);
  const speed = near[0] ? near[1] / near[0] : 0;
  const exact = useMemo(() => Array.from({ length: 201 }, (_, i): [number, number] => [(i / 200) * PER_KM, flowWithoutDawdling(i / 200, top) * 3600]), [top]);
  return (
    <DemoFrame>
      <div ref={box}>
        <Chart label="Cars passing per hour against cars per kilometre" redraw={tick} x={[0, PER_KM]} y={[0, 3300]} height={330} xName="cars per kilometre of one lane" yName="cars passing per hour" series={[{ points: exact, colour: INK.exact, dash: [5, 5], width: 1.4 }, { points: p, colour: INK.live, dots: true, width: 3.5 }]} mark={{ x: at * PER_KM, says: 'your road' }} />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.live} dot>measured on a ring road of 500 cells</Key>
          <Key colour={INK.exact} dashed>if nobody dawdled, exact</Key>
        </Legend>
        <LabeledSlider label="Your road: share of it taken by cars" min={0.01} max={0.99} step={0.01} value={at} displayValue={share(at)} onValueChange={setAt} />
        <LabeledSlider label="Chance that a driver dawdles" min={0} max={0.6} step={0.05} value={dawdle} displayValue={share(dawdle)} onValueChange={setDawdle} />
        <LabeledSlider label="Top speed" min={1} max={5} value={top} displayValue={`${Math.round(top * CELL_METRES * 3.6)} km/h`} onValueChange={setTop} />
        <Stats>
          <DemoStat value={count(Math.round(near[1]))} label="cars pass in an hour" />
          <DemoStat value={`${Math.round(speed)} km/h`} label="average speed" />
          <DemoStat value={count(Math.round(best[1]))} label="most that can pass" />
          <DemoStat value={count(Math.round(best[0]))} label="cars per km at that point" />
        </Stats>
        <DemoCallout>
          {p.length < DENSITIES.length
            ? 'Measuring one road after another.'
            : near[0] < best[0] * 0.8
              ? 'There is room on your road. Every additional car also gets through.'
              : near[0] > best[0] * 1.3
                ? `Your road is past its best. With more cars on it, fewer get through: it carries ${share(near[1] / best[1])} of what it could.`
                : `Your road is close to the most it can carry. ${dawdle ? 'In this state a small disturbance is enough to start a jam.' : 'Since nobody dawdles, no jam starts by itself.'}`}
        </DemoCallout>
        <DemoNote>Each dot is the average over 400 seconds on a road with that many cars. Without dawdling the flow is the smaller of density × top speed and the share of empty cells.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
