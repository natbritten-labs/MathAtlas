'use client';

import { useRef, useState } from 'react';
import { halves } from '@/lib/pdes/waves';
import { CurvePad, CURVES, sample } from '../shared/CurvePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Panel, PlayButtons, Row, Stage, ToggleButton, trace, useRunning, useSimLoop } from '../shared/kit';

const N = 241;
/** Whatever shape a string starts from, half of it runs one way and half the other. */
export function TwoHalvesDemo() {
  const [start, setStart] = useState(() => sample(CURVES.bump, N));
  const [time, setTime] = useState(0.12);
  const [free, setFree] = useState(false);
  const [show, setShow] = useState(true);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setTime((t) => (t + 0.16 * dt) % 2), running, box);
  const at = (x: number) => halves(start, x, time, free);
  const reset = (f: (x: number) => number) => {
    setStart(sample(f, N));
    setTime(0);
  };
  return (
    <DemoFrame>
      <div ref={box}>
        <CurvePad label="The string before you let go" pinned={!free} values={start} onChange={(v) => { setStart(v); setTime(0); }} axes={{ x: [0, 1], y: [-1.1, 1.1], left: 16, right: 16, bottom: 12, yTicks: [0], yName: 'pull the string into any shape' }} height={(w) => clamp(w * 0.24, 130, 190)} />
        <Panel title="The string now, and the two halves that make it up">
          <Stage
            label={`The string at time ${fmt(time, 2)}`}
            height={(w) => clamp(w * 0.42, 220, 330)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 1], y: [-1.1, 1.1], left: 16, right: 16, top: 10, bottom: 12, yTicks: [0] });
              if (show) {
                c.curve(trace((x) => at(x)[0], 0, 1, 240), INK.other, 1.8);
                c.curve(trace((x) => at(x)[1], 0, 1, 240), INK.start, 1.8);
              }
              c.curve(trace((x) => at(x)[0] + at(x)[1], 0, 1, 240), INK.now, 3.4);
              for (const x of [0, 1]) c.dot(x, free ? at(x)[0] + at(x)[1] : 0, INK.wall, 5);
            }}
          />
        </Panel>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.now}>the string</Key>
          {show && <Key colour={INK.other}>half going one way →</Key>}
          {show && <Key colour={INK.start}>half going the other ←</Key>}
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setTime(0)} resetLabel="Pull back" />
          <ActionButton onClick={() => reset(CURVES.bump)}>One bump</ActionButton>
          <ActionButton onClick={() => reset(CURVES.pluck)}>A pluck</ActionButton>
          <ActionButton onClick={() => reset(CURVES.two)}>Two bumps</ActionButton>
          <ToggleButton aria-label="Show the two halves" pressed={show} onPressedChange={setShow}>Two halves</ToggleButton>
        </Row>
        <OptionGroup aria-label="Ends of the string" options={[{ value: 'fixed', label: 'Ends tied down' }, { value: 'free', label: 'Ends free to slide' }]} value={free ? 'free' : 'fixed'} onValueChange={(v) => { setFree(v === 'free'); if (v === 'fixed') setStart((s) => s.map((y, i) => (i === 0 || i === N - 1 ? 0 : y))); }} />
        <LabeledSlider label="Time, in trips along the string" value={time} min={0} max={2} step={0.01} displayValue={fmt(time, 2)} onValueChange={(v) => { setRunning(false); setTime(v); }} />
        <Callout>
          {Math.abs(time - 1) < 0.03
            ? free
              ? 'After one trip the shape stands there again, mirrored end to end but upright: a free end sends a wave back the same way up.'
              : 'After one trip the shape stands there again, mirrored and upside down: a tied end turns every wave over.'
            : time > 1.97 || time < 0.03
              ? 'This is where it began, and after two trips it will be exactly here again. An ideal string forgets nothing.'
              : 'Neither half ever changes its shape. Everything complicated that the string does comes from adding the two.'}
        </Callout>
        <DemoNote>An ideal string: small movements, no friction and no stiffness. It is let go from rest, and the picture is the exact formula, not a simulation.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
