'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { properTime, relaxWorldline, ticksAlong, type Event2 } from '@/lib/relativity/minkowski';
import { BOLD, Callout, clamp, disc, drawPlane, drawWorldline, fmt, Grip, INK, Key, label, Legend, line, makePlane, Stage, useSimLoop } from '../shared/kit';

const N = 8;
const T = 8;
const MAX = 0.99;
const make = (f: (k: number) => number): Event2[] => {
  const out: Event2[] = [];
  for (let k = 0; k <= N; k++) {
    const t = (T * k) / N;
    const last = out[k - 1]?.x ?? 0;
    const step = (MAX * T) / N;
    const room = MAX * (T - t);
    out.push({ t, x: k === 0 || k === N ? 0 : clamp(clamp(f(k), last - step, last + step), -room, room) });
  }
  return out;
};
const START = make((k) => [0, 0.8, 0.2, -0.65, -0.1, 0.85, 1.4, 0.6, 0][k]);

/** Between two fixed events, the reader looks for the route that ages most, and the one that ages least. */
export function LongestTimeDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [route, setRoute] = useState(START);
  const [relaxing, setRelaxing] = useState(false);
  const [tries, setTries] = useState(1);
  const age = properTime(route);
  const wander = Math.max(...route.map((e) => Math.abs(e.x)));
  useSimLoop(
    (dt) => {
      if (wander < 0.004) {
        setRelaxing(false);
        setRoute(make(() => 0));
      } else setRoute((r) => relaxWorldline(r, Math.min(0.5, 14 * dt)));
    },
    relaxing,
    box,
  );
  const plane = (w: number, h: number) => makePlane(w, h, Math.min(w / 6.6, (h - 40) / T), w / 2, h - 20);
  const put = (k: number, x: number) => {
    setRelaxing(false);
    setRoute((r) => {
      const step = (MAX * T) / N;
      const lo = Math.max(r[k - 1].x, r[k + 1].x) - step;
      const hi = Math.min(r[k - 1].x, r[k + 1].x) + step;
      return r.map((e, i) => (i === k ? { ...e, x: clamp(Math.round(x * 100) / 100, lo, hi) } : e));
    });
  };
  const piece = route.slice(1).map((e, i) => properTime([route[i], e]));
  const worst = piece.indexOf(Math.min(...piece));

  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="A route through spacetime with movable corners, and the time that passes along it"
          height={(w) => (w < 560 ? 430 : 480)}
          draw={(ctx, w, h) => {
            const p = plane(w, h);
            drawPlane(ctx, p);
            for (const s of [-1, 1]) drawWorldline(ctx, p, [{ x: 0, t: 0 }, { x: (s * T) / 2, t: T / 2 }, { x: 0, t: T }], INK.light, 1.4, [5, 4]);
            drawWorldline(ctx, p, [{ x: 0, t: 0 }, { x: 0, t: T }], 'rgba(56,189,248,0.6)', 2, [6, 5]);
            route.slice(1).forEach((e, i) => drawWorldline(ctx, p, [route[i], e], i === worst && age < T - 0.01 ? INK.data : INK.mover, 3.5));
            ticksAlong(route, 0.5).forEach((e) => disc(ctx, p.px(e.x), p.py(e.t), 3, INK.event));
            // The clock's reading as a bar against the longest possible.
            const y = 10;
            const W = Math.min(150, w * 0.36);
            ctx.fillStyle = 'rgba(148,163,184,0.2)';
            ctx.fillRect(10, y, W, 10);
            ctx.fillStyle = INK.mover;
            ctx.fillRect(10, y, (W * age) / T, 10);
            label(ctx, `${fmt(age, 3)} s`, 10, y + 24, INK.mover, 'left', BOLD);
            line(ctx, 10 + W, y - 3, 10 + W, y + 13, INK.home, 2);
          }}
          overlay={(w, h) => {
            const p = plane(w, h);
            return route.slice(1, -1).map((e, i) => (
              <Grip key={i} x={p.px(e.x)} y={p.py(e.t)} colour={INK.mover} name={`Corner ${i + 1} of the route`} value={`${fmt(e.x, 2)} light-seconds at ${fmt(e.t, 0)} s`} onMove={(x) => put(i + 1, p.at(x, 0).x)} onNudge={(dx) => put(i + 1, e.x + 0.05 * dx)} />
            ));
          }}
        />
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.mover}>your route, white dots every half second of its own clock</Key>
          <Key colour={INK.data}>the leg that ages least</Key>
          <Key colour={INK.home} dashed>straight: 8 s</Key>
          <Key colour={INK.light} dashed>light</Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={relaxing || wander < 0.004} onClick={() => { setRelaxing(true); setTries((n) => n + 1); }}>Let it straighten</ActionButton>
          <ActionButton onClick={() => { setRelaxing(false); setRoute(make((k) => 1.8 * Math.sin(k * (tries % 3 ? 1.9 : 0.8) + tries))); setTries((n) => n + 1); }}>Another tangle</ActionButton>
          <ActionButton onClick={() => { setRelaxing(false); setRoute(make((k) => (k % 2 ? 1 : 0))); }}>Zigzag almost at light speed</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(age, 3)} s`} label="time on this route" />
          <DemoStat value={`${fmt(T - age, 3)} s`} label="less than on the straight one" />
          <DemoStat value={`${fmt(piece[worst], 3)} s`} label="for the leg that ages least, out of 1 s" tone="rose" />
        </div>
        <Callout>
          {relaxing ? (
            <>Every corner is moving towards the middle of its two neighbours, and the clock’s total only ever goes up.</>
          ) : wander < 0.01 ? (
            <>This is the most anyone can age between the two events: 8 s, standing still. Move any corner either way and the total falls. A free body, left alone, takes the route of longest time.</>
          ) : age < 2 ? (
            <>Hardly wandered, and hardly aged: {fmt(age, 2)} s out of 8. Going back and forth at almost the speed of light, the total can be made as close to zero as you like, so there is a longest route but no shortest.</>
          ) : (
            <>This route takes {fmt(age, 2)} s by its own clock, {fmt(T - age, 2)} s less than waiting. Look for a corner you can move to make the total larger. You will always move it towards the straight line between its neighbours.</>
          )}
        </Callout>
      </DemoControls>
    </DemoFrame>
  );
}
