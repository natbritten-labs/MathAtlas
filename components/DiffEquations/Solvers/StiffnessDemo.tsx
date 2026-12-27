'use client';

import { useMemo, useState } from 'react';
import { adaptive, backwardEuler, euler, march, rk4, trapezoid, type Rhs, type Stepper } from '@/lib/diff-equations/solve';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, LabeledSlider, Legend, OptionGroup, Pair, Panel, Row, Stage, Stats, trace } from '../shared/kit';

type Id = 'euler' | 'rk4' | 'back' | 'trap';
type C = [number, number];
const mul = ([a, b]: C, [c, d]: C): C => [a * c - b * d, a * d + b * c];
const over = (p: C, [c, d]: C): C => {
  const m = c * c + d * d;
  return mul(p, [c / m, -d / m]);
};
/** Factor by which one step multiplies an error when z = −kh. */
const METHODS: Record<Id, { name: string; step: Stepper; factor: (z: C) => C; implicit: boolean; limit: number }> = {
  euler: { name: 'Euler', step: euler, factor: ([x, y]) => [1 + x, y], implicit: false, limit: 2 },
  rk4: { name: 'Runge–Kutta 4', step: rk4, factor: (z) => { const a = mul(z, z); const b = mul(a, z); const c = mul(b, z); return [1 + z[0] + a[0] / 2 + b[0] / 6 + c[0] / 24, z[1] + a[1] / 2 + b[1] / 6 + c[1] / 24]; }, implicit: false, limit: 2.7852935634 },
  back: { name: 'Backward Euler', step: backwardEuler, factor: ([x, y]) => over([1, 0], [1 - x, -y]), implicit: true, limit: Infinity },
  trap: { name: 'Trapezoid', step: trapezoid, factor: ([x, y]) => over([1 + x / 2, y / 2], [1 - x / 2, -y / 2]), implicit: true, limit: Infinity },
};
const END = 6;
const START = 1.8;
/** A fast pull towards a slow curve: the solution is dull, yet simple solvers must crawl. */
export function StiffnessDemo() {
  const [id, setId] = useState<Id>('euler');
  const [lk, setLk] = useState(Math.log10(30));
  const [n, setN] = useState(86);
  const k = 10 ** lk;
  const m = METHODS[id];
  const h = END / n;
  const z = -k * h;
  const f: Rhs = useMemo(() => (t, y, o) => (o[0] = -k * (y[0] - Math.cos(t))), [k]);
  const run = useMemo(() => march(m.step, f, 0, [START], END, n, 1e9), [m, f, n]);
  const exact = useMemo(() => {
    const slow = (t: number) => (k * k * Math.cos(t) + k * Math.sin(t)) / (k * k + 1);
    return (t: number) => slow(t) + (START - slow(0)) * Math.exp(-k * t);
  }, [k]);
  const own = useMemo(() => adaptive(f, 0, [START], END, { tol: 1e-3, most: 20000 }), [f]);
  const factor = m.factor([z, 0])[0];
  const wild = Math.abs(factor) > 1;
  const need = m.implicit ? 1 : Math.ceil((END * k) / m.limit);
  const wide = clamp(-z * 1.35, 5, 400);
  const far = Math.max(0, ...run.y.map((v, i) => Math.abs(v[0] - exact(run.t[i]))));
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`${m.name} with ${n} steps`}>
          <Stage
            label="The solution and the steps of the chosen solver"
            height={(w) => clamp(w * 0.85, 290, 380)}
            draw={(ctx, w, hh) => {
              const c = chart(ctx, w, hh, { x: [0, END], y: [-2.6, 2.6], xTicks: [0, 1, 2, 3, 4, 5, 6], yTicks: [-2, -1, 0, 1, 2], xName: 'time', yName: 'y', left: 28, bottom: 36 });
              c.curve(trace(exact, 0, END, 500), INK.exact, 1.8, [6, 5]);
              const pts = run.t.map((t, i) => [t, clamp(run.y[i][0], -50, 50)] as const);
              c.curve(pts, wild ? INK.warn : INK.path, 2);
              if (n <= 130) c.inside(() => pts.forEach(([t, y]) => c.dot(t, y, wild ? INK.warn : INK.path, 2.6)));
            }}
          />
        </Panel>
        <Panel title="Where the solver is safe">
          <Stage
            label="Region of the complex plane in which the solver damps errors, with the present step marked"
            height={(w) => clamp(w * 0.85, 290, 380)}
            draw={(ctx, w, hh) => {
              const ratio = (hh - 50) / (w - 50);
              const X: [number, number] = [-wide, wide * 0.35];
              const tall = ((X[1] - X[0]) * ratio) / 2;
              const mark = wide > 100 ? 100 : wide > 40 ? 20 : wide > 15 ? 5 : 2;
              const ticks = (lo: number, hi: number) => Array.from({ length: 41 }, (_, i) => (i - 20) * mark).filter((v) => v >= lo && v <= hi);
              const c = chart(ctx, w, hh, { x: X, y: [-tall, tall], xTicks: ticks(X[0], X[1]), yTicks: ticks(-tall, tall), xName: 'step × rate, z = −kh', yName: 'imaginary part', left: 34, bottom: 36 });
              c.inside(() => {
                const cell = 4;
                ctx.fillStyle = INK.goodSoft;
                for (let x = c.left; x < c.right; x += cell) for (let y = c.top; y < c.bottom; y += cell) {
                  const at: C = [X[0] + ((x + cell / 2 - c.left) / (c.right - c.left)) * (X[1] - X[0]), tall - ((y + cell / 2 - c.top) / (c.bottom - c.top)) * 2 * tall];
                  const g = m.factor(at);
                  if (Math.hypot(g[0], g[1]) <= 1) ctx.fillRect(x, y, cell, cell);
                }
              });
              c.level(0, INK.axis);
              c.upright(0, INK.axis);
              c.dot(z, 0, wild ? INK.warn : INK.start, 7);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.exact} dashed>exact</Key>
          <Key colour={wild ? INK.warn : INK.path}>the solver’s steps</Key>
          <Key colour={INK.good} dot>errors shrink here</Key>
          <Key colour={wild ? INK.warn : INK.start} dot>you are here</Key>
        </Legend>
        <OptionGroup aria-label="Solver" options={(Object.keys(METHODS) as Id[]).map((i) => ({ value: i, label: METHODS[i].name }))} value={id} onValueChange={setId} />
        <LabeledSlider label="Steps from 0 to 6" value={n} min={4} max={400} step={1} onValueChange={setN} />
        <LabeledSlider label="How fast it is pulled to the slow curve, k" value={lk} min={0} max={3} step={0.02} displayValue={fmt(k, k < 10 ? 1 : 0)} onValueChange={setLk} />
        <Row>
          {!m.implicit && <ActionButton onClick={() => setN(clamp(need + 1, 4, 400))} disabled={need + 1 > 400}>Just enough steps</ActionButton>}
          <ActionButton onClick={() => setN(12)}>Only 12 steps</ActionButton>
        </Row>
        <Stats>
          <DemoStat value={`× ${fmt(factor, Math.abs(factor) < 0.1 ? 3 : 2)}`} label="what one step does to an error" alarming={wild} />
          <DemoStat value={m.implicit ? 'any number' : `at least ${need}`} label="steps with which errors do not grow" />
          <DemoStat value={own.end === 'done' ? String(own.t.length - 1) : 'too many'} label="steps Dormand–Prince takes by itself, tolerance 0.001" />
          <DemoStat value={far > 1e4 ? 'huge' : fmt(far, 3)} label="largest error at a step" alarming={far > 1} />
        </Stats>
        <Callout>
          {wild
            ? `One step multiplies an error by ${fmt(factor, 2)}, so errors grow${factor < 0 ? ' and flip from side to side' : ' from step to step'}. The true solution is smooth and dull, and still ${m.name} needs at least ${need} steps, only to stay calm.`
            : m.implicit
              ? id === 'back'
                ? `Backward Euler looks at the rate at the end of the step, so it has to solve an equation each time. In return it stays calm with any step. ${n < 25 ? `Here it gets by with ${n} steps.` : 'Try only 12 steps.'}`
                : factor < -0.5
                  ? `The trapezoid rule never blows up, but here each step flips an error over and keeps ${fmt(-100 * factor, 0)} per cent of it. The fast part dies slowly, with a wobble that is not in the true solution.`
                  : 'The trapezoid rule is calm and more exact than backward Euler. Take few steps and a large k to find its weakness.'
              : factor < 0
                ? `${factor < -0.6 ? 'Calm, but only just: each' : 'Calm, but not smooth: each'} step flips an error and keeps ${fmt(-100 * factor, 0)} per cent of it. The step is ruled by the fast pull and not by the slow curve that you want to follow. That is what stiff means.`
                : 'The steps are short enough for the fast pull, and the solver is calm. Raise k, or take fewer steps, and watch the dot leave the green region.'}
        </Callout>
        <DemoNote>y′ = −k(y − cos t), y(0) = 1.8. On this equation the difference between two runs of the same solver is multiplied by one fixed number at each step. Chemistry, circuits and weather models are full of such equations. The name was used by Charles Curtiss and Joseph Hirschfelder in 1952.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
