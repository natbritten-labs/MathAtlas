'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { assimilate, meanOf, newEnsemble, PLACES, rmse, someWeather, spreadOf, stepEnsemble, stepWeather, typical, type Ensemble } from '@/lib/chaos/weather';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, disc, fmt, INK, Key, Keep, label, Legend, line, Pair, Panel, PlayButtons, polyline, SMALL, Stage, useRunning, useSimLoop } from '../shared/kit';

const MEMBERS = 24;
const NOISE = 0.5;
const SHOWN = 400;
const PACE = 8;
/** Error of a guess that knows only the climate. */
const CLIMATE = 3.6;
type Preset = 'few' | 'spaced' | 'half';
const PRESETS: Record<Preset, number[]> = {
  few: [0, 8, 16, 24, 32],
  spaced: Array.from({ length: 14 }, (_, i) => Math.round((i * PLACES) / 14)),
  half: Array.from({ length: 14 }, (_, i) => i + 3),
};
interface World {
  truth: Float64Array;
  e: Ensemble;
  errors: number[];
  spreads: number[];
  gaussian: () => number;
}
function step(w: World, stations: readonly number[]) {
  stepWeather(w.truth);
  stepEnsemble(w.e);
  if (stations.length) assimilate(w.e, stations.map((place) => ({ place, value: w.truth[place] + NOISE * w.gaussian() })), NOISE);
  const mean = meanOf(w.e);
  w.errors.push(rmse(mean, w.truth));
  w.spreads.push(typical(spreadOf(w.e, mean)));
  if (w.errors.length > SHOWN) {
    w.errors.shift();
    w.spreads.shift();
  }
}
function newWorld(): World {
  const w: World = { truth: someWeather(5), e: newEnsemble(someWeather(99), MEMBERS, 3, 4), errors: [], spreads: [], gaussian: makeRng(3).gaussian };
  for (let i = 0; i < 40; i++) stepEnsemble(w.e);
  for (let i = 0; i < 160; i++) step(w, PRESETS.spaced);
  return w;
}
/** Build a network of weather stations, and see whether the forecast stays on the track of the real weather. */
export function AssimilateDemo() {
  const world = useRef<World | null>(null);
  world.current ??= newWorld();
  const [stations, setStations] = useState<boolean[]>(() => Array.from({ length: PLACES }, (_, i) => PRESETS.spaced.includes(i)));
  const [cursor, setCursor] = useState(0);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const owed = useRef(0);
  const list = stations.flatMap((on, i) => (on ? [i] : []));
  useSimLoop((dt) => {
    owed.current += dt * PACE;
    const n = Math.min(4, Math.floor(owed.current));
    if (!n) return;
    owed.current = Math.min(1, owed.current - n);
    for (let i = 0; i < n; i++) step(world.current!, list);
    tick((v) => v + 1);
  }, running, box);
  const w = world.current;
  const mean = meanOf(w.e);
  const now = w.errors.slice(-60).reduce((a, b) => a + b, 0) / Math.min(60, w.errors.length);
  const toggle = (i: number) => {
    setCursor(i);
    setStations((s) => s.map((v, k) => (k === i ? !v : v)));
  };
  const preset = (Object.keys(PRESETS) as Preset[]).find((p) => PRESETS[p].length === list.length && PRESETS[p].every((i) => stations[i])) ?? 'own';
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="Forty places round the globe: tap one to add or remove its station">
            <Stage
              label="The real weather and the forecast round a circle of latitude. Arrow keys choose a place, Enter adds or removes its station."
              height={(wide) => clamp(wide * 0.92, 300, 460)}
              pointer={{
                start: (px, py, wide, h) => {
                  const a = Math.atan2(px - wide / 2, h / 2 - py);
                  toggle((Math.round((a / (2 * Math.PI)) * PLACES) + PLACES) % PLACES);
                  return {};
                },
                move: () => {},
              }}
              onKeyDown={(ev) => {
                const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
                if (d) setCursor((c) => (c + d + PLACES) % PLACES);
                else if (ev.key === 'Enter' || ev.key === ' ') toggle(cursor);
                else return;
                ev.preventDefault();
              }}
              draw={(ctx, wide, h) => {
                const R = Math.min(wide, h) / 2 - 22;
                const at = (i: number, v: number): [number, number] => {
                  const r = R * (0.5 + clamp(v, -10, 14) * 0.026);
                  const a = (2 * Math.PI * i) / PLACES;
                  return [wide / 2 + r * Math.sin(a), h / 2 - r * Math.cos(a)];
                };
                const ring = (x: ArrayLike<number>) => Array.from({ length: PLACES + 1 }, (_, i) => at(i % PLACES, x[i % PLACES]));
                for (const m of w.e.members) polyline(ctx, ring(m), INK.crowdSoft, 1);
                polyline(ctx, ring(mean), INK.crowd, 2, [5, 3]);
                polyline(ctx, ring(w.truth), INK.two, 2.4);
                for (let i = 0; i < PLACES; i++) {
                  const a = (2 * Math.PI * i) / PLACES;
                  const [x, y] = [wide / 2 + (R + 10) * Math.sin(a), h / 2 - (R + 10) * Math.cos(a)];
                  if (stations[i]) {
                    line(ctx, x, y, ...at(i, w.truth[i]), 'rgba(163,230,53,0.35)');
                    disc(ctx, x, y, 6, INK.real);
                  } else {
                    disc(ctx, x, y, 3.2, INK.axis);
                  }
                  if (i === cursor) {
                    ctx.strokeStyle = INK.text;
                    ctx.lineWidth = 1.2;
                    ctx.beginPath();
                    ctx.arc(x, y, 9.5, 0, 2 * Math.PI);
                    ctx.stroke();
                  }
                }
                label(ctx, `typical error ${fmt(w.errors[w.errors.length - 1], 1)}`, wide / 2, h / 2, INK.text, 'center', SMALL);
              }}
            />
          </Panel>
          <Panel title="Error of the forecast’s start, over the past hundred days">
            <Stage
              label="Typical error of the ensemble mean over time, with the spread of the ensemble"
              height={(wide) => clamp(wide * 0.92, 240, 460)}
              draw={(ctx, wide, h) => {
                const c = chart(ctx, wide, h, { x: [0, SHOWN], y: [0, 6], xTicks: [0, 100, 200, 300, 400], xText: (v) => String(v / 4 - 100).replace('-', '−'), yTicks: [0, 1, 2, 3, 4, 5], xName: 'days from now', yName: 'error', left: 26 });
                const off = SHOWN - w.errors.length;
                c.level(CLIMATE, INK.limit);
                c.level(NOISE, INK.real);
                c.curve(w.spreads.map((v, i) => [i + off, v]), INK.crowd, 1.5, [5, 3]);
                c.curve(w.errors.map((v, i) => [i + off, v]), INK.one, 2.2);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.two}>the real weather</Key>
          <Key colour={INK.crowd} dashed>average of {MEMBERS} runs; their spread</Key>
          <Key colour={INK.real} dot>a station; the error of its readings</Key>
          <Key colour={INK.one}>error of the average</Key>
          <Key colour={INK.limit} dashed>knowing only the climate</Key>
        </Legend>
        <OptionGroup aria-label="Network" options={[{ value: 'few', label: '5 stations' }, { value: 'half', label: '14 on one side' }, { value: 'spaced', label: '14 spread out' }, ...(preset === 'own' ? [{ value: 'own' as const, label: 'Your network' }] : [])]} value={preset as Preset | 'own'} onValueChange={(v) => v !== 'own' && setStations(Array.from({ length: PLACES }, (_, i) => PRESETS[v].includes(i)))} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => setStations(new Array(PLACES).fill(false))} disabled={!list.length}>Remove all</ActionButton>
        </PlayButtons>
        {[0, 1].map((k) => (
          <Keep key={k} name={`stations ${k + 1}`} value={stations.slice(20 * k, 20 * k + 20).reduce((s, on, i) => s + (on ? 2 ** i : 0), 0)} min={0} max={2 ** 20 - 1} onRestore={(v) => setStations((s) => s.map((on, i) => (i >= 20 * k && i < 20 * k + 20 ? Math.floor(Math.round(v) / 2 ** (i - 20 * k)) % 2 === 1 : on)))} />
        ))}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={list.length} label="stations, out of 40 places" />
          <DemoStat value={fmt(now, 2)} label="error, average of 15 days" />
        </div>
        <Callout>
          {!list.length
            ? 'No readings at all. The runs go their own ways, and their average drifts towards the climate.'
            : now < NOISE
              ? `The forecast has locked on. Its error, ${fmt(now, 2)}, is smaller than the error of a single reading, ${NOISE}: the equations carry knowledge from one place to the next and from one day to the next.`
              : now < 2
                ? 'The forecast follows the weather most of the time, and slips now and then. Look for the longest gap in the network.'
                : 'The forecast has not found the real weather, or has lost it. Errors grow faster in the gaps than the stations can remove them.'}
        </Callout>
        <DemoNote>Four times a day every station reports, with a random error of {NOISE}. The runs are then pulled towards the readings by an ensemble Kalman filter (the square-root form of Whitaker and Hamill, 2002). Each pull reaches about twelve places.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
