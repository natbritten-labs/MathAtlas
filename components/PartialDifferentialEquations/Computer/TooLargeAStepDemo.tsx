'use client';

import { useRef, useState } from 'react';
import { carry, factor, implicitHeat, type Scheme } from '@/lib/pdes/schemes';
import { CurvePad } from '../shared/CurvePad';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Pair, Panel, PlayButtons, Row, sci, Stage, Stats, trace, useRunning, useSimLoop } from '../shared/kit';

const N = 120;
type Law = 'carry' | 'heat';
type Way = Scheme | 'plain';
const WAYS: Record<Law, { value: Way; label: string }[]> = {
  carry: [
    { value: 'upwind', label: 'Look upstream' },
    { value: 'centred', label: 'Look both ways' },
    { value: 'lax-wendroff', label: 'Look both ways and at the bend' },
    { value: 'implicit', label: 'Solve for the next moment' },
  ],
  heat: [
    { value: 'plain', label: 'Step from this moment' },
    { value: 'implicit', label: 'Solve for the next moment' },
  ],
};
const STARTS: [string, (x: number) => number][] = [
  ['Bump and block', (x) => Math.exp(-(((x - 0.22) / 0.06) ** 2)) + (x > 0.5 && x < 0.7 ? 0.8 : 0)],
  ['One wave', (x) => 0.7 * Math.sin(2 * Math.PI * x)],
];
const make = (f: (x: number) => number) => Float64Array.from({ length: N }, (_, i) => f(i / N));
/** The size of one step's factor for a ripple that turns by `phase` from point to point. */
const size = (law: Law, way: Way, c: number, phase: number) => {
  if (law === 'carry') return factor(c, phase, way as Scheme);
  const s = 4 * c * Math.sin(phase / 2) ** 2;
  return way === 'plain' ? Math.abs(1 - s) : 1 / (1 + s);
};
/** A solver that works, until its step is a hair too long. */
export function TooLargeAStepDemo() {
  const [law, setLaw] = useState<Law>('carry');
  const [way, setWay] = useState<Way>('upwind');
  const [c, setC] = useState(0.8);
  const [start, setStart] = useState(() => make(STARTS[0][1]));
  const [running, setRunning] = useRunning();
  const [, tick] = useState(0);
  const world = useRef<{ u: Float64Array; steps: number; owed: number; moved: number } | null>(null);
  world.current ??= { u: start, steps: 0, owed: 0, moved: 0 };
  const w0 = world.current;
  const box = useRef<HTMLDivElement>(null);
  const step = () => {
    const w = world.current!;
    if (Math.max(...w.u.map(Math.abs)) > 1e12) return;
    if (law === 'carry') w.u = carry(w.u, c, way as Scheme);
    else if (way === 'implicit') w.u = implicitHeat(w.u, c);
    else {
      const u = w.u;
      w.u = u.map((v, i) => v + c * ((u[i - 1] ?? v) - 2 * v + (u[i + 1] ?? v)));
    }
    w.steps++;
    w.moved += c;
  };
  useSimLoop((dt) => {
    const w = world.current!;
    for (w.owed = Math.min(3, w.owed + 26 * dt); w.owed >= 1; w.owed--) step();
    tick((n) => n + 1);
  }, running, box);
  const begin = (u = start) => {
    world.current = { u: Float64Array.from(u), steps: 0, owed: 0, moved: 0 };
    tick((n) => n + 1);
  };
  const { u, steps, moved } = w0;
  const most = Math.max(...u.map(Math.abs));
  const worst = Math.max(...Array.from({ length: 121 }, (_, i) => size(law, way, c, (Math.PI * i) / 120)));
  const safe = worst < 1 + 1e-9;
  const limit = way === 'implicit' ? null : law === 'heat' ? 0.5 : way === 'centred' ? 0 : 1;
  const gone = most > 50;
  const truth = law === 'carry' ? (i: number) => start[(((Math.floor(i - moved + 1e-9) % N) + N) % N)] : null;
  return (
    <DemoFrame>
      <CurvePad label="The start" values={start} onChange={(v) => { setStart(v); begin(v); }} axes={{ x: [0, 1], y: [-1.1, 1.1], left: 0, right: 0, top: 22, bottom: 6, yTicks: [0], yName: 'the start: draw on it' }} height={() => 110} />
      <div ref={box}>
        <Pair>
          <Panel title={`What the computer has after ${steps} steps`}>
            <Stage label="The computed shape" height={() => 250} draw={(ctx, w, h) => {
              const reach = most > 1.6 ? clamp(1.1 * most, 1.6, 40) : 1.3;
              const o = chart(ctx, w, h, { x: [0, N - 1], y: [-reach, reach], left: 38, right: 10, bottom: 10, top: 10, yTicks: reach < 2 ? [-1, 0, 1] : [-Math.floor(reach), 0, Math.floor(reach)] });
              if (truth) o.curve(Array.from({ length: N }, (_, i) => [i, truth(i)] as const), INK.exact, 1.4, [5, 5]);
              const pts = Array.from(u, (v, i) => [i, clamp(v, -1e4, 1e4)] as const);
              o.curve(pts, gone ? INK.warn : INK.now, 1.8);
              pts.forEach(([x, y]) => o.dot(x, y, gone ? INK.warn : INK.now, 2));
            }} />
          </Panel>
          <Panel title="What one step does to each ripple">
            <Stage label="Factor for each length of ripple" height={() => 250} draw={(ctx, w, h) => {
              const o = chart(ctx, w, h, { x: [0, Math.PI], y: [0, 2], yTicks: [0, 1, 2], xTicks: [0, Math.PI / 4, Math.PI / 2, Math.PI], xText: (v) => (v ? String(Math.round((2 * Math.PI) / v)) : 'long'), xName: 'length of the ripple, in points', yName: 'its height is multiplied by' });
              ctx.fillStyle = INK.warnSoft;
              ctx.fillRect(o.left, o.top, o.right - o.left, o.Y(1) - o.top);
              o.curve(trace((q) => Math.min(9, size(law, way, c, q)), 0, Math.PI, 120), safe ? INK.now : INK.warn, 2.8);
            }} />
          </Panel>
        </Pair>
      </div>
      <DemoControls>
        <Legend>
          <Key colour={INK.now}>computed</Key>
          {truth && <Key colour={INK.exact} dashed>true answer</Key>}
          <Key colour={INK.warn} dot>above 1: the ripple grows with every step</Key>
        </Legend>
        <OptionGroup aria-label="Law" options={[{ value: 'carry', label: 'Carry a shape along' }, { value: 'heat', label: 'Let heat spread' }]} value={law} onValueChange={(v) => { setLaw(v); setWay(v === 'carry' ? 'upwind' : 'plain'); setC(v === 'carry' ? 0.8 : 0.4); begin(); }} />
        <OptionGroup aria-label="Method" options={WAYS[law]} value={way} onValueChange={(v) => { setWay(v); begin(); }} />
        <LabeledSlider label={law === 'carry' ? 'Length of a step: how many points the shape should move' : 'Length of a step, dt ÷ h²'} value={c} min={0.05} max={law === 'carry' ? 1.6 : 1.2} step={0.01} displayValue={fmt(c, 2)} onValueChange={setC} />
        <Row>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} onReset={() => begin()} resetLabel="Start again" />
          <ActionButton onClick={() => { setRunning(false); step(); tick((n) => n + 1); }}>One step</ActionButton>
          {STARTS.map(([name, f]) => (
            <ActionButton key={name} onClick={() => { const v = make(f); setStart(v); begin(v); }}>{name}</ActionButton>
          ))}
        </Row>
        <Stats>
          <DemoStat value={most > 1e4 ? sci(most, 0) : fmt(most, 2)} label="largest number on the grid" alarming={gone} />
          <DemoStat value={fmt(worst, 3)} label="largest factor per step" alarming={!safe} />
          <DemoStat value={limit === null ? 'none' : limit === 0 ? 'never safe' : fmt(limit, 1)} label="longest safe step for this method" />
        </Stats>
        <Callout tone={safe ? undefined : 'rose'}>
          {!safe
            ? way === 'centred'
              ? 'It looks the fairest of all, asking both neighbours alike, and it explodes at every step length. Some ripple always grows.'
              : law === 'carry'
                ? 'In one step the true shape moves by more than one point, but this method only asks the next point. The news it needs lies further away than it looks, so it cannot be right, and it is wrong with a bang.'
                : 'Above one half, a hot point gives away so much that it ends up colder than its neighbours. The next step overshoots the other way, and further.'
            : way === 'implicit'
              ? 'Solving for the next moment ties all points together in every step, so news may come from anywhere. It never explodes. Long steps are still bad steps: look how the shape is smeared.'
              : way === 'upwind' && c < 0.995
                ? 'Safe, but every step mixes a point with its neighbour, and the edges wash out. Go up to exactly 1, and then a hair further.'
                : way === 'lax-wendroff'
                  ? 'Sharper than before, with ripples behind every jump: short waves lag behind long ones.'
                  : 'Every ripple shrinks or keeps its height, so errors cannot pile up.'}
        </Callout>
        <DemoNote>{N} points{law === 'carry' ? ' on a ring' : ' on a rod with insulated ends'}. Rounding errors alone are enough to set off an explosion, but a sharp edge does it sooner. Courant, Friedrichs and Lewy explained it in 1928, before there were computers.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
