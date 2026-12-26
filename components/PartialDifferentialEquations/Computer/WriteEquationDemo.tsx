'use client';

import { useMemo, useRef, useState } from 'react';
import { advance, judge, newRun, readEquation, RING, samplesOf, type Run } from '@/lib/pdes/equation';
import { SWING } from '../shared/colours';
import { CurvePad } from '../shared/CurvePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, paintGrid, Pair, Panel, PlayButtons, Row, sci, Stage, Stats, TextField, useRunning, useSimLoop } from '../shared/kit';

const N = 128;
const ROWS = 140;
const make = (f: (x: number) => number) => Float64Array.from({ length: N }, (_, i) => f((i / N - 0.5) * RING));
const BUMP = make((x) => Math.exp(-(((x + 4) / 1.3) ** 2)));
const STARTS: Record<string, Float64Array<ArrayBuffer>> = {
  bump: BUMP,
  tall: make((x) => 1.9 * Math.exp(-(((x + 5) / 1.6) ** 2))),
  waves: make((x) => 0.4 * Math.sin((2 * Math.PI * x) / RING) + 0.25 * Math.sin((8 * Math.PI * x) / RING + 1)),
  specks: make((x) => 0.05 * Math.sin(37 * x + 5 * Math.sin(13 * x))),
};
const PRESETS: { name: string; order: 1 | 2; text: string; start: string; speed: number }[] = [
  { name: 'Heat', order: 1, text: 'uxx', start: 'bump', speed: 1 },
  { name: 'Heat, backwards', order: 1, text: '-uxx', start: 'bump', speed: 0.05 },
  { name: 'Burgers', order: 1, text: '0.05uxx - u ux', start: 'bump', speed: 2 },
  { name: 'Korteweg–de Vries', order: 1, text: '-6u ux - uxxx', start: 'tall', speed: 0.5 },
  { name: 'Fisher', order: 1, text: 'uxx + u(1 - u)', start: 'bump', speed: 1 },
  { name: 'Two phases', order: 1, text: '0.2uxx + u - u^3', start: 'specks', speed: 2 },
  { name: 'Blow-up', order: 1, text: 'uxx + 2u^2', start: 'tall', speed: 0.2 },
  { name: 'Kuramoto–Sivashinsky', order: 1, text: '-uxx - 0.4uxxxx - u ux', start: 'waves', speed: 2 },
  { name: 'Waves', order: 2, text: 'uxx', start: 'bump', speed: 2 },
  { name: 'A stiff beam', order: 2, text: '-uxxxx', start: 'bump', speed: 1 },
  { name: 'Pendulums', order: 2, text: 'uxx - sin(u)', start: 'tall', speed: 2 },
];
interface World {
  run: Run;
  rows: Float64Array[];
  since: number;
}
/** Type the right-hand side of an equation and watch it run. */
export function WriteEquationDemo() {
  const [preset, setPreset] = useState(4);
  const [text, setText] = useState(PRESETS[4].text);
  const [order, setOrder] = useState<1 | 2>(1);
  const [start, setStart] = useState(BUMP);
  const [speed, setSpeed] = useState(1);
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const world = useRef<World | null>(null);
  world.current ??= { run: newRun(BUMP), rows: [BUMP], since: 0 };
  const w0 = world.current;
  const { value: typed, error } = useMemo(() => readEquation(text, order), [text, order]);
  const box = useRef<HTMLDivElement>(null);
  const begin = (u = start) => {
    world.current = { run: newRun(u), rows: [Float64Array.from(u)], since: 0 };
    tick((n) => n + 1);
  };
  useSimLoop((dt) => {
    const w = world.current!;
    if (!typed || w.run.gone) return;
    const goal = w.run.time + dt * speed;
    const until = performance.now() + 10;
    while (w.run.time < goal - 1e-9 && !w.run.gone && performance.now() < until) advance(typed, w.run, goal - w.run.time, 12);
    w.since += dt;
    if (w.since > 0.07) {
      w.since = 0;
      w.rows.push(Float64Array.from(w.run.u));
      if (w.rows.length > ROWS) w.rows.shift();
    }
    tick((n) => n + 1);
  }, running && !!typed, box);
  const verdict = useMemo(() => typed && judge(typed, samplesOf(newRun(start), 4)), [typed, start]);
  // A formula with t in it may turn bad later on.
  const later = useMemo(() => !!typed && verdict === 'fine' && [0.1, 1, 3, 10, 30].some((time) => judge(typed, samplesOf({ ...newRun(start), time }, 4)) === 'ill-posed'), [typed, start, verdict]);
  const bad = verdict === 'ill-posed' || later;
  const { u, time, gone } = w0.run;
  let [lo, hi] = [-0.2, 1.1];
  for (const v of u) [lo, hi] = [Math.min(lo, 1.08 * v), Math.max(hi, 1.08 * v)];
  const shade = Math.max(0.3, ...w0.rows.map((r) => Math.min(5, Math.max(...r.map(Math.abs)))));
  const total = (u.reduce((a, b) => a + b, 0) * RING) / N;
  const tone = error || gone || bad ? 'rose' : undefined;
  const pick = (k: number) => {
    const p = PRESETS[k];
    setPreset(k);
    setText(p.text);
    setOrder(p.order);
    setStart(STARTS[p.start]);
    setSpeed(p.speed);
    begin(STARTS[p.start]);
    setRunning(true);
  };
  return (
    <DemoFrame>
      <div className="flex items-center gap-3 border-b p-4">
        <span className="font-serif text-xl">u<sub>{order === 1 ? 't' : 'tt'}</sub> =</span>
        <div className="min-w-0 flex-1">
          <TextField label="Right-hand side, in u, ux, uxx, uxxx, uxxxx, x and t" value={text} max={160} mono onChange={(v) => { setText(v); setPreset(-1); begin(); }} problem={error} />
        </div>
      </div>
      <CurvePad label="The start" values={start} onChange={(v) => { setStart(v); begin(v); }} axes={{ x: [0, 1], y: [-1.1, 2.1], left: 0, right: 0, top: 22, bottom: 6, yTicks: [0, 1], yName: 'the start: draw on it' }} height={() => 120} />
      <div ref={box}>
        <Pair>
          <Panel title="Now">
            <Stage label="The solution now" height={() => 240} draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, N - 1], y: [lo, hi], left: 36, right: 8, top: 10, bottom: 10, yTicks: hi > 3 ? [0, Math.floor(hi)] : [0, 1] });
              c.curve(Array.from(start, (v, i) => [i, v] as const), INK.start, 1.3, [5, 5]);
              c.curve(Array.from(u, (v, i) => [i, v] as const), gone ? INK.warn : INK.now, 2.8);
            }} />
          </Panel>
          <Panel title="Its history: place across, newest on top">
            <Stage label="The solution over time" height={() => 240} draw={(ctx, w, h) => paintGrid(ctx, N, ROWS, (_i, x, y) => (w0.rows[w0.rows.length - 1 - y] ? 0.5 + (0.46 * clamp(w0.rows[w0.rows.length - 1 - y][x], -shade, shade)) / shade : null), SWING, { x: 0, y: 0, w, h })} />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dashed>start</Key>
          <Key colour={INK.now}>now</Key>
        </Legend>
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => begin()} resetLabel="Start again" />
          <OptionGroup aria-label="The law gives" options={[{ value: 1, label: <>the speed, u<sub>t</sub></> }, { value: 2, label: <>the acceleration, u<sub>tt</sub></> }]} value={order} onValueChange={(v) => { setOrder(v as 1 | 2); setPreset(-1); begin(); }} />
        </Row>
        <Row>
          {PRESETS.map((p, k) => (
            <ActionButton key={p.name} onClick={() => pick(k)}>{p.name}</ActionButton>
          ))}
        </Row>
        <LabeledSlider label="Speed" value={speed} min={0.05} max={4} step={0.05} displayValue={`${fmt(speed, 2)} units a second`} onValueChange={setSpeed} />
        <Stats>
          <DemoStat value={fmt(time, 2)} label="time" />
          <DemoStat value={Math.max(Math.abs(lo), hi) > 1e4 ? sci(Math.max(...u), 1) : fmt(Math.max(...u), 2)} label="highest point" alarming={!!gone} />
          <DemoStat value={fmt(total, 2)} label="area under the curve" />
        </Stats>
        <Callout tone={tone}>
          {error
            ? 'The formula cannot be read yet. The last good moment stays on the screen.'
            : gone === 'blow-up'
              ? `${bad ? 'As expected, the finest ripples ran away' : 'The solution grew past ten thousand'} at time ${fmt(time, 3)}, and the run has stopped. ${bad ? 'With more points it would have happened sooner.' : 'That may be the equation’s own doing: some solutions become infinite in a finite time, and others grow for ever.'}`
              : gone
                ? 'This formula asks for steps too short for this page, so the run has stopped. That happens with large numbers in front of high derivatives, and where something is divided by nearly zero.'
                : verdict === 'ill-posed'
                  ? 'Ill-posed: the shorter a ripple, the faster it grows, without any limit. The grid has a shortest ripple, and that is the only reason you see anything at all. The true equation has no answer for most starts.'
                  : later
                    ? 'Harmless at the start, but not for long: as t grows, this formula turns ill-posed. Then the shorter a ripple is, the faster it grows, without any limit.'
                    : verdict === 'plain'
                    ? 'No derivative in x occurs, so each point goes its own way and knows nothing of the others. That is an ordinary differential equation, 128 times over.'
                    : preset === 3
                      ? 'The hump throws off a tall wave and leaves a smaller one behind. Both keep their shapes.'
                      : preset === 4
                        ? 'Growth and spreading together make a front that runs at speed 2 in both directions.'
                        : 'It runs. Change a sign, a number or a power, and see what kind of world you get.'}
        </Callout>
        <DemoNote>A ring of length {RING} with {N} points, central differences and Runge–Kutta steps kept short enough for the formula. Very sharp edges are beyond it: they show up as ripples from point to point. You can use + − * / ^ and functions such as sin, exp and sqrt.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
