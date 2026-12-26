'use client';

import { useEffect, useRef, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { DAYS_PER_UNIT, PUSH, someWeather, STEP, stepWeather } from '@/lib/chaos/weather';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const PER_DAY = 1 / (STEP * DAYS_PER_UNIT);
const SHOWN = 160;
const [LOW, HIGH, BINS] = [-12, 20, 64];
interface Half {
  x: Float64Array;
  trail: number[];
  bins: Float64Array;
  sum: number;
  n: number;
}
interface World { a: Half; b: Half; steps: number }
const half = (x: Float64Array): Half => ({ x, trail: [], bins: new Float64Array(BINS), sum: 0, n: 0 });
function advance(h: Half, push: number) {
  stepWeather(h.x, push);
  h.trail.push(h.x[0]);
  if (h.trail.length > SHOWN) h.trail.shift();
  for (const v of h.x) {
    h.bins[clamp(Math.floor(((v - LOW) / (HIGH - LOW)) * BINS), 0, BINS - 1)]++;
    h.sum += v;
  }
  h.n += h.x.length;
}
function begin(push: number): World {
  const x = someWeather(8);
  const y = x.slice();
  y[20] += 1e-3;
  const w = { a: half(x), b: half(y), steps: 0 };
  // Forty days to part, then a few hundred to fill the towers.
  for (let i = 0; i < 40 * PER_DAY; i++) {
    stepWeather(w.a.x);
    stepWeather(w.b.x, push);
  }
  for (let i = 0; i < 400 * PER_DAY; i++) {
    advance(w.a, PUSH);
    advance(w.b, push);
    w.steps++;
  }
  return w;
}
const [PUSH_FROM, PUSH_TO, PUSH_STEP] = [5.5, 11.5, 0.25];
/** A value that counts as a heat wave. */
const HOT = 10;
const hot = (h: Half) => h.bins.reduce((s, v, i) => (LOW + (i * (HIGH - LOW)) / BINS >= HOT ? s + v : s), 0) / h.n;
/** The average for one push, from a planet of its own. */
function averageFor(push: number): number {
  const x = someWeather(21, undefined, push, 40 * PER_DAY);
  let s = 0;
  const n = 1500 * PER_DAY;
  for (let i = 0; i < n; i++) {
    stepWeather(x, push);
    for (const v of x) s += v;
  }
  return s / (n * x.length);
}
/** Two weathers that have nothing in common day by day, and the same climate. */
export function SameClimateDemo() {
  const [push, setPush] = useState(PUSH);
  const world = useRef<World | null>(null);
  world.current ??= begin(PUSH);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  // Averages for every push on the slider, one planet after another.
  const [curve, setCurve] = useState<[number, number][]>([]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const found: [number, number][] = [];
    const next = () => {
      const f = PUSH_FROM + found.length * PUSH_STEP;
      if (f > PUSH_TO) return;
      found.push([f, averageFor(f)]);
      setCurve(found.slice());
      timer = setTimeout(next, 30);
    };
    timer = setTimeout(next, 300);
    return () => clearTimeout(timer);
  }, []);
  const owed = useRef(0);
  useSimLoop((dt) => {
    owed.current += dt * 3 * PER_DAY;
    const n = Math.min(12, Math.floor(owed.current));
    if (!n) return;
    owed.current = Math.min(2, owed.current - n);
    const w = world.current!;
    for (let i = 0; i < n; i++) {
      advance(w.a, PUSH);
      advance(w.b, push);
      w.steps++;
    }
    tick((v) => v + 1);
  }, running, box);
  const { a, b, steps } = world.current;
  const [ma, mb] = [a.sum / a.n, b.sum / b.n];
  const density = (h: Half) => Array.from(h.bins, (v, i): [number, number] => [LOW + ((i + 0.5) * (HIGH - LOW)) / BINS, (v / h.n) * BINS / (HIGH - LOW)]);
  const daily = a.trail.reduce((s, v, i) => s + Math.abs(v - b.trail[i]), 0) / a.trail.length;
  const change = (v: number) => {
    setPush(v);
    world.current = begin(v);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Panel title="The weather at one place, on both planets, over the past 40 days">
          <Stage
            label="Two weather records that differ day by day"
            height={(w) => clamp(w * 0.3, 180, 250)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, SHOWN - 1], y: [-10, 17], xTicks: [0, 40, 80, 120], xText: (v) => String(v / PER_DAY - 40).replace('-', '−'), yTicks: [-5, 0, 5, 10, 15], xName: 'days from now', yName: 'weather', left: 30 });
              c.curve(a.trail.map((v, i) => [i, v]), INK.two, 2);
              c.curve(b.trail.map((v, i) => [i, v]), INK.one, 2, [6, 3]);
            }}
          />
        </Panel>
        <Pair>
          <Panel title={`How often each value came up, over ${Math.round(steps / PER_DAY).toLocaleString('en-US')} days`}>
            <Stage
              label="Distribution of the weather on both planets"
              height={(w) => clamp(w * 0.72, 230, 300)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [LOW, HIGH], y: [0, 0.14], xTicks: [-10, 0, 10, 20], yTicks: [0, 0.05, 0.1], yText: (v) => `${fmt(100 * v, 0)}%`, xName: 'weather', yName: 'share per unit', left: 36 });
                // The hot days, shaded.
                const tail = density(b).filter(([v]) => v >= HOT);
                c.inside(() => {
                  ctx.beginPath();
                  ctx.moveTo(c.X(HOT), c.bottom);
                  tail.forEach(([v, d]) => ctx.lineTo(c.X(v), c.Y(d)));
                  ctx.lineTo(c.X(HIGH), c.bottom);
                  ctx.fillStyle = INK.oneSoft;
                  ctx.fill();
                });
                c.curve(density(a), INK.two, 2.4);
                c.curve(density(b), INK.one, 2.4, [6, 3]);
              }}
            />
          </Panel>
          <Panel title="Average weather for every push">
            <Stage
              label="Long-run averages of both planets"
              height={(w) => clamp(w * 0.72, 230, 300)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [5, 12], y: [1.5, 3.5], xTicks: [6, 8, 10, 12], yTicks: [2, 2.5, 3], yText: (v) => fmt(v, 1), xName: 'push from the Sun', yName: 'average weather', left: 34 });
                c.curve(curve, INK.theory, 1.6, [4, 4]);
                c.dot(PUSH, ma, INK.two, 9);
                c.dot(push, mb, INK.one, 5.5);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.two}>first planet</Key>
          <Key colour={INK.one} dashed>second planet, begun with an error of 1/1000 at one place</Key>
          <Key colour={INK.theory} dashed>other planets, one for each push</Key>
        </Legend>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => change(PUSH)} resetLabel="Same Sun for both" />
        <LabeledSlider label="Push from the Sun on the second planet" value={push} min={PUSH_FROM} max={PUSH_TO} step={PUSH_STEP} displayValue={fmt(push)} onValueChange={change} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(daily, 1)} label="typical difference on a given day" />
          <DemoStat value={fmt(Math.abs(ma - mb), 2)} label="difference between the averages" />
          <DemoStat value={`${fmt(100 * hot(a), 1)}%`} label={`values above ${HOT}, first planet`} />
          <DemoStat value={`${fmt(100 * hot(b), 1)}%`} label={`values above ${HOT}, second planet`} />
        </div>
        <Callout>
          {push === PUSH
            ? 'Day by day the two have nothing in common. A forecast made on one is worthless on the other. But the hot days, the cold days and the average come out the same, and they do so from any start.'
            : `With ${push > PUSH ? 'more' : 'less'} push the average moves by ${fmt(Math.abs(mb - ma), 2)}, and values above ${HOT} come up ${hot(b) > hot(a) ? 'more' : 'less'} often: ${fmt(100 * hot(b), 1)}% instead of ${fmt(100 * hot(a), 1)}%. Nobody could say what a certain day will be like, but this change can be foretold, and it is the same every time you try.`}
        </Callout>
        <DemoNote>Lorenz’s model of 1996 with 40 places. The curves gather every place, four times a day, after 40 days to forget the start. The first planet has a push of {PUSH}.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
