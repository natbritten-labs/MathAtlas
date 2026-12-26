'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { pour, ROD_AT, stir, STIR, unmixed, type Dye, type Schedule } from '@/lib/chaos/mixing';
import { makeRng } from '@/lib/mechanics/numerics';
import { Callout, chart, clamp, disc, fmt, INK, Key, LabeledSlider, type Layer, Legend, Pair, Panel, pasteSpecks, PlayButtons, Stage, useRunning, useSimLoop } from '../shared/kit';

const SPECKS = 12000;
const END = 24;
/** Steps already done when a dish is first seen, and how many a frame may do when hurrying. */
const AHEAD = 200;
const HURRY = 24;
const YELLOW = [253, 224, 71] as const;
const BLUE = [56, 189, 248] as const;
interface Dish { dye: Dye; t: number; k: number; curve: [number, number][] }
interface Old { curve: [number, number][]; name: string }
const advance = (d: Dish, schedule: Schedule, period: number, n: number) => {
  for (let i = 0; i < n && d.t < END; i++) {
    stir(d.dye, d.t, schedule, period);
    d.t = ++d.k * STIR;
    if (d.k % 20 === 0) d.curve.push([d.t, unmixed(d.dye)]);
  }
};
const begin = (): Dish => ({ dye: pour(SPECKS, makeRng(6), (x) => x < 0), t: 0, k: 0, curve: [[0, 1]] });
const still = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** The same work done by the same two rods, together or by turns. */
export function TwoRodsDemo() {
  const [schedule, setSchedule] = useState<Schedule>('turns');
  const [period, setPeriod] = useState(2.4);
  const [running, setRunning] = useRunning();
  const [old, setOld] = useState<Old | null>(null);
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const dish = useRef<Dish | null>(null);
  const layer = useRef<Layer>(null);
  if (!dish.current) {
    dish.current = begin();
    advance(dish.current, schedule, period, AHEAD);
  }
  // Steps still to be hurried through: after “Skip ahead”, and at the start of a new dish.
  const [rush, setRush] = useState(0);
  useSimLoop(() => {
    advance(dish.current!, schedule, period, rush ? Math.min(rush, HURRY) : 3);
    if (rush) setRush((r) => Math.max(0, r - HURRY));
    else tick((v) => v + 1);
  }, (running || rush > 0) && dish.current.t < END, box);
  const d = dish.current;
  const name = (s: Schedule, p: number) => (s === 'both' ? 'both at once' : `by turns, round of ${fmt(p, 1)}`);
  const change = (s: Schedule, p: number) => {
    if (d.t > 6) setOld({ curve: d.curve, name: name(schedule, period) });
    setSchedule(s);
    setPeriod(p);
    dish.current = begin();
    setRush(AHEAD);
    setRunning(!still());
  };
  const now = d.curve[d.curve.length - 1][1];
  const first = schedule === 'both' || (d.t / period) % 1 < 0.5 - 1e-9;
  const second = schedule === 'both' || !first;
  return (
    <DemoFrame>
      <div ref={box}>
        <Pair>
          <Panel title={`Dish from above, ${fmt(d.t, 1)} units of stirring`}>
            <Stage
              label="Specks of dye in a round dish with two spinning rods"
              height={(w) => Math.min(w, 420)}
              draw={(ctx, w, h) => {
                const r = Math.min(w, h) / 2 - 8;
                const { x, y, tint } = d.dye;
                pasteSpecks(ctx, layer, w, h, (put) => {
                  for (let i = 0; i < x.length; i++) put(w / 2 + r * x[i], h / 2 - r * y[i], tint[i] ? YELLOW : BLUE, 255, 1.7);
                });
                ctx.strokeStyle = INK.axis;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(w / 2, h / 2, r, 0, 2 * Math.PI);
                ctx.stroke();
                ([[-ROD_AT, first], [ROD_AT, second]] as const).forEach(([at, on]) => {
                  const cx = w / 2 + r * at;
                  disc(ctx, cx, h / 2, 9, INK.background);
                  disc(ctx, cx, h / 2, 7, on ? INK.one : INK.old);
                  if (!on) return;
                  ctx.strokeStyle = INK.one;
                  ctx.beginPath();
                  ctx.arc(cx, h / 2, 13, -4 * d.t, 4.4 - 4 * d.t);
                  ctx.stroke();
                });
              }}
            />
          </Panel>
          <Panel title="How unmixed it is">
            <Stage
              label="Unmixedness over the time of stirring"
              height={(w) => clamp(w * 0.86, 240, 420)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, END], y: [0.003, 1.2], logY: true, xTicks: [0, 6, 12, 18, 24], yTicks: [0.01, 0.1, 1], yText: (v) => String(v), xName: 'work done', yName: '1 = apart, 0 = mixed', left: 36 });
                const floor = (p: [number, number][]): [number, number][] => p.map(([t, v]) => [t, Math.max(0.003, v)]);
                if (old) c.curve(floor(old.curve), INK.old, 2, [6, 4]);
                c.curve(floor(d.curve), INK.one, 2.6);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>this run: {name(schedule, period)}</Key>
          {old ? <Key colour={INK.old} dashed>before: {old.name}</Key> : null}
          <Key colour={INK.old} dot>rod at rest</Key>
        </Legend>
        <OptionGroup aria-label="How the rods work" value={schedule} onValueChange={(v) => change(v, period)} options={[{ value: 'turns', label: 'By turns' }, { value: 'both', label: 'Both at once' }]} />
        <LabeledSlider label="Length of one round" value={period} min={0.4} max={4} step={0.2} displayValue={fmt(period, 1)} onValueChange={(v) => change(schedule, v)} disabled={schedule === 'both'} />
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => setRush((r) => r + 600)} disabled={d.t >= END || rush > 0}>Skip ahead</ActionButton>
          <ActionButton onClick={() => change(schedule, period)}>Start again</ActionButton>
        </PlayButtons>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(now, now < 0.1 ? 3 : 2)} label="unmixed (starts at 1)" />
          <DemoStat value={fmt(d.t, 1)} label={`work done, up to ${END}`} />
        </div>
        <Callout>
          {schedule === 'both'
            ? 'Both rods turn all the time, and the flow never changes. Every speck goes round its own closed track and can never leave it. Those close to a rod stay with it for good, so the colours there never meet.'
            : period < 1.5
              ? 'The rods change over so quickly that the fluid hardly notices. Mixing is slower, and islands are left in which specks go round and round and hardly meet the rest.'
              : 'One rod works while the other rests. Now a speck can be handed from one to the other, the fluid is stretched and folded, and the two colours soon can no longer be told apart. The work is the same as with both at once.'}
        </Callout>
        <DemoNote>After Hassan Aref (1984). The fluid has no thickness of its own here and each rod spins the fluid around it. Unmixedness is judged in cells 1/16 of the dish across, with {SPECKS.toLocaleString('en-US')} specks. Small values below 0.01 are mostly chance.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
