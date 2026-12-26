'use client';

import { useMemo, useRef, useState } from 'react';
import { evolve, type SimpleLaw } from '@/lib/pdes/ring';
import { CurvePad, CURVES, sample } from '../shared/CurvePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, PlayButtons, Row, Stage, useRunning, useSimLoop, type Points } from '../shared/kit';

const N = 256;
const END = 6;
const LAWS: { id: SimpleLaw; name: string; says: string }[] = [
  { id: 'carry', name: 'u_t = −u_x: do what your neighbour just did', says: 'The shape travels and never changes.' },
  { id: 'heat', name: 'u_t = u_xx: move towards the average of your neighbours', says: 'Corners go first, and in the end everything is level.' },
  { id: 'wave', name: 'u_tt = u_xx: speed up towards that average', says: 'The shape splits in two. Overshooting never stops.' },
  { id: 'ripple', name: 'u_t = −u_xxx: compare how two sides of you bend', says: 'Short ripples outrun long ones, so the shape unravels.' },
];
const PRESETS: [string, string][] = [['bump', 'A bump'], ['two', 'Two bumps'], ['block', 'A block'], ['waves', 'Two waves']];
/** One start, drawn by the reader, under four laws at once. */
export function OneShapeFourLawsDemo() {
  const [start, setStart] = useState(() => sample(CURVES.two, N));
  const [time, setTime] = useState(0.35);
  const [running, setRunning] = useRunning();
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => setTime((t) => (t + 0.35 * dt) % END), running, box);
  // Transform once per frame and law; 256 points take a fraction of a millisecond.
  const now = useMemo(() => LAWS.map((l) => evolve(start, l.id, l.id === 'heat' ? 0.25 * time : l.id === 'ripple' ? 0.02 * time : time)), [start, time]);
  const points = (u: ArrayLike<number>): Points => Array.from(u, (v, i) => [i / N, v] as const);
  const range = Math.max(...start) - Math.min(...start);
  const flat = Math.max(...now[1]) - Math.min(...now[1]);
  return (
    <DemoFrame>
      <div ref={box}>
        <CurvePad label="The start" values={start} onChange={(v) => { setStart(v); setTime(0); }} axes={{ x: [0, 1], y: [-1.1, 1.1], yName: 'draw the start here', left: 14, bottom: 14, yTicks: [0] }} height={(w) => clamp(w * 0.24, 130, 190)} />
        <Pair>
          {LAWS.map((l, k) => (
            <Panel key={l.id} title={l.name.replace(/_(\w+)/g, (_, s: string) => [...s].map((c) => ({ t: 'ₜ', x: 'ₓ' })[c] ?? c).join(''))} tone={INK.text}>
              <Stage
                label={`${l.says} Now at time ${fmt(time, 1)}`}
                height={(w) => clamp(w * 0.42, 150, 210)}
                draw={(ctx, w, h) => {
                  const c = chart(ctx, w, h, { x: [0, 1], y: [-1.25, 1.25], left: 10, right: 10, top: 6, bottom: 8, yTicks: [] });
                  c.level(0, INK.grid, []);
                  c.curve(points(start), INK.start, 1.2, [4, 4]);
                  c.curve(points(now[k]), INK.now, 2.6);
                }}
              />
            </Panel>
          ))}
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dashed>the start</Key>
          <Key colour={INK.now}>now</Key>
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => setTime(0)} resetLabel="Back to the start" />
          {PRESETS.map(([k, name]) => (
            <ActionButton key={k} onClick={() => { setStart(sample(CURVES[k], N)); setTime(0); }}>{name}</ActionButton>
          ))}
        </Row>
        <LabeledSlider label="Time" value={time} min={0} max={END} step={0.01} displayValue={fmt(time, 2)} onValueChange={(v) => { setRunning(false); setTime(v); }} />
        <Callout>
          {range < 0.02
            ? 'A level start gives a point nothing to respond to: none of the four laws can move it. Draw something.'
            : time < 0.05
              ? 'All four begin with the same shape. Let time run.'
              : flat < 0.05 * range
                ? 'Under the second law the shape is as good as gone, and no one could tell what it was. The other three still hold all of it, only rearranged.'
                : 'Each point sees only itself and its closest neighbours. Changing what it does with that knowledge changes the whole fate of the shape.'}
        </Callout>
        <DemoNote>The strip is a loop: what leaves at one end comes in at the other. Each picture is an exact solution, one ripple at a time. The clocks of the second and fourth law run slower, by factors of 4 and 50, to keep them on screen.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
