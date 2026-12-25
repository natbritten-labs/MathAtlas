'use client';

import { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { add, circleSteer, cross, dot, drive, normal, ROUND, startCar, unit, wheels, type Car, type Round, type V3 } from '@/lib/relativity/drive';
import { arrow, Callout, clamp, fmt, INK, Keep, Key, LabeledSlider, Legend, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const HALF = 0.05;
const DS = 0.02;
const LONG = 12;
const NAMES = { ball: 'Ball', ring: 'Ring', throat: 'Two funnels' } as const;
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

interface Trip {
  cars: Car[];
  left: V3[];
  right: V3[];
  /** Distance rolled by each wheel. */
  l: number;
  r: number;
  end: boolean;
}
const begin = (s: Round, aim: number): Trip => {
  const c = startCar(s, aim);
  const [a, b] = wheels(s, c, HALF);
  return { cars: [c], left: [a], right: [b], l: 0, r: 0, end: false };
};
function go(s: Round, t: Trip, steer: number, n: number): Trip {
  const next = { ...t, cars: [...t.cars], left: [...t.left], right: [...t.right] };
  for (let i = 0; i < n && !next.end; i++) {
    const c = drive(s, next.cars[next.cars.length - 1], DS, steer);
    const [a, b] = wheels(s, c, HALF);
    next.l += dist(a, next.left[next.left.length - 1]);
    next.r += dist(b, next.right[next.right.length - 1]);
    next.cars.push(c);
    next.left.push(a);
    next.right.push(b);
    next.end = next.cars.length * DS > LONG || (s.id === 'throat' && Math.abs(c.p[2]) > 1.22);
  }
  return next;
}
const mesh = (s: Round) => {
  const [rows, cols] = [s.id === 'ball' ? 18 : 22, 40];
  const at = (i: number, j: number): V3 => {
    const [r, z] = s.profile(s.range[0] + ((s.range[1] - s.range[0]) * i) / rows);
    const a = (2 * Math.PI * j) / cols;
    return [r * Math.cos(a), r * Math.sin(a), z];
  };
  const quads: { p: V3[]; mid: V3; n: V3 }[] = [];
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const p = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
      const mid = p.reduce<V3>((a, b) => add(a, b, 0.25), [0, 0, 0]);
      quads.push({ p, mid, n: normal(s, mid) });
    }
  return quads;
};

/** Drive a car over a curved surface. With the wheel straight, both rear wheels roll equally far. */
export function GeodesicEquationStepper() {
  const box = useRef<HTMLDivElement>(null);
  const [id, setId] = useState<Round['id']>('ball');
  const s = ROUND.find((q) => q.id === id)!;
  const [steer, setSteer] = useState(0);
  const [aim, setAim] = useState(0);
  const [trip, setTrip] = useState(() => go(ROUND[0], begin(ROUND[0], 0), 0, 105));
  const [yaw, setYaw] = useState(1.7);
  const [running, setRunning] = useRunning();
  const quads = useMemo(() => mesh(s), [s]);
  const owed = useRef(0);
  useSimLoop((dt) => {
    owed.current += (0.75 * Math.min(dt, 0.1)) / DS;
    const n = Math.floor(owed.current);
    owed.current -= n;
    if (n && !trip.end) setTrip((t) => go(s, t, steer, n));
    const c = trip.cars[trip.cars.length - 1].p;
    const want = Math.atan2(c[1], c[0]) - 0.5;
    setYaw((y) => y + Math.atan2(Math.sin(want - y), Math.cos(want - y)) * Math.min(1, 1.6 * dt));
  }, running, box);
  const restart = (sid = id, a = aim) => {
    const q = ROUND.find((x) => x.id === sid)!;
    owed.current = 0;
    setTrip(begin(q, a));
    setYaw(-0.5);
    if (!running) setTrip(go(q, begin(q, a), steer, 150));
  };
  const car = trip.cars[trip.cars.length - 1];
  const height0 = s.profile(s.circle)[1];
  const stray = Math.max(...trip.cars.map((c) => Math.abs(c.p[2] - height0)));
  const length = (trip.cars.length - 1) * DS;
  const lead = trip.r - trip.l;
  const straight = Math.abs(steer) < 0.005;
  const need = circleSteer(s);
  const onCircle = Math.abs(steer - need) < 0.012 && Math.abs(aim) < 0.01;

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`A car driving over a ${NAMES[id].toLowerCase()}, leaving two wheel tracks`}
          height={(w) => clamp(w * 0.62, 310, 480)}
          draw={(ctx, w, h) => {
            const u = Math.min(w, h * 1.15) / (id === 'ball' ? 2.55 : id === 'ring' ? 3.5 : 3.3);
            const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
            const [ct, st] = [Math.cos(0.5), Math.sin(0.5)];
            // The eye looks along −eye; X to the reader's right, Y up the page.
            const eye: V3 = [cy * ct, sy * ct, st];
            const P = (p: V3): [number, number] => [w / 2 + u * (-sy * p[0] + cy * p[1]), h / 2 - u * (ct * p[2] - st * (cy * p[0] + sy * p[1]))];
            const sun = unit([cy * 0.7 - sy * 0.5, sy * 0.7 + cy * 0.5, 0.8]);
            type Item = { depth: number; paint: () => void };
            const items: Item[] = quads.map(({ p, mid, n }) => ({
              depth: dot(mid, eye),
              paint: () => {
                const light = Math.abs(dot(n, sun));
                const facing = dot(n, eye) > 0 || id === 'throat';
                ctx.fillStyle = facing ? `rgb(${26 + 34 * light}, ${40 + 62 * light}, ${72 + 92 * light})` : '#141c33';
                ctx.strokeStyle = 'rgba(148,163,184,0.22)';
                ctx.lineWidth = 0.7;
                ctx.beginPath();
                for (const q of p) ctx.lineTo(...P(q));
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              },
            }));
            const thread = (pts: readonly V3[], colour: string, width: number, skip = false) => {
              for (let i = 1; i < pts.length; i++) {
                if (skip && i % 4 > 1) continue;
                const [a, b] = [pts[i - 1], pts[i]];
                items.push({ depth: dot(b, eye) + 0.09, paint: () => {
                  ctx.strokeStyle = colour;
                  ctx.lineWidth = width;
                  ctx.lineCap = 'round';
                  ctx.beginPath();
                  ctx.moveTo(...P(a));
                  ctx.lineTo(...P(b));
                  ctx.stroke();
                } });
              }
            };
            const [r0, z0] = s.profile(s.circle);
            thread(Array.from({ length: 161 }, (_, k) => [r0 * Math.cos((k * Math.PI) / 80), r0 * Math.sin((k * Math.PI) / 80), z0] as V3), INK.old, 1.8, true);
            thread(trip.left, INK.exact, 2);
            thread(trip.right, INK.mover, 2);
            items.push({ depth: dot(car.p, eye) + 0.12, paint: () => {
              const n = normal(s, car.p);
              const side = cross(n, car.v);
              ctx.fillStyle = INK.event;
              ctx.beginPath();
              for (const [a, b] of [[0.1, 0.045], [0.1, -0.045], [-0.03, -0.045], [-0.03, 0.045]]) ctx.lineTo(...P(add(add(add(car.p, car.v, a), side, b), n, 0.02)));
              ctx.fill();
              arrow(ctx, ...P(add(car.p, car.v, 0.1)), ...P(add(car.p, car.v, 0.32)), INK.event, 2, 7);
            } });
            items.sort((a, b) => a.depth - b.depth).forEach((q) => q.paint());
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.exact}>track of the wheel on the car’s left</Key>
          <Key colour={INK.mover}>track of the wheel on its right</Key>
          <Key colour={INK.old} dashed>a circle at constant height</Key>
        </Legend>
        <OptionGroup aria-label="Surface" value={id} onValueChange={(v) => { setId(v); setSteer(0); restart(v); }} options={ROUND.map((q) => ({ value: q.id, label: NAMES[q.id] }))} />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Steering wheel, left or right" value={-steer} min={-1.5} max={1.5} step={0.01} displayValue={straight ? 'straight' : `${fmt(Math.abs(steer), 2)} ${steer > 0 ? 'left' : 'right'}`} onValueChange={(v) => setSteer(-v)} />
          <LabeledSlider label="Starting direction, from along the circle" value={aim} min={-1.5} max={1.5} step={0.01} displayValue={`${fmt((aim * 180) / Math.PI, 0)}°`} onValueChange={(v) => { setAim(v); restart(id, v); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
          <ActionButton onClick={() => restart()}>Drive from the start</ActionButton>
          <ActionButton onClick={() => { setSteer(0); setAim(0); restart(id, 0); }}>Straighten the wheel</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(trip.l, 3)} label="rolled by the wheel on the left" />
          <DemoStat value={fmt(trip.r, 3)} label="rolled by the wheel on the right" />
        </div>
        <Callout>
          {length < 0.3 ? (
            <>Off it goes. Watch the two distances.</>
          ) : straight && Math.abs(lead) / length < 0.004 ? (
            <>
              The wheel is straight, and both wheels have rolled equally far. This is a <strong>geodesic</strong>, the straightest path this surface allows.
              {Math.abs(aim) < 0.01 && stray > 0.1 ? ' It left the dashed circle at once, though it started along it: that circle was never straight. Steer so as to stay on it.' : ''}
            </>
          ) : straight ? (
            <>The wheel is straight now, but you turned it on the way, and the difference of {fmt(Math.abs(lead), 3)} between the wheels is the record of that.</>
          ) : onCircle ? (
            <>You are holding the circle, and it takes constant steering to the {steer > 0 ? 'left' : 'right'}. {id === 'ball' ? 'A plane that keeps due east is turning all the time, which is why airlines do not follow parallels.' : 'Round is not the same as straight.'}</>
          ) : (
            <>Steering {steer > 0 ? 'left' : 'right'}, so the wheel on the {steer > 0 ? 'right' : 'left'} rolls farther, by {fmt(Math.abs(lead), 3)} so far. Can you hold the car on the dashed circle?</>
          )}
        </Callout>
      </DemoControls>
      <Keep name="turned" value={yaw} min={-100} max={100} onRestore={setYaw} />
    </DemoFrame>
  );
}
