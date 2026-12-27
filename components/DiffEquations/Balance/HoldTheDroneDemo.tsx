'use client';

import { useMemo, useRef, useState } from 'react';
import { droneRoots, droneStep, type Drone, type Gains } from '@/lib/diff-equations/balance';
import { ActionButton, arrow, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, Grip, ground, INK, Key, LabeledSlider, Legend, line, Pair, Panel, pieces, PlayButtons, Row, Stage, Stats, ToggleButton, useRunning, useSimLoop, type Points } from '../shared/kit';

const H = 1 / 200;
const SPAN = 14;
const TOP = 5;
const PRESETS: { name: string; k: Gains }[] = [
  { name: 'Only “how far”', k: { p: 5, i: 0, d: 0 } },
  { name: 'With “how fast”', k: { p: 5, i: 0, d: 3.4 } },
  { name: 'With “how long” too', k: { p: 5, i: 2.5, d: 3.4 } },
  { name: 'Nervous', k: { p: 28, i: 0, d: 3 } },
];
interface Fly {
  s: Drone;
  t: number;
  gust: number;
  log: [number, number, number][];
}
/** A drone that must hold a height, with load and wind: what each of the three terms of a controller is for. */
export function HoldTheDroneDemo() {
  const box = useRef<HTMLDivElement>(null);
  const rest = useRef(0);
  const [k, setK] = useState<Gains>(PRESETS[1].k);
  const [goal, setGoal] = useState(3);
  const [parcel, setParcel] = useState(true);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const load = parcel ? 2.5 : 0;
  const advance = (f: Fly, h: Gains, g: number, l: number) => {
    f.gust *= 1 - 1.4 * H;
    f.s = droneStep(f.s, g, h, l + f.gust, H);
    if (f.s.y < 0) f.s = { ...f.s, y: 0, v: Math.max(0, f.s.v) };
    if (f.s.y > TOP + 2) f.s = { ...f.s, y: TOP + 2, v: Math.min(0, f.s.v) };
    f.t += H;
    if (Math.round(f.t / H) % 10 === 0) {
      f.log.push([f.t, f.s.y, g]);
      while (f.log.length && f.log[0][0] < f.t - SPAN) f.log.shift();
    }
  };
  const fly = useRef<Fly | null>(null);
  if (!fly.current) {
    // Begin in the middle of a flight: a climb from one metre to three.
    fly.current = { s: { y: 1, v: 0, lift: 9.81, sum: 0 }, t: 0, gust: 0, log: [] };
    for (let i = 0; i < 9 / H; i++) advance(fly.current, PRESETS[1].k, i * H < 2 ? 1 : 3, 2.5);
  }
  useSimLoop((dt) => {
    pieces(rest, dt, H, () => advance(fly.current!, k, goal, load), 20);
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const roots = useMemo(() => droneRoots(k), [k]);
  const worst = Math.max(...roots.map((r) => r[0]));
  const f = fly.current;
  const sag = k.i > 0 || k.p === 0 ? 0 : load / k.p;
  const move = (v: number) => setGoal(Math.round(clamp(v, 0.5, TOP - 0.3) * 20) / 20);
  const set = (d: Partial<Gains>) => {
    setK({ ...k, ...d });
    if (d.i === 0) f.s = { ...f.s, sum: 0 };
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title="The drone. Drag the amber mark to a new height">
            <Stage
              label={`A drone at ${fmt(f.s.y, 2)} metres, asked to hold ${fmt(goal, 2)}`}
              height={(w) => clamp(w * 0.75, 260, 340)}
              draw={(ctx, w, h) => {
                const Y = (m: number) => h - 26 - (m / TOP) * (h - 50);
                ground(ctx, 10, w - 10, h - 26);
                line(ctx, 20, Y(goal), w - 20, Y(goal), INK.start, 1.4, [6, 5]);
                const [x, y] = [w * 0.42, Y(f.s.y)];
                line(ctx, x - 34, y, x + 34, y, INK.path, 5);
                for (const s of [-34, 34]) {
                  line(ctx, x + s, y, x + s, y - 9, INK.wall, 2.5);
                  const r = running ? 17 * Math.abs(Math.cos(f.t * 47 + s)) + 3 : 17;
                  line(ctx, x + s - r, y - 9, x + s + r, y - 9, INK.exact, 2);
                }
                disc(ctx, x, y, 8, INK.path);
                if (parcel) {
                  ctx.fillStyle = '#a16207';
                  ctx.fillRect(x - 10, y + 9, 20, 16);
                }
                arrow(ctx, x, y - 14, x, y - 14 - f.s.lift * 2.4, INK.other, 2.4);
                if (Math.abs(f.gust) > 0.4) for (const q of [-60, 60]) arrow(ctx, x + q, y - Math.sign(f.gust) * 24, x + q, y - Math.sign(f.gust) * 24 + f.gust * 3.4, INK.warn, 2);
              }}
              overlay={(w, h) => {
                const Y = (m: number) => h - 26 - (m / TOP) * (h - 50);
                return <Grip x={w - 34} y={Y(goal)} colour={INK.start} name="Height to hold" value={`${fmt(goal, 2)} metres`} onMove={(_x, y) => move(((h - 26 - y) / (h - 50)) * TOP)} onNudge={(_x, y) => move(goal + 0.1 * y)} />;
              }}
            />
          </Panel>
          <Panel title={`Height over the last ${SPAN} seconds`}>
            <Stage
              label="Height through time, with the height asked for"
              height={(w) => clamp(w * 0.75, 260, 340)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [-SPAN, 0], y: [0, TOP], xTicks: [-12, -8, -4, 0], yTicks: [0, 1, 2, 3, 4, 5], xText: (v) => (v ? `${-v} s ago` : 'now'), yName: 'metres', bottom: 28 });
                c.curve(f.log.map(([t, , g]) => [t - f.t, g]) as Points, INK.start, 1.6, [6, 5]);
                c.curve(f.log.map(([t, y]) => [t - f.t, y]) as Points, INK.path, 2.6);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dashed>height asked for</Key>
          <Key colour={INK.path}>the drone</Key>
          <Key colour={INK.other}>lift</Key>
        </Legend>
        <Row>
          {PRESETS.map((p) => <ActionButton key={p.name} onClick={() => { setK(p.k); f.s = { ...f.s, sum: 0 }; }}>{p.name}</ActionButton>)}
        </Row>
        <LabeledSlider label="P: how far off am I?" value={k.p} min={0} max={40} step={0.5} displayValue={fmt(k.p, 1)} onValueChange={(p) => set({ p })} />
        <LabeledSlider label="D: how fast am I moving?" value={k.d} min={0} max={12} step={0.2} displayValue={fmt(k.d, 1)} onValueChange={(d) => set({ d })} />
        <LabeledSlider label="I: how long have I been off?" value={k.i} min={0} max={12} step={0.5} displayValue={fmt(k.i, 1)} onValueChange={(i) => set({ i })} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => (f.gust = 14)}>Gust from above</ActionButton>
          <ToggleButton pressed={parcel} onPressedChange={setParcel} aria-label="Carry a parcel">Carry a parcel</ToggleButton>
        </PlayButtons>
        <Stats>
          <DemoStat value={`${fmt(100 * (goal - f.s.y), 0)} cm`} label="below the mark now" />
          <DemoStat value={worst < -1e-6 ? `${fmt(-1 / worst, 1)} s` : 'does not fade'} label="slowest error shrinks e-fold in" />
        </Stats>
        <Callout>
          {worst > 1e-6
            ? 'One of the roots has a positive real part: small errors grow. The rotors answer a little late, and the correction arrives when it no longer fits. Lower P or I, or raise D.'
            : worst > -1e-6
              ? 'Without P nothing calls the drone back to the mark. It only follows its own weight and the wind.'
              : k.d < 1
                ? 'P alone pulls the drone back like a spring, so it swings past the mark again and again. D is the damper.'
                : sag > 0.02
                  ? `It settles, but ${fmt(100 * sag, 0)} centimetres too low. To carry the parcel it needs extra lift, and P gives extra lift only while there is an error. Add some I: it adds the error up over time until none is left.`
                  : k.i > 0
                    ? 'With all three terms the drone ends up on the mark, whatever constant load it carries. It pays with a little overshoot.'
                    : 'Without a load, P and D together bring it to the mark. Now give it a parcel to carry.'}
        </Callout>
        <DemoNote>Extra lift per kilogram = P·error + I·(error added up) − D·speed. The rotors follow orders with a lag of 0.15 s and give at most 2.5 times the lift needed to hover. The parcel adds a quarter to the weight, and the drone is not told.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
