'use client';

import { useRef, useState } from 'react';
import { drive, flow, newRoad, stepRoad, type Road } from '@/lib/pdes/traffic';
import { EMBER } from '../shared/colours';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, OptionGroup, paintGrid, Panel, PlayButtons, Row, Scale, Sliders, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const N = 240;
const LIGHT = 150;
const ROWS = 150;
/** One unit of time is 120 s: 2 km at 60 km/h. */
const UNIT = 120;
const SPAN = 300 / UNIT;
interface World {
  road: Road;
  time: number;
  cars: number[];
  owed: number;
  rows: Float64Array[];
  red: Uint8Array;
  through: number[];
}
const fresh = (inflow: number): World => {
  const cars: number[] = [];
  // 300 places on the road.
  for (let c = 0.5; c < 300 * inflow; c++) cars.push(c / (300 * inflow));
  return { road: newRoad(new Float64Array(N).fill(inflow), false, inflow), time: 0, cars: cars.reverse(), owed: 0, rows: [], red: new Uint8Array(0), through: [] };
};
/** A road with a traffic light: queues, the wave of starting cars, and the most that a light can pass. */
export function RedLightDemo() {
  const [inflow, setInflow] = useState(0.18);
  const [red, setRed] = useState(35);
  const [green, setGreen] = useState(35);
  const [mode, setMode] = useState<'timer' | 'red' | 'green'>('timer');
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const world = useRef<World | null>(null);
  const begun = useRef(false);
  world.current ??= fresh(0.18);
  const w0 = world.current;
  const stop = (t: number) => (mode === 'timer' ? (t * UNIT) % (red + green) < red : mode === 'red');
  const box = useRef<HTMLDivElement>(null);
  const run = (span: number, quiet = false) => {
    const w = world.current!;
    const ratio = 0.9;
    const dt = ratio / N;
    for (w.owed += span; w.owed > dt; w.owed -= dt) {
      const closed = stop(w.time);
      if (closed) w.road.red.add(LIGHT);
      else w.road.red.delete(LIGHT);
      w.road.inflow = inflow;
      stepRoad(w.road, ratio);
      const d = w.road.density;
      const edge = (LIGHT + 1) / N;
      w.cars = w.cars.flatMap((x) => {
        const q = clamp(x * N - 0.5, 0, N - 1.001);
        const i = Math.floor(q);
        // At a closed light, what is beyond it does not count.
        const r = closed && i === LIGHT ? d[i] : d[i] + (q - i) * (d[i + 1] - d[i]);
        const y = x + dt * drive(r);
        if (x < edge && y >= edge) {
          if (closed) return [Math.min(x, edge - 1e-6)];
          w.through.push(w.time);
        }
        return y < 1 ? [y] : [];
      });
      const last = w.cars.length ? w.cars[w.cars.length - 1] : 1;
      if (d[0] < 0.9 && last > 1 / (300 * Math.max(0.01, inflow))) w.cars.push(Math.min(last - 1 / (300 * Math.max(0.01, inflow)), 0.01));
      const before = Math.floor((w.time / SPAN) * ROWS);
      w.time += dt;
      if (Math.floor((w.time / SPAN) * ROWS) !== before) {
        w.rows.push(Float64Array.from(d));
        if (w.rows.length > ROWS) w.rows.shift();
      }
    }
    w.through = w.through.filter((t) => t > w.time - 1);
    if (!quiet) tick((n) => n + 1);
  };
  // The road has been busy for three minutes when the reader arrives.
  if (!begun.current) {
    begun.current = true;
    run(180 / UNIT, true);
  }
  useSimLoop((dt) => run((dt * 9) / UNIT), running, box);
  const restart = (r = inflow) => {
    world.current = fresh(r);
    tick((n) => n + 1);
  };
  const closed = stop(w0.time);
  let queue = 0;
  for (let i = LIGHT; i >= 0 && (w0.road.density[i] > 0.8 || i > LIGHT - 2); i--) if (w0.road.density[i] > 0.8) queue++;
  const share = green / (red + green);
  const most = 0.25 * share;
  const wants = inflow > 0.5 ? 0.25 : flow(inflow);
  const hourly = (q: number) => Math.round((q * 150 * 60) / 10) * 10;
  const heavy = mode === 'timer' && wants > most;
  const edgeX = (LIGHT + 1) / N;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage label={`A road with a light that is ${closed ? 'red' : 'green'}`} height={() => 110} draw={(ctx, w, h) => {
          ctx.fillStyle = '#1b1d30';
          ctx.fillRect(0, 48, w, 44);
          for (const x of w0.cars) {
            ctx.fillStyle = INK.now;
            ctx.fillRect(x * w - 1.4, 60, Math.max(2.4, w / 380), 20);
          }
          line(ctx, edgeX * w, 46, edgeX * w, 94, closed ? INK.warn : INK.other, 3);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(edgeX * w - 9, 6, 18, 36);
          disc(ctx, edgeX * w, 15, 6, closed ? '#ef4444' : '#450a0a');
          disc(ctx, edgeX * w, 32, 6, closed ? '#052e16' : '#22c55e');
          label(ctx, `${fmt(w0.time * UNIT, 0)} s`, 10, 16, INK.text);
          label(ctx, 'driving →', 10, h - 9, INK.dim);
        }} />
        <Stage label="Density along the road" height={() => 150} draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, 1], y: [0, 1.02], left: 0, right: 0, bottom: 8, top: 24, yTicks: [0.5], yName: 'density (top: bumper to bumper)' });
          c.upright(edgeX, closed ? INK.warn : INK.other);
          c.curve(Array.from(w0.road.density, (r, i) => [(i + 0.5) / N, r] as const), INK.now, 2.8);
        }} />
        <Panel title="The last five minutes: place across, newest moment on top">
          <Stage label="Density at every place over the last five minutes" height={(w) => clamp(w * 0.4, 200, 300)} draw={(ctx, w, h) => {
            const rows = w0.rows;
            paintGrid(ctx, N, ROWS, (_i, x, y) => (rows.length - 1 - y >= 0 ? 0.04 + 0.9 * rows[rows.length - 1 - y][x] : null), EMBER, { x: 0, y: 0, w, h });
          }} />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Scale colours={EMBER} from="empty" to="standing still" />
          <Key colour={INK.now}>cars and density</Key>
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => restart()} resetLabel="Clear the queue" />
          <OptionGroup aria-label="Light" options={[{ value: 'timer', label: 'On a timer' }, { value: 'red', label: 'Hold red' }, { value: 'green', label: 'Hold green' }]} value={mode} onValueChange={setMode} />
          <ActionButton onClick={() => { for (let k = 0; k < 6; k++) run(10 / UNIT); }}>One minute on</ActionButton>
        </Row>
        <Sliders>
          <LabeledSlider label="Density of the arriving traffic" value={inflow} min={0.02} max={0.45} step={0.01} displayValue={`${Math.round(150 * inflow)} cars per km`} onValueChange={setInflow} />
          <LabeledSlider label="Red" value={red} min={5} max={80} step={1} displayValue={`${red} s`} onValueChange={setRed} />
          <LabeledSlider label="Green" value={green} min={5} max={80} step={1} displayValue={`${green} s`} onValueChange={setGreen} />
        </Sliders>
        <Stats>
          <DemoStat value={`${fmt((queue * 2000) / N, 0)} m`} label="length of the queue now" alarming={queue > 90} />
          <DemoStat value={String(hourly(wants))} label="cars an hour want to come" alarming={heavy} />
          <DemoStat value={String(mode === 'timer' ? hourly(most) : mode === 'red' ? 0 : hourly(0.25))} label="cars an hour the light can pass" />
        </Stats>
        <Callout tone={heavy ? 'rose' : undefined}>
          {mode === 'red'
            ? 'The end of the queue walks backwards, and quickly if traffic is dense. Hold green now, and a second wave runs back through the queue: the news that one may drive.'
            : heavy
              ? 'More cars come than the light can pass, so each round leaves a longer queue than the last. Only a longer share of green, or fewer cars, will help. In this model the picture ends at the beginning of the road.'
              : 'On green the queue thins out like a fan. The last car can only start when that news has reached it, long after the light has changed.'}
        </Callout>
        <DemoNote>A road of 2 km with a top speed of 60 km/h and room for 150 cars per km, shown nine times as fast as it happens. Cars in this model start and brake at once, so real lights pass fewer.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
