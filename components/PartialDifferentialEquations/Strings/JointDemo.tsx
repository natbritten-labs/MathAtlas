'use client';

import { useRef, useState } from 'react';
import { layerEcho, newRope, stepRope, type Rope } from '@/lib/pdes/waves';
import { Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, label, LabeledSlider, Legend, Panel, PlayButtons, Sliders, Stage, Stats, ToggleButton, trace, useRunning, useSimLoop } from '../shared/kit';

const N = 1000;
const JOIN = 600;
/** Ripples of the packet in the light string: 50 cells each. */
const RIPPLE = 50;
const K = (2 * Math.PI) / RIPPLE;
const packet = (i: number) => Math.exp(-(((i - 330) / 80) ** 2) / 2) * Math.sin(K * (i - 330));
function make(heavy: number, layer: number, weight: number): Rope {
  const cells = Math.round(layer);
  const w = Float64Array.from({ length: N }, (_, i) => (i < JOIN - cells ? 1 : i < JOIN ? weight : heavy));
  const r = newRope(Float64Array.from({ length: N }, (_, i) => packet(i)), w);
  // One step earlier it stood one cell back, so all of it runs forward.
  r.before = Float64Array.from({ length: N }, (_, i) => packet(i + 1));
  return r;
}
/** Energy in a stretch of the string. */
function energy(r: Rope, a: number, b: number): number {
  let s = 0;
  for (let i = a; i < b; i++) s += r.weight[i] * (r.now[i] - r.before[i]) ** 2 + ((r.now[i + 1] - r.now[i]) ** 2 + (r.before[i + 1] - r.before[i]) ** 2) / 2;
  return s;
}
/** A wave meets a heavier string, with or without a piece between them that hides the joint. */
export function JointDemo() {
  const [heavy, setHeavy] = useState(9);
  const [matched, setMatched] = useState(false);
  const [length, setLength] = useState(Math.round((100 * RIPPLE) / 4 / Math.sqrt(3)) / 100);
  const [weight, setWeight] = useState(3);
  const [running, setRunning] = useRunning();
  const cells = matched ? length : 0;
  const rope = useRef<Rope>(null as unknown as Rope);
  const key = `${heavy}|${cells}|${weight}`;
  const made = useRef('');
  if (made.current !== key) {
    rope.current = make(heavy, cells, weight);
    made.current = key;
  }
  const [, redraw] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const owed = useRef(0);
  useSimLoop((dt) => {
    owed.current += Math.min(dt, 0.05) * 170;
    for (; owed.current >= 1; owed.current--) stepRope(rope.current);
    if (rope.current.steps > 820) rope.current = make(heavy, cells, weight);
    redraw((k) => k + 1);
  }, running, box);
  const { now, steps } = rope.current;
  const settled = steps > 420 && steps < 560;
  const whole = useRef(1);
  if (steps < 2) whole.current = energy(rope.current, 0, N - 1);
  const back = energy(rope.current, 0, JOIN - 60) / whole.current;
  const echo = layerEcho(K, Math.round(cells), weight, heavy);
  const best = Math.sqrt(heavy);
  const quarter = RIPPLE / 4 / Math.sqrt(weight);
  return (
    <DemoFrame>
      <div ref={box}>
        <Panel title={matched ? 'A light string, a piece in between, and a heavy string' : 'A light string tied to a heavy one'}>
          <Stage
            label="A packet of waves on two joined strings"
            height={(w) => clamp(w * 0.34, 190, 280)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [40, 960], y: [-1.25, 1.25], left: 10, right: 10, top: 10, bottom: 10, yTicks: [] });
              const pts = Array.from(now, (v, i) => [i, v] as const);
              const a = JOIN - Math.round(cells);
              c.curve(pts.slice(JOIN - 1), INK.now, 5.5);
              if (cells) c.curve(pts.slice(a - 1, JOIN + 1), INK.start, 4);
              c.curve(pts.slice(0, a + 1), INK.now, 2);
              c.upright(JOIN, INK.wall, [3, 5]);
              if (settled) label(ctx, `${fmt(100 * back, 1)}% sent back`, c.X(280), 22, INK.exact, 'center');
            }}
          />
        </Panel>
        <Panel title="Share of the energy sent back, for in-between pieces of every length">
          <Stage
            label="Energy sent back against the length of the piece"
            height={(w) => clamp(w * 0.28, 170, 230)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 40], y: [0, 0.4], xTicks: [0, 10, 20, 30, 40], yTicks: [0, 0.2, 0.4], yText: (v) => `${100 * v}%`, xName: 'length of the piece', yName: 'sent back' });
              c.level(layerEcho(K, 0, 1, heavy), INK.wall, [5, 4]);
              c.curve(trace((d) => layerEcho(K, d, weight, heavy), 0, 40, 200), INK.start);
              c.dot(cells, echo, INK.exact, 5);
            }}
          />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.now}>the two strings</Key>
          <Key colour={INK.start}>the piece in between</Key>
          <Key colour={INK.wall} dashed>without it</Key>
        </Legend>
        <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { rope.current = make(heavy, cells, weight); redraw((k) => k + 1); }} resetLabel="Send again" />
        <LabeledSlider label="Heavy string, times the weight of the light one" value={heavy} min={1} max={16} step={0.5} onValueChange={setHeavy} />
        <ToggleButton aria-label="Tie a piece in between" pressed={matched} onPressedChange={setMatched}>Tie a piece in between</ToggleButton>
        {matched && (
          <Sliders>
            <LabeledSlider label="Its weight" value={weight} min={1} max={16} step={0.5} onValueChange={setWeight} />
            <LabeledSlider label="Its length" value={length} min={1} max={40} step={1} onValueChange={setLength} />
          </Sliders>
        )}
        <Stats>
          <DemoStat value={`${fmt(100 * echo, 1)}%`} label="sent back, by the formula for one pure tone" />
          <DemoStat value={settled ? `${fmt(100 * back, 1)}%` : '…'} label="sent back in the film, once the packet has passed" />
        </Stats>
        <Callout>
          {heavy === 1 && (!matched || weight === 1)
            ? 'Both strings are the same, so there is no joint to notice.'
            : echo < 0.01
              ? 'The joint has all but vanished. The echo from the front of the piece and the echo from its back arrive exactly out of step, and cancel.'
              : matched
                ? `For this pair the ideal piece weighs √(1 × ${heavy}) = ${fmt(best, 1)} and is a quarter of a ripple long, which at the present weight means ${fmt(quarter, 0)}.`
                : 'A change of weight throws part of every wave back, upside down when the second string is heavier. Now tie a piece in between and tune it.'}
        </Callout>
        <DemoNote>Lengths are in steps of the calculation, with {RIPPLE} to a ripple on the light string. The packet holds a small mixture of ripple lengths, so its echo never quite vanishes. The same trick hides the surface of a camera lens under a thin coating.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
