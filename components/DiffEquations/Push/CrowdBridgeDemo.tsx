'use client';

import { useRef, useState } from 'react';
import { criticalCrowd, FOOTBRIDGE, swayGrowth } from '@/lib/diff-equations/shake';
import { lottery } from '@/lib/diff-equations/solve';
import { ActionButton, BOLD, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, disc, fmt, INK, Key, label, LabeledSlider, Legend, line, PlayButtons, polyline, Stage, Stats, useRunning, useSimLoop, type Points } from '../shared/kit';

/** People hold on to the rail, or stand still, when the bridge sways by about this much. */
const HOLD = 70;
const SPEED = 12;
const MOST = 400;
interface Bridge {
  a: number;
  t: number;
  phase: number;
  log: [number, number, number][];
}
const random = lottery(5);
const PEOPLE = Array.from({ length: MOST }, () => ({ x: random(), lane: 0.12 + 0.76 * random(), pace: 0.8 + 0.4 * random(), step: random() }));
const start = (): Bridge => {
  const b: Bridge = { a: 1, t: 0, phase: 0, log: [] };
  for (let i = 0; i < 720; i++) grow(b, i < 180 ? 120 : i < 330 ? 170 : 215, 0, 0.5);
  return b;
};
function grow(b: Bridge, n: number, extra: number, dt: number) {
  // Growth of the sway by the walkers' push, less the more people stop walking, and a little unrest that is always there.
  const damping = -swayGrowth(0, extra);
  const push = swayGrowth(n, extra) + damping;
  b.a = Math.max(0.05, b.a + dt * (b.a * (push * Math.max(0, 1 - (b.a / HOLD) ** 2 * 0.5) - damping) + 0.02));
  b.a = Math.min(b.a, 120);
  b.t += dt;
  b.log.push([b.t, b.a, n]);
  while (b.log.length > 900) b.log.shift();
}
/** The Millennium Bridge: nothing happens as people arrive, until one person too many. */
export function CrowdBridgeDemo() {
  const box = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(215);
  const [dampers, setDampers] = useState(0);
  const [filling, setFilling] = useState(false);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const bridge = useRef<Bridge | null>(null);
  bridge.current ??= start();
  const b = bridge.current;
  // In units of the bridge's own damping.
  const extra = dampers * FOOTBRIDGE.damping;
  const rate = swayGrowth(n, extra);
  const limit = criticalCrowd() * (1 + dampers);
  useSimLoop((dt) => {
    const time = Math.min(dt, 0.1) * SPEED;
    grow(b, n, extra, time);
    b.phase = (b.phase + dt * 2 * Math.PI * 0.9) % (2 * Math.PI);
    if (filling && n >= MOST) setFilling(false);
    else if (filling) setN((v) => Math.min(MOST, v + dt * 5));
    tick((v) => (v + 1) % 1e6);
  }, running, box);
  const people = Math.round(n);
  const sway = b.a * Math.sin(b.phase);
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label={`A footbridge seen from above with ${people} people on it, swaying ${fmt(b.a, 0)} millimetres to each side`}
          height={(w) => clamp(w * 0.3, 170, 240)}
          draw={(ctx, w, h) => {
            const mid = h / 2;
            const half = Math.min(38, h * 0.19);
            const Y = (x: number) => sway * 0.55 * Math.sin(Math.PI * x);
            ctx.fillStyle = 'rgba(34, 80, 130, 0.35)';
            ctx.fillRect(0, 0, w, h);
            const edge = (s: number) => Array.from({ length: 41 }, (_, i) => [(i / 40) * w, mid + s * half + Y(i / 40)] as [number, number]);
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            [...edge(-1), ...edge(1).reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
            ctx.fill();
            for (const s of [-1, 1]) polyline(ctx, edge(s), INK.wall, 2.5);
            line(ctx, 0, mid, w, mid, INK.grid, 1, [5, 6]);
            for (let i = 0; i < people; i++) {
              const p = PEOPLE[i];
              const x = (p.x + (b.t / SPEED) * 0.02 * p.pace) % 1;
              const step = Math.sin(2 * Math.PI * (p.step + (b.t / SPEED) * 0.9)) * (1 + Math.min(3, b.a / 18));
              disc(ctx, x * w, mid + (2 * p.lane - 1) * half * 0.9 + Y(x) + step, 2.6, b.a > 35 ? INK.warn : INK.start);
            }
            label(ctx, `${people} people`, 12, 16, INK.exact, 'left', BOLD);
            label(ctx, `± ${fmt(b.a, b.a < 10 ? 1 : 0)} mm`, w - 12, 16, b.a > 25 ? INK.warn : INK.exact, 'right', BOLD);
          }}
        />
      </div>
      <Stage
        label="People on the bridge and the size of the sway through time"
        height={() => 230}
        draw={(ctx, w, h) => {
          const [t1, t0] = [b.t, Math.max(0, b.t - 360)];
          const c = chart(ctx, w, h, { x: [t0, t0 + 360], y: [0, 100], xTicks: [], yTicks: [0, 25, 50, 75, 100], xName: 'the last six minutes', yName: 'sway in mm, and a quarter of the number of people' });
          c.level(limit / 4, INK.other, [6, 5], 1.4);
          c.curve(b.log.filter((l) => l[0] >= t0).map(([t, , p]) => [t, p / 4]) as Points, INK.start, 1.8);
          c.curve(b.log.filter((l) => l[0] >= t0).map(([t, a]) => [t, a]) as Points, INK.path, 2.6);
          c.dot(t1, b.a, INK.path, 5);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>people, divided by four</Key>
          <Key colour={INK.path}>sway</Key>
          <Key colour={INK.other} dashed>as many as the damping can bear</Key>
        </Legend>
        <LabeledSlider label="People walking on this span" value={people} min={0} max={MOST} step={1} onValueChange={(v) => { setFilling(false); setN(v); }} />
        <LabeledSlider label="Extra dampers, × the bridge’s own" value={dampers} min={0} max={10} step={0.5} displayValue={`+${fmt(dampers, 1)}×`} onValueChange={setDampers} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton primary onClick={() => { setN(150); b.a = 1; setFilling(true); setRunning(true); }}>Let people arrive one by one</ActionButton>
          <ActionButton onClick={() => { setFilling(false); setN(100); b.a = 1; }}>Clear the bridge to 100</ActionButton>
        </PlayButtons>
        <Stats>
          <DemoStat value={fmt(Math.ceil(limit), 0)} label="people at which the sway starts to grow" />
          <DemoStat value={rate > 1e-4 ? `${fmt(Math.LN2 / rate, 0)} s` : 'never'} label="sway doubles, while it is small, in" />
        </Stats>
        <Callout>
          {rate > 0
            ? `${people} people are more than the damping can take. Each walker, trying not to fall over, pushes a little in the direction in which the bridge is moving anyway. The sway ${b.a > 45 ? 'has grown until people stop to hold on, and that is all that limits it here' : 'grows out of the smallest unrest, slowly at first and then fast'}.`
            : b.a > 10
              ? `Now the damping wins: ${people} people push less than it takes away, and the sway is dying out.${limit - people < 25 ? ' But so near the limit that takes long.' : ''}`
            : limit - people < 25
              ? `Quiet, but only just. With ${Math.ceil(limit) - people} more ${Math.ceil(limit) - people === 1 ? 'person' : 'people'} the total damping would fall below zero. Nothing you can see gives a warning.`
              : `Below ${Math.ceil(limit)} people the bridge’s own damping wins, and every sway dies away. ${dampers > 0 ? 'The extra dampers have moved the limit far up. That is how the real bridge was repaired.' : 'Twice as many people do not make twice the sway: they make hardly any, until there are too many.'}`}
        </Callout>
        <DemoNote>North span: moving mass {fmt(FOOTBRIDGE.mass / 1000, 0)} tonnes, damping {fmt(FOOTBRIDGE.damping / 1000, 0)} kN·s/m, {fmt(FOOTBRIDGE.hertz, 2)} swings a second. Arup’s tests gave about 300 N·s/m of negative damping for each walker in the middle of a span; for walkers spread evenly half of that counts. Time runs {SPEED} times as fast, the sway is enlarged, and the way in which it levels off is only sketched.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
