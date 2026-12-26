'use client';

import React, { useMemo, useRef, useState } from 'react';
import { CELL_METRES, meanSpeed, newRoad, standing, stepRoad } from '@/lib/cellular-automata/traffic';
import { ActionButton, CellBoard, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, INK, LabeledSlider, Legend, PlayButtons, Stats, Swatch, count, disc, label, rgb, several, share, useCanvas, useStepper, useStill, useTick, useWide, type Rgb } from '../shared/Kit';

const L = 200;
const ROWS = 100;
/** Slow to fast; standing cars are also drawn with a ring. */
const SPEEDS = ['#fb7185', '#fb923c', '#fbbf24', '#a3e635', '#2dd4bf', '#38bdf8'];
const COLOURS: Rgb[] = [[16, 16, 38], ...SPEEDS.map(rgb)];
const KMH = CELL_METRES * 3.6;

export function RingRoad() {
  const [cars, setCars] = useState(44);
  const [dawdle, setDawdle] = useState(0.25);
  const [again, setAgain] = useState(0);
  const still = useStill();
  const [running, setRunning] = useState(!still);
  const [speed, setSpeed] = useState(8);
  const wide = useWide();
  const [tick, redraw] = useTick();
  const box = useRef<HTMLDivElement>(null);
  const tag = [cars, again].join();
  const make = () => {
    const road = newRoad(L, cars, { dawdle, seed: 3 + again });
    const film = new Uint8Array(L * ROWS);
    const out = { tag, road, film, was: road.at.slice() };
    for (let k = 0; k < ROWS; k++) advance(out);
    return out;
  };
  const advance = (r: { road: ReturnType<typeof newRoad>; film: Uint8Array; was: Int32Array }) => {
    r.was = r.road.at.slice();
    stepRoad(r.road);
    r.film.copyWithin(0, L);
    r.film.fill(0, L * (ROWS - 1));
    r.road.at.forEach((x, i) => (r.film[L * (ROWS - 1) + x] = r.road.speed[i] + 1));
  };
  const first = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  const held = useRef(first);
  if (held.current.tag !== tag) held.current = make();
  const r = held.current;
  r.road.dawdle = dawdle;
  useStepper(speed, running, box, () => advance(r), redraw, 5);
  const spot = (x: number, w: number, h: number): [number, number] => {
    const a = (x / L) * 2 * Math.PI - Math.PI / 2;
    return [w / 2 + Math.cos(a) * (w / 2 - 26), h / 2 + Math.sin(a) * (h / 2 - 26)];
  };
  const ref = useCanvas(
    (ctx, w, h) => {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = wide ? 18 : 14;
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, w / 2 - 26, h / 2 - 26, 0, 0, 2 * Math.PI);
      ctx.stroke();
      r.road.at.forEach((x, i) => {
        const [a, b] = spot(x, w, h);
        const v = r.road.speed[i];
        disc(ctx, a, b, wide ? 5 : 3.2, SPEEDS[v]);
        if (!v) {
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(a, b, wide ? 7 : 4.8, 0, 2 * Math.PI);
          ctx.stroke();
        }
      });
      label(ctx, `${Math.round(meanSpeed(r.road) * KMH)} km/h`, w / 2, h / 2 - 8, INK.exact, 'center', '600 22px ui-sans-serif, system-ui, sans-serif');
      label(ctx, 'average speed', w / 2, h / 2 + 14, INK.dim, 'center');
    },
    [tick, tag, wide],
  );
  const stop = (i: number) => {
    r.road.speed[i] = 0;
    redraw();
  };
  const brake = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const q = e.currentTarget.getBoundingClientRect();
    let [best, far] = [-1, 30];
    r.road.at.forEach((x, i) => {
      const [a, b] = spot(x, q.width, q.height);
      const d = Math.hypot(a - (e.clientX - q.left), b - (e.clientY - q.top));
      if (d < far) [best, far] = [i, d];
    });
    if (best >= 0) stop(best);
  };
  const jam = standing(r.road);
  return (
    <DemoFrame>
      <canvas ref={ref} role="img" aria-label="Cars on a ring road, coloured by speed" className="block w-full cursor-pointer" style={{ height: 300, background: INK.background }} onPointerDown={brake} />
      <p className="px-4 py-2 text-xs text-muted-foreground">The road cut open, one line for each second. The newest is at the bottom, and cars drive to the right.</p>
      <CellBoard width={L} height={ROWS} read={() => r.film} colours={COLOURS} redraw={[tick, tag].join()} label="The road at every second, one line under another" boxRef={box} />
      <DemoControls>
        <Legend>{SPEEDS.map((c, v) => <Swatch key={v} colour={c}>{v ? `${Math.round(v * KMH)} km/h` : 'standing'}</Swatch>)}</Legend>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setAgain(again + 1)} resetLabel="Start again">
          <ActionButton onClick={() => stop(Math.floor(r.road.at.length / 2))}>Brake one car</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Cars on the road" min={2} max={160} value={cars} onValueChange={setCars} />
        <LabeledSlider label="Chance that a driver dawdles" min={0} max={0.6} step={0.05} value={dawdle} displayValue={share(dawdle)} onValueChange={setDawdle} />
        <LabeledSlider label="Seconds of traffic per second" min={1} max={40} value={speed} onValueChange={setSpeed} />
        <Stats>
          <DemoStat value={count(cars)} label={`cars on ${((L * CELL_METRES) / 1000).toFixed(1)} km`} />
          <DemoStat value={count(jam)} label="standing now" />
          <DemoStat value={share(cars / L)} label="of the road is taken" />
        </Stats>
        <DemoCallout>
          {dawdle === 0
            ? cars * 6 <= L
              ? 'Nobody dawdles and there is room for all, so everyone reaches top speed. Brake one car: the gap it leaves heals.'
              : 'Nobody dawdles, but there are too many cars for everyone to drive at top speed. The traffic is slow and even.'
            : jam > cars * 0.15
              ? `${several(jam, 'car')} ${jam === 1 ? 'is' : 'are'} standing, and nothing blocks the road. In the lower picture the jams are the reddish bands that slant to the left: cars leave at the front, others join at the back, so the jam travels against the traffic.`
              : 'The traffic flows. Now and then a driver who dawdles makes the next one brake, and the disturbance dies out. Add cars until it no longer does.'}
        </DemoCallout>
        <DemoNote>Kai Nagel and Michael Schreckenberg’s model of 1992. A cell is 7.5 metres and a step one second. Every driver speeds up by one, slows down to avoid the car ahead, sometimes dawdles, and moves. Tap a car to make it brake.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
