'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { betterSpread, blindSpread, kickCloud, newCloud, type Cloud } from '@/lib/chaos/islands';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const COUNT = 4000;
const LAST = 2000;
const WARM = 300;
const start = (K: number): Cloud => {
  const c = newCloud(COUNT, 0, makeRng(4).uniform, 0.02);
  for (let i = 0; i < WARM; i++) kickCloud(c, K);
  return c;
};
const round = (v: number) => {
  const p = 10 ** Math.floor(Math.log10(v));
  return p * [1, 2, 5, 10].find((m) => m * p >= v)!;
};
/** A cloud of rotors, all started slow. Do the kicks make them faster and faster? */
export function DiffusingCloudDemo() {
  const [K, setK] = useState(5);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const cloud = useRef<Cloud | null>(null);
  cloud.current ??= start(K);
  const box = useRef<HTMLDivElement>(null);
  const reset = (k: number) => {
    setK(k);
    cloud.current = start(k);
    tick((v) => v + 1);
  };
  const owed = useRef(0);
  useSimLoop((dt) => {
    const c = cloud.current!;
    if (c.kicks >= LAST) return;
    owed.current += dt * 60;
    const n = Math.min(6, Math.floor(owed.current), LAST - c.kicks);
    if (n < 1) return;
    owed.current -= n;
    for (let i = 0; i < n; i++) kickCloud(c, K);
    tick((v) => v + 1);
  }, running, box);
  const c = cloud.current;
  let far = 0;
  for (const y of c.y) far = Math.max(far, Math.abs(y));
  const top = round(Math.max(1, far * 1.05));
  const now = c.spread[c.spread.length - 1];
  const pace = now / c.kicks;
  const locked = K < 0.971635;
  const flying = far > 0.35 * c.kicks;
  const maxS = round(Math.max(...c.spread, locked ? 0.02 : blindSpread(K) * c.kicks * 0.2) * 1.05);
  const names = (v: number) => (v === 0 ? '0' : v >= 1000 ? `${fmt(v / 1000, v % 1000 ? 1 : 0)}k` : String(Number(v.toPrecision(3))));
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={`${COUNT.toLocaleString('en-US')} rotors after ${c.kicks.toLocaleString('en-US')} kicks`}>
            <Stage
              label="Angle and speed of the rotors"
              height={(w) => clamp(w * 0.85, 270, 380)}
              draw={(ctx, w, h) => {
                const a = chart(ctx, w, h, { x: [0, 1], y: [-top, top], xTicks: [0, 0.5, 1], yTicks: [-top, 0, top], yText: (v) => (v < 0 ? `−${names(-v)}` : names(v)), xName: 'angle, in turns', yName: 'speed, in turns per kick' });
                if (locked) for (const y of [0.618, 1 - 0.618, -0.618, 0.618 - 1]) a.level(y, INK.calm, [6, 4], 1.4);
                const pts = new Float32Array(2 * COUNT);
                for (let i = 0; i < COUNT; i++) pts.set([c.x[i], c.y[i]], 2 * i);
                a.dust(pts, INK.crowd, 1.5);
              }}
            />
          </Panel>
          <Panel title="How far they have spread">
            <Stage
              label="Mean square change of speed against the number of kicks"
              height={(w) => clamp(w * 0.85, 270, 380)}
              draw={(ctx, w, h) => {
                const end = round(c.kicks);
                const a = chart(ctx, w, h, { x: [0, end], y: [0, maxS], xTicks: [0, end / 2, end], xText: names, yTicks: [0, maxS / 2, maxS], yText: names, xName: 'kicks', yName: 'average (change of speed)²' });
                if (K > 0) {
                  a.curve([[0, 0], [end, blindSpread(K) * end]], INK.theory, 1.5, [5, 4]);
                  if (!locked && K >= 3) a.curve([[0, 0], [end, betterSpread(K) * end]], INK.limit, 1.6, [2, 4]);
                }
                const skip = Math.max(1, Math.floor(c.spread.length / 400));
                a.curve(c.spread.map((v, i): [number, number] => [i, v]).filter((_, i) => i % skip === 0), INK.one, 2.4);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>measured</Key>
          <Key colour={INK.theory} dashed>if every kick were pure chance</Key>
          {K >= 3 ? <Key colour={INK.limit} dashed>with the memory between kicks</Key> : null}
          {locked ? <Key colour={INK.calm} dashed>where whole curves run, about</Key> : null}
        </Legend>
        <LabeledSlider label="Strength of the kicks" value={K} min={0.3} max={9} step={0.05} displayValue={fmt(K)} onValueChange={reset} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => reset(K)} resetLabel="Start again">
          <ActionButton onClick={() => reset(0.9)}>Fenced in, 0.9</ActionButton>
          <ActionButton onClick={() => reset(5)}>Free, 5</ActionButton>
          <ActionButton onClick={() => reset(6.6)}>Flying, 6.6</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(far, far < 10 ? 2 : 0)}`} label="turns per kick, the fastest rotor" />
          <DemoStat value={`${fmt(pace / blindSpread(K), 2)} ×`} label="the pace of pure chance" />
        </div>
        <Callout>
          {locked
            ? 'The kicks go on for ever, but no rotor gets past a certain speed. Whole curves run round the picture above and below the cloud, and a start on one side can never reach the other.'
            : flying
              ? 'Some rotors turn exactly one more turn with each kick, so every kick hits them at the same angle and speeds them up again. A few of these flyers are enough to outrun every law of averages.'
              : K < 1.6
                ? 'The last whole curve is broken, and the cloud leaks out, very slowly at first: it has to find the holes.'
                : 'The cloud spreads like a drop of ink. Its average square grows in step with the number of kicks, as in a walk by tosses of a coin, although no coin is tossed here. The pace differs from pure chance, because each kick remembers a little of the last.'}
          {c.kicks >= LAST ? ` Stopped at ${LAST.toLocaleString('en-US')} kicks.` : ''}
        </Callout>
        <DemoNote>All start with almost no speed, at random angles. The dotted curve, shown from 3 up, uses the leading terms of a formula by Rechester and White (1980).</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
