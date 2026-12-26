'use client';

import { useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { CELL, nerveRest, nerveThresholds, stepNerve, type Nerve } from '@/lib/chaos/tipping';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Stage, trace, useRunning, useSimLoop } from '../shared/kit';

const H = 0.1;
const SPAN = 200;
const PACE = 26;
const [ON, OFF] = nerveThresholds();
function warm(current: number): { cell: Nerve; record: Nerve[] } {
  const cell = { v: -1.2, w: -0.62 };
  const record: Nerve[] = [];
  for (let i = 0; i < SPAN / H; i++) {
    // Some history to look at: two taps, a weak one and a strong one.
    if (i === 500) cell.v += 0.12;
    if (i === 1100) cell.v += 0.8;
    stepNerve(cell, current, H);
    record.push({ ...cell });
  }
  return { cell, record };
}
/** A nerve cell in two equations: it stays quiet, answers a tap, or fires on and on. */
export function NeuronDemo() {
  const [current, setCurrent] = useState(0.2);
  const [tap, setTap] = useState(0.5);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const run = useRef<ReturnType<typeof warm> | null>(null);
  run.current ??= warm(current);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    const { cell, record } = run.current!;
    const n = Math.max(1, Math.min(12, Math.round((dt * PACE) / H)));
    for (let i = 0; i < n; i++) {
      stepNerve(cell, current, H);
      record.push({ ...cell });
    }
    record.splice(0, Math.max(0, record.length - SPAN / H));
    tick((v) => v + 1);
  }, running, box);
  const { cell, record } = run.current;
  const rest = nerveRest(current);
  let spikes = 0;
  for (let i = 1; i < record.length; i++) if (record[i - 1].v < 1 && record[i].v >= 1) spikes++;
  const firing = current > ON && current < OFF;
  return (
    <DemoFrame>
      <div ref={box}>
        <Stage
          label="Voltage of the cell over time"
          height={(w) => clamp(w * 0.32, 200, 260)}
          draw={(ctx, w, h) => {
            const c = chart(ctx, w, h, { x: [0, SPAN], y: [-2.6, 2.6], yTicks: [-2, 0, 2], xName: 'time →', yName: 'voltage across the cell’s skin (scaled)', left: 28, bottom: 24 });
            c.curve(record.filter((_, i) => i % 3 === 0).map((r, i) => [i * 3 * H, r.v]), INK.one, 2.2);
          }}
        />
        <Pair>
          <Panel title="Voltage and recovery">
            <Stage
              label="The state of the cell as a point in the plane"
              height={(w) => clamp(w * 0.72, 240, 300)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [-2.6, 2.6], y: [-1.2, 2.4], xTicks: [-2, -1, 0, 1, 2], yTicks: [-1, 0, 1, 2], xName: 'voltage', yName: 'recovery' });
                c.curve(trace((v) => v - v ** 3 / 3 + current, -2.6, 2.6), INK.crowd, 1.6, [5, 4]);
                c.curve(trace((v) => (v + CELL.a) / CELL.b, -2.6, 2.6), INK.limit, 1.6, [2, 4]);
                c.curve(record.slice(-500).map((r) => [r.v, r.w]), INK.one, 1.8);
                c.dot(rest.v, rest.w, firing ? INK.limit : INK.calm, 5);
                c.dot(cell.v, cell.w, INK.theory, 5);
              }}
            />
          </Panel>
          <Panel title="Where it rests, for each current">
            <Stage
              label="Resting voltage against current, with the range in which rest is unstable"
              height={(w) => clamp(w * 0.72, 240, 300)}
              draw={(ctx, w, h) => {
                const c = chart(ctx, w, h, { x: [0, 1.8], y: [-2.6, 2.6], xTicks: [0, 0.5, 1, 1.5], yTicks: [-2, 0, 2], xName: 'current', yName: 'voltage' });
                c.inside(() => {
                  ctx.fillStyle = INK.limitSoft;
                  ctx.fillRect(c.X(ON), c.top, c.X(OFF) - c.X(ON), c.bottom - c.top);
                });
                c.curve(trace((i) => nerveRest(i).v, 0, ON, 40), INK.calm, 2.4);
                c.curve(trace((i) => nerveRest(i).v, ON, OFF, 40), INK.limit, 1.8, [4, 4]);
                c.curve(trace((i) => nerveRest(i).v, OFF, 1.8, 40), INK.calm, 2.4);
                c.dot(current, cell.v, INK.theory, 5);
              }}
            />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the cell</Key>
          <Key colour={INK.crowd} dashed>voltage stands still here</Key>
          <Key colour={INK.limit} dashed>recovery stands still here</Key>
          <Key colour={INK.calm} dot>steady rest</Key>
        </Legend>
        <PlayButtons running={running} onToggle={() => setRunning(!running)}>
          <ActionButton onClick={() => { run.current!.cell.v += tap; setRunning(true); }} primary>Tap the cell</ActionButton>
        </PlayButtons>
        <LabeledSlider label="Steady current" value={current} min={0} max={1.8} step={0.01} displayValue={fmt(current, 2)} onValueChange={setCurrent} />
        <LabeledSlider label="Strength of a tap" value={tap} min={0.1} max={1.2} step={0.05} displayValue={fmt(tap, 2)} onValueChange={setTap} />
        <DemoStat value={spikes} label="spikes in view" />
        <Callout>
          {firing
            ? 'The resting state is still there, but it no longer holds: the slightest disturbance grows until the cell circles for good. It fires by itself, at a rhythm of its own.'
            : spikes > 3 && current > ON - 0.009 && current < OFF + 0.006
              ? 'It is still firing, although at this current a cell at rest would stay at rest. Rest and rhythm are both possible here, and history decides. Change the current a little more to stop it.'
            : current <= ON
              ? `At rest. A weak tap dies away. A strong one sends the voltage all the way up and round before it comes home, and tapping harder hardly makes the spike larger. Raise the current past ${fmt(ON, 2)} and no tap is needed.`
              : `Too much current: the cell is stuck half-way up and cannot fire. Bring it back below ${fmt(OFF, 2)}.`}
        </Callout>
        <DemoNote>Richard FitzHugh’s simplification (1961) of the nerve equations of Alan Hodgkin and Andrew Huxley, built as a circuit by Jin-ichi Nagumo and colleagues in 1962.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
