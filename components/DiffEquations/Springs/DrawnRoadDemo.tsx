'use client';

import { useMemo, useRef, useState } from 'react';
import { CurvePad, sample } from '@/components/PartialDifferentialEquations/shared/CurvePad';
import { CAR, drive } from '@/lib/diff-equations/shake';
import { ActionButton, Callout, chart, clamp, dashpot, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, LabeledSlider, Legend, line, PlayButtons, polyline, Row, spring, Stage, Stats, useRunning, useSimLoop, type Points } from '../shared/kit';

const LENGTH = 60;
const N = 301;
const DX = LENGTH / (N - 1);
const smooth = (x: number) => clamp(x, 0, 1) ** 2 * (3 - 2 * clamp(x, 0, 1));
const ROADS = [
  { name: 'Speed bump', f: (x: number) => (x > 12 && x < 14.5 ? 0.08 * Math.sin((Math.PI * (x - 12)) / 2.5) : 0) },
  { name: 'Potholes', f: (x: number) => -[14, 19, 31, 34, 46].reduce((s, c) => s + 0.05 * smooth(1.4 - Math.abs(x - c) / 0.5), 0) },
  { name: 'Washboard', f: (x: number) => (x > 8 ? 0.025 * Math.sin((2 * Math.PI * (x - 8)) / 3) : 0) },
  { name: 'Long waves', f: (x: number) => (x > 5 ? 0.07 * Math.sin((2 * Math.PI * (x - 5)) / 14) : 0) },
];
/** One corner of a car on a road drawn by the reader: spring and damper decide between comfort and grip. */
export function DrawnRoadDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [road, setRoad] = useState(() => sample((x) => ROADS[1].f(x * LENGTH), N));
  const [speed, setSpeed] = useState(40);
  const [stiff, setStiff] = useState(20);
  const [damp, setDamp] = useState(1.5);
  const [at, setAt] = useState(0.325);
  const [running, setRunning] = useRunning();
  const ride = useMemo(() => drive(road, DX, speed / 3.6, stiff * 1000, damp * 1000), [road, speed, stiff, damp]);
  const n = ride.road.length;
  const last = (n - 1) * ride.dt;
  // Slowed down if need be, so that the eye can follow: the whole road takes at least six seconds.
  useSimLoop((dt) => setAt((v) => (v >= 1 ? 0 : Math.min(1, v + dt / Math.max(6, last)))), running, box);
  const i = Math.min(n - 1, Math.floor(at * (n - 1)));
  const x = (i / (n - 1)) * LENGTH;
  const jolt = Math.sqrt(ride.push.reduce((s, v) => s + v * v, 0) / n);
  const worst = Math.max(...ride.push.map(Math.abs));
  const zeta = (damp * 1000) / (2 * Math.sqrt(stiff * 1000 * CAR.body));
  const hertz = Math.sqrt((stiff * 1000) / CAR.body) / (2 * Math.PI);
  const pts = (v: Float64Array): Points => Array.from({ length: 500 }, (_, k) => {
    const j = Math.round((k / 499) * (n - 1));
    return [(j / (n - 1)) * LENGTH, 100 * v[j]] as const;
  });
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="A wheel and a car body, joined by a spring and a damper, on the drawn road"
          height={(w) => clamp(w * 0.4, 210, 270)}
          draw={(ctx, w, h) => {
            // Eight metres of road; heights are drawn at the same scale.
            const u = w / 8;
            const X = (m: number) => w * 0.42 + (m - x) * u;
            const base = h - 34;
            const pt: [number, number][] = [];
            for (let k = 0; k <= 160; k++) {
              const m = x - 3.6 + (k / 160) * 8.6;
              const s = clamp(m / DX, 0, N - 1.001);
              const j = Math.floor(s);
              pt.push([X(m), base - u * (road[j] + (s - j) * (road[j + 1] - road[j]))]);
            }
            ctx.fillStyle = '#273449';
            ctx.beginPath();
            ctx.moveTo(pt[0][0], h);
            pt.forEach((q) => ctx.lineTo(q[0], q[1]));
            ctx.lineTo(pt.at(-1)![0], h);
            ctx.fill();
            polyline(ctx, pt, INK.start, 2.6);
            const r = 0.32 * u;
            const cx = w * 0.42;
            const wheel = base - r - u * ride.wheel[i];
            const body = base - 2.55 * r - u * ride.body[i] - 34;
            const air = ride.wheel[i] - ride.road[i] > ((CAR.body + CAR.wheel) * 9.81) / CAR.tyre;
            ctx.strokeStyle = air ? INK.warn : INK.exact;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(cx, wheel, r - 2, 0, 2 * Math.PI);
            ctx.stroke();
            disc(ctx, cx, wheel, 4, INK.exact);
            spring(ctx, cx - 9, wheel - 2, cx - 9, body, INK.wall, 7, 7);
            dashpot(ctx, cx + 11, wheel - 2, cx + 11, body, INK.wall, 6);
            ctx.fillStyle = INK.path;
            ctx.beginPath();
            ctx.roundRect(cx - 1.15 * u, body - 30, 2.3 * u, 30, 9);
            ctx.fill();
            // Cabin with a window.
            ctx.beginPath();
            ctx.moveTo(cx - 0.75 * u, body - 29);
            ctx.lineTo(cx - 0.45 * u, body - 56);
            ctx.lineTo(cx + 0.45 * u, body - 56);
            ctx.lineTo(cx + 0.85 * u, body - 29);
            ctx.fill();
            ctx.fillStyle = INK.background;
            ctx.beginPath();
            ctx.moveTo(cx - 0.55 * u, body - 31);
            ctx.lineTo(cx - 0.36 * u, body - 50);
            ctx.lineTo(cx + 0.38 * u, body - 50);
            ctx.lineTo(cx + 0.62 * u, body - 31);
            ctx.fill();
            line(ctx, cx + 1.35 * u, body - 17, cx + 1.35 * u, body - 17 - 5 * ride.push[i], Math.abs(ride.push[i]) > 5 ? INK.warn : INK.other, 4);
          }}
        />
        <CurvePad
          label="The road, in centimetres of height. Draw it."
          values={road.map((v) => 100 * v)}
          onChange={(v) => setRoad(v.map((q) => q / 100))}
          axes={{ x: [0, LENGTH], y: [-14, 14], xTicks: [0, 15, 30, 45, 60], yTicks: [-10, 0, 10], xName: 'metres', yName: 'draw the road, height in cm', left: 34, bottom: 36 }}
          height={() => 190}
          extra={(c) => {
            c.level(0, INK.axis, []);
            c.curve(pts(ride.body), INK.path, 2.4);
            c.upright(x, INK.exact, [4, 4]);
          }}
        />
        <Stage
          label="Acceleration felt in the car along the road"
          height={() => 150}
          draw={(ctx, w, h) => {
            const top = Math.max(4, Math.ceil(worst / 4) * 4);
            const c = chart(ctx, w, h, { x: [0, LENGTH], y: [-top, top], xTicks: [0, 15, 30, 45, 60], yTicks: [-top / 2, 0, top / 2], yName: 'what you feel, m/s² up and down', left: 34, bottom: 24 });
            c.level(0, INK.axis, []);
            c.curve(pts(ride.push.map((v) => v / 100)), INK.other, 1.8);
            c.upright(x, INK.exact, [4, 4]);
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>road</Key>
          <Key colour={INK.path}>path of the car body</Key>
          <Key colour={INK.other}>acceleration of the body</Key>
        </Legend>
        <Row>{ROADS.map((r) => <ActionButton key={r.name} onClick={() => setRoad(sample((q) => r.f(q * LENGTH), N))}>{r.name}</ActionButton>)}</Row>
        <LabeledSlider label="Speed" value={speed} min={10} max={120} step={1} displayValue={`${speed} km/h`} onValueChange={setSpeed} />
        <LabeledSlider label="Spring" value={stiff} min={5} max={80} step={1} displayValue={`${stiff} kN/m`} onValueChange={setStiff} />
        <LabeledSlider label="Damper" value={damp} min={0} max={8} step={0.1} displayValue={`${fmt(damp, 1)} kN·s/m`} onValueChange={setDamp} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { setStiff(20); setDamp(1.5); }}>Family car</ActionButton>
          <ActionButton onClick={() => { setStiff(20); setDamp(0.1); }}>Worn-out damper</ActionButton>
        </PlayButtons>
        <Stats>
          <DemoStat value={`${fmt(jolt, 2)} m/s²`} label="average jolt (root mean square)" />
          <DemoStat value={`${fmt(worst, 1)} m/s²`} label="worst moment" alarming={worst > 9.81} />
          <DemoStat value={`${fmt((100 * ride.aloft) / last, 1)}%`} label="of the time with the wheel in the air" alarming={ride.aloft > 0} />
          <DemoStat value={`${fmt(hertz, 1)} Hz, ${fmt(zeta, 2)}`} label="own frequency, damping (1 = critical)" />
        </Stats>
        <Callout>
          {ride.aloft / last > 0.002
            ? `The wheel leaves the road for ${fmt(ride.aloft, 2)} seconds in all. In the air it can neither brake nor steer. That is why grip matters as much as comfort.`
            : zeta < 0.12
              ? 'With hardly any damping the car keeps rocking long after each bump, and bumps that follow at the right distance rock it more and more.'
              : zeta > 0.9
                ? 'The damper is so strong that it passes every small bump on to you. Too much of it is as uncomfortable as too little.'
                : `The car hangs on its spring at ${fmt(hertz, 1)} swings a second. Slow waves of the road lift it with them. Fast ones are swallowed by the wheel. The damper decides how soon a swing is over.`}
        </Callout>
        <DemoNote>One quarter of a car: 300 kg of body, 40 kg of wheel, a tyre of 180 kN/m that can push but not pull. These are common textbook values. The film takes at least six seconds for the road, so a fast drive is slowed down.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
