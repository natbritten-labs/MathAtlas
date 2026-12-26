'use client';

import { useMemo, useRef, useState } from 'react';
import { drive, firstShock, newRoad, signal, stepRoad } from '@/lib/pdes/traffic';
import { EMBER } from '../shared/colours';
import { CurvePad } from '../shared/CurvePad';
import { ActionButton, Callout, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, line, paintGrid, Panel, PlayButtons, polyline, Row, Scale, Stage, Stats, ToggleButton, useRunning, useSimLoop } from '../shared/kit';

const N = 200;
const END = 2.4;
const ROWS = 160;
const CARS = 26;
const PRESETS: [string, (x: number) => number][] = [
  ['A gentle swell', (x) => 0.38 + 0.24 * Math.exp(-(((x - 0.35) / 0.13) ** 2))],
  ['Two crowds', (x) => 0.2 + 0.45 * Math.exp(-(((x - 0.2) / 0.06) ** 2)) + 0.3 * Math.exp(-(((x - 0.6) / 0.08) ** 2))],
  ['A standing jam', (x) => (x > 0.45 && x < 0.65 ? 0.97 : 0.15)],
  ['Even traffic', () => 0.4],
];
const make = (f: (x: number) => number) => Float64Array.from({ length: N }, (_, i) => f((i + 0.5) / N));
/** A ring road whose traffic the reader draws; signals run through it, cross, and leave a jam. */
export function DrawTrafficDemo() {
  const [start, setStart] = useState(() => make(PRESETS[0][1]));
  const [time, setTime] = useState(0.2);
  const [running, setRunning] = useRunning();
  const [signals, setSignals] = useState(true);
  const [paths, setPaths] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setTime((t) => (t + 0.12 * dt) % END), running, box);
  const film = useMemo(() => {
    const road = newRoad(start);
    const each = Math.ceil((END / ROWS) * N / 0.9);
    const ratio = ((END / ROWS) * N) / each;
    const rows = [Float64Array.from(start)];
    // Cars start with equal numbers between them, and drive at the speed of the traffic round them.
    const total = start.reduce((a, b) => a + b, 0);
    const cars: number[][] = [];
    let [sum, next] = [0, 0.5];
    if (total > 0.5) for (let i = 0; i < N; i++) {
      sum += (start[i] * CARS) / total;
      while (sum > next && cars.length < CARS) {
        cars.push([(i + 1 - (sum - next) / ((start[i] * CARS) / total)) / N]);
        next++;
      }
    }
    for (let k = 1; k <= ROWS; k++) {
      for (let s = 0; s < each; s++) {
        stepRoad(road, ratio);
        for (const c of cars) {
          const x = c[k] ?? c[k - 1];
          const q = (((x * N - 0.5) % N) + N) % N;
          const i = Math.floor(q);
          c[k] = x + (ratio / N) * drive(road.density[i] + (q - i) * (road.density[(i + 1) % N] - road.density[i]));
        }
      }
      rows.push(Float64Array.from(road.density));
    }
    // A signal keeps its density until it runs into an edge.
    const rays = Array.from({ length: 40 }, (_, j) => {
      const i = Math.floor(((j + 0.5) * N) / 40);
      const c = signal(start[i]);
      let k = 1;
      const x0 = (i + 0.5) / N;
      for (; k <= ROWS; k++) {
        const at = Math.floor(((((x0 + (c * k * END) / ROWS) % 1) + 1) % 1) * N);
        if (Math.abs(rows[k][at] - start[i]) > 0.045) break;
      }
      return { x: x0, c, end: ((k - 1) * END) / ROWS };
    });
    return { rows, cars, rays, average: total / N };
  }, [start]);
  const k = clamp(Math.round((time / END) * ROWS), 0, ROWS);
  const now = film.rows[k];
  const speed = film.average > 0 ? now.reduce((s, r) => s + r * drive(r), 0) / now.reduce((s, r) => s + r, 0) : 1;
  let edge = 0;
  now.forEach((r, i) => (edge = Math.max(edge, now[(i + 1) % N] - r)));
  const shock = firstShock(start);
  const wrap = (x: number) => ((x % 1) + 1) % 1;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage label="Cars on the ring road, laid out straight" height={() => 74} draw={(ctx, w, h) => {
          ctx.fillStyle = '#1b1d30';
          ctx.fillRect(0, 14, w, h - 28);
          line(ctx, 0, h / 2, w, h / 2, 'rgba(255,255,255,0.12)', 2, [12, 12]);
          film.cars.forEach((c, i) => {
            const x = wrap(c[k]) * w;
            ctx.fillStyle = i ? INK.now : INK.start;
            ctx.beginPath();
            ctx.roundRect?.(x - 7, h / 2 - 5, 14, 10, 3);
            ctx.fill();
          });
        }} />
        <CurvePad
          label="Density of the traffic at the start"
          values={start}
          onChange={(v) => { setStart(v.map((q) => clamp(q, 0, 1))); }}
          axes={{ x: [0, 1], y: [0, 1], left: 0, right: 0, top: 26, bottom: 6, yTicks: [0.5], yName: 'density: draw your own start (top: bumper to bumper)' }}
          height={() => 190}
          dash={[6, 5]}
          extra={(c, ctx) => {
            c.inside(() => {
              ctx.fillStyle = INK.nowSoft;
              ctx.beginPath();
              ctx.moveTo(c.X(0), c.Y(0));
              now.forEach((r, i) => ctx.lineTo(c.X((i + 0.5) / N), c.Y(r)));
              ctx.lineTo(c.X(1), c.Y(0));
              ctx.fill();
            });
            c.curve(Array.from(now, (r, i) => [(i + 0.5) / N, r] as const), INK.now, 3);
          }}
        />
        <Panel title="The whole story: place across, time upwards. Tap to go to a moment">
          <Stage
            label="Density at every place and time, with the paths of signals"
            height={(w) => clamp(w * 0.5, 240, 360)}
            pointer={{ start: (_x, y, _w, h) => { setRunning(false); setTime(clamp(1 - y / h, 0, 1) * END); return {}; }, move: (_x, y, _s, _w, h) => setTime(clamp(1 - y / h, 0, 1) * END) }}
            draw={(ctx, w, h) => {
              paintGrid(ctx, N, ROWS, (_i, x, y) => 0.04 + 0.9 * film.rows[ROWS - y][x], EMBER, { x: 0, y: 0, w, h });
              const Y = (t: number) => h * (1 - t / END);
              // The road is a ring: a line that leaves on one side comes in on the other.
              const winding = (at: (t: number) => number, end: number, colour: string, width: number) => {
                let piece: [number, number][] = [];
                let before = 0;
                for (let s = 0; s <= 60; s++) {
                  const t = (end * s) / 60;
                  const x = at(t);
                  const turn = Math.floor(x);
                  if (s && turn !== before) {
                    polyline(ctx, piece, colour, width);
                    piece = [];
                  }
                  before = turn;
                  piece.push([wrap(x) * w, Y(t)]);
                }
                polyline(ctx, piece, colour, width);
              };
              if (signals) for (const r of film.rays) winding((t) => r.x + r.c * t, r.end, 'rgba(45, 212, 191, 0.75)', 1.4);
              if (paths) film.cars.forEach((c, i) => winding((t) => c[Math.round((t / END) * ROWS)], END, i ? 'rgba(255, 255, 255, 0.4)' : INK.start, i ? 1 : 2.4));
              line(ctx, 0, Y(time), w, Y(time), INK.exact, 2);
            }}
          />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dashed>start</Key>
          <Key colour={INK.now}>density now</Key>
          <Scale colours={EMBER} from="empty road" to="standing still" />
          {signals && <Key colour={INK.other}>signals: each carries one density</Key>}
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setTime(0)} resetLabel="Back to the start" />
          <ToggleButton aria-label="Signals" pressed={signals} onPressedChange={setSignals}>Signals</ToggleButton>
          <ToggleButton aria-label="Paths of cars" pressed={paths} onPressedChange={setPaths}>Paths of cars</ToggleButton>
          {PRESETS.map(([name, f]) => (
            <ActionButton key={name} onClick={() => { setStart(make(f)); setTime(0); setRunning(true); }}>{name}</ActionButton>
          ))}
        </Row>
        <LabeledSlider label="Time" value={time} min={0} max={END} step={0.01} displayValue={`${fmt(60 * time, 0)} s`} onValueChange={(v) => { setRunning(false); setTime(v); }} />
        <Stats>
          <DemoStat value={`${fmt(60 * speed, 0)} km/h`} label="average speed of the cars" />
          <DemoStat value={shock < END ? `${fmt(60 * shock, 0)} s` : 'not here'} label="first signals cross, from the steepest rise" />
          <DemoStat value={edge > 0.12 ? 'yes' : 'no'} label="a sharp edge now?" alarming={edge > 0.12} />
          <DemoStat value={fmt(100 * film.average, 0)} label="cars for every 100 places" />
        </Stats>
        <Callout tone={edge > 0.12 ? 'rose' : undefined}>
          {film.average < 0.005
            ? 'An empty road. Draw some traffic on it.'
            : edge > 0.12
              ? 'Signals have run into each other, and a place cannot have two densities. An edge has formed: drivers come upon the crowd without warning. Watch which way it moves. Every car drives forward, while the edge may go backwards.'
              : shock > END
                ? 'The density rises nowhere steeply enough for signals to meet in this time. Draw a steeper crowd.'
                : 'Each signal carries its density along at a steady speed: forwards in thin traffic, backwards in thick. Where a thin stretch lies behind a thick one, they are bound to meet.'}
        </Callout>
        <DemoNote>A ring road of 1 km with a top speed of 60 km/h; speed falls evenly with density. The equation is solved by Godunov’s method on {N} cells, so an edge is two or three cells wide. Speeds and paths of the {CARS} cars follow from the density.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
