'use client';

import { useMemo, useRef, useState } from 'react';
import { hiddenSolitons, kdvStepper, type Canal } from '@/lib/pdes/kdv';
import { WATER } from '../shared/colours';
import { CurvePad } from '../shared/CurvePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, Legend, OptionGroup, paintGrid, Pair, Panel, PlayButtons, Row, Stage, Stats, useRunning, useSimLoop } from '../shared/kit';

const [N, LONG] = [256, 50];
const DT = 0.004;
const [ROWS, HISTORY] = [150, 9];
const at = (i: number) => (i / N) * LONG;
const smooth = (u: Float64Array): Float64Array => {
  // A pen leaves corners finer than the grid can carry.
  let v = u;
  for (let k = 0; k < 6; k++) v = v.map((c, i) => 0.25 * v[(i + N - 1) % N] + 0.5 * c + 0.25 * v[(i + 1) % N]);
  return v;
};
const make = (f: (x: number) => number) => Float64Array.from({ length: N }, (_, i) => f(at(i)));
const PRESETS: [string, Float64Array][] = [
  ['A broad hump', make((x) => 1.6 * Math.exp(-(((x - 10) / 3.4) ** 2)))],
  ['A block', make((x) => (x > 5 && x < 13 ? 1.3 : 0))],
  ['A sliver', make((x) => 0.9 * Math.exp(-(((x - 10) / 0.8) ** 2)))],
];
/** Zabusky and Kruskal's cosine, u_t + uu_x + 0.022² u_xxx = 0 on a ring of length 2, in the units of this page. */
const COSINE = make((x) => (Math.cos((2 * Math.PI * x) / LONG) * 4) / (6 * 0.022 ** 2 * LONG ** 2));
/** A hump of any shape falls apart into solitons, and their heights can be told in advance. */
export function BreakBumpDemo() {
  const [start, setStart] = useState(PRESETS[0][1]);
  const [ring, setRing] = useState(false);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const world = useRef<{ canal: Canal; rows: Float64Array[]; owed: number; step: (c: Canal) => void } | null>(null);
  const begin = (u: Float64Array) => {
    const s = smooth(u);
    world.current = { canal: { u: s, length: LONG, time: 0 }, rows: [s], owed: 0, step: world.current?.step ?? kdvStepper(N, LONG, DT) };
  };
  if (!world.current) begin(start);
  const w0 = world.current!;
  // The first run hurries through its opening, until the hump has come apart.
  const hurry = useRef(true);
  const box = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    const w = world.current!;
    const pace = hurry.current && w.canal.time < 4 ? 3.2 : ring ? 1.6 : 0.8;
    w.owed = Math.min(0.05 * pace, w.owed + pace * dt);
    for (; w.owed > DT; w.owed -= DT) {
      const before = Math.floor((w.canal.time / HISTORY) * ROWS);
      w.step(w.canal);
      if (Math.floor((w.canal.time / HISTORY) * ROWS) !== before) {
        w.rows.push(Float64Array.from(w.canal.u));
        if (w.rows.length > ROWS) w.rows.shift();
      }
    }
    tick((n) => n + 1);
  }, running, box);
  const change = (u: Float64Array, cosine = false) => {
    hurry.current = false;
    setStart(u);
    setRing(cosine);
    begin(u);
  };
  // The same smoothed hump that is sent off, with room on both sides so that the walls do not matter.
  const hidden = useMemo(() => (ring ? [] : hiddenSolitons([...new Float64Array(80), ...smooth(start), ...new Float64Array(80)], LONG / N)), [start, ring]);
  const { u, time } = w0.canal;
  const tops: number[] = [];
  for (let i = 0; i < N; i++) if (u[i] > 0.12 && u[i] > u[(i + N - 1) % N] && u[i] >= u[(i + 1) % N]) tops.push(u[i]);
  tops.sort((a, b) => b - a);
  const list = (v: number[]) => (v.length ? v.slice(0, 5).map((q) => fmt(q, 2)).join(' · ') + (v.length > 5 ? ' …' : '') : 'none');
  return (
    <DemoFrame>
      <CurvePad label="Start of the water" values={start} onChange={(v) => change(v.map((q) => clamp(q, 0, 2.4)))} axes={{ x: [0, LONG], y: [ring ? -1.2 : -0.1, 2.4], left: 0, right: 0, top: 24, bottom: 6, yTicks: [0], yName: 'the start: draw any hump' }} height={() => 150} />
      <div ref={box}>
        <Pair>
          <Panel title="The water now">
            <Stage label="Height of the water" height={() => 230} draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, LONG], y: [ring ? -1.2 : -0.6, 3.6], left: 0, right: 0, top: 12, bottom: 8, yTicks: [0] });
              for (const v of hidden) c.level(v, INK.exact, [6, 5], 1.4);
              c.curve(Array.from(u, (v, i) => [at(i), v] as const), INK.now, 2.8);
            }} />
          </Panel>
          <Panel title="Seen from above, newest moment on top">
            <Stage label="Paths of the waves" height={() => 230} draw={(ctx, w, h) => paintGrid(ctx, N, Math.max(30, w0.rows.length), (_i, x, y) => (w0.rows[w0.rows.length - 1 - y] ? 0.18 + 0.27 * w0.rows[w0.rows.length - 1 - y][x] : null), WATER, { x: 0, y: 0, w, h })} />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>start</Key>
          <Key colour={INK.now}>now</Key>
          {!ring && <Key colour={INK.exact} dashed>heights foretold from the start</Key>}
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => { hurry.current = false; begin(start); }} resetLabel="Send it off again" />
          {PRESETS.map(([name, v]) => (
            <ActionButton key={name} onClick={() => change(v)}>{name}</ActionButton>
          ))}
        </Row>
        <OptionGroup aria-label="Experiment" options={[{ value: 'hump', label: 'A hump on calm water' }, { value: 'cosine', label: 'The cosine of 1965' }]} value={ring ? 'cosine' : 'hump'} onValueChange={(v) => (v === 'cosine' ? change(COSINE, true) : change(PRESETS[0][1]))} />
        <Stats>
          {!ring && <DemoStat className="col-span-2 sm:col-span-1" value={list(hidden)} label={`heights foretold: ${hidden.length} soliton${hidden.length === 1 ? '' : 's'} hidden in the start`} />}
          <DemoStat className="col-span-2 sm:col-span-1" value={list(tops)} label="peaks in the water now, tallest first" />
          <DemoStat value={fmt(time, 1)} label="time" />
        </Stats>
        <Callout>
          {ring
            ? 'Norman Zabusky and Martin Kruskal ran this very start on a computer in 1965. The slope steepens, breaks into a row of waves, and these pass through each other round and round. They behaved so much like particles that the authors named them solitons.'
            : !hidden.length
              ? 'There is hardly any water here to make a wave of. Draw a higher hump.'
              : hidden.length === 1 && start.reduce((a, b) => a + b, 0) < 14
                ? 'Even a sliver hides one soliton. The rest of it runs off the other way as small ripples.'
                : 'Tallest first, like runners after the start. How many there will be, and how tall, was settled before the water moved: they are the energy levels of a quantum particle in a well shaped like your hump upside down.'}
        </Callout>
        <DemoNote>The water runs round a ring of length {LONG}, so fast waves come back and meet the ripples. While waves overlap, their peaks do not show their own heights. Your line is smoothed a little before it is sent off, and solitons lower than 0.04 are not listed.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
