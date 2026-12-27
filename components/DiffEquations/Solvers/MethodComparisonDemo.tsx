'use client';

import { useMemo, useState } from 'react';
import { startOrbit, SUN } from '@/lib/diff-equations/orbits';
import { adaptive, euler, march, midpoint, rk4, type Rhs, type Stepper } from '@/lib/diff-equations/solve';
import { Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, INK, Key, LabeledSlider, Legend, OptionGroup, Pair, Panel, sci, Stage, Stats, tens, type Points } from '../shared/kit';

type Id = 'euler' | 'midpoint' | 'rk4' | 'pair';
const RUNNERS: { id: Id; name: string; colour: string; asks: number; step?: Stepper; dash?: number[] }[] = [
  { id: 'euler', name: 'Euler', colour: INK.warn, asks: 1, step: euler },
  { id: 'midpoint', name: 'midpoint', colour: INK.start, asks: 2, step: midpoint },
  { id: 'rk4', name: 'Runge–Kutta 4', colour: INK.path, asks: 4, step: rk4 },
  { id: 'pair', name: 'Dormand–Prince, picks its own steps', colour: INK.other, asks: 6 },
];
interface Problem {
  name: string;
  law: string;
  f: Rhs;
  y0: number[];
  end: number;
  truth: number[];
  plane: boolean;
}
const rough: Rhs = (t, y, o) => (o[0] = -y[0] + 3 * Math.abs(Math.sin(3 * t)));
/** The rough case has corners at multiples of π/3; between them it is smooth, so the reference goes from corner to corner. */
const corners = (end: number): number[] => {
  let y: ArrayLike<number> = [0];
  for (let t = 0; t < end - 1e-9; t += Math.PI / 3) y = adaptive(rough, t, y, Math.min(end, t + Math.PI / 3), { tol: 1e-13 }).y.at(-1)!;
  return [y[0]];
};
const PROBLEMS: Record<'swing' | 'comet' | 'rough', Problem> = {
  swing: { name: 'A swing', law: 'x″ = −x, three turns', f: (_, y, o) => { o[0] = y[1]; o[1] = -y[0]; }, y0: [1, 0], end: 6 * Math.PI, truth: [1, 0], plane: false },
  comet: { name: 'A comet', law: 'an orbit of eccentricity 0.9, two turns', f: (_, y, o) => { const k = -SUN / (y[0] ** 2 + y[1] ** 2) ** 1.5; o[0] = y[2]; o[1] = y[3]; o[2] = k * y[0]; o[3] = k * y[1]; }, y0: Array.from(startOrbit(0.9)), end: 2, truth: Array.from(startOrbit(0.9)), plane: true },
  rough: { name: 'A bumpy push', law: 'y′ = −y + 3|sin 3t|', f: rough, y0: [0], end: 6, truth: corners(6), plane: false },
};
interface Run {
  calls: number;
  error: number;
  path: Points;
}
const miss = (p: Problem, y: ArrayLike<number>) => (p.plane ? Math.hypot(y[0] - p.truth[0], y[1] - p.truth[1]) : Math.abs(y[0] - p.truth[0]));
const FROM = 4;
const TO = 14;
function runs(p: Problem, id: Id): Run[] {
  const r = RUNNERS.find((q) => q.id === id)!;
  const made = (t: number[], y: Float64Array[], calls: number, whole: boolean): Run => ({ calls, error: whole ? miss(p, y.at(-1)!) : Infinity, path: y.map((v, i) => (p.plane ? [v[0], v[1]] : [t[i], v[0]]) as [number, number]) });
  if (r.step) return Array.from({ length: 2 * (TO - FROM) + 1 }, (_, i) => {
    const n = Math.max(1, Math.floor(2 ** (FROM + i / 2) / r.asks));
    const s = march(r.step!, p.f, 0, p.y0, p.end, n, 1e6);
    return made(s.t, s.y, n * r.asks, s.y.length === n + 1);
  });
  return Array.from({ length: 27 }, (_, i) => {
    const s = adaptive(p.f, 0, p.y0, p.end, { tol: 10 ** (0.5 - i / 2), first: p.end / 50 });
    return made(s.t, s.y, s.calls, s.end === 'done');
  }).filter((q) => q.calls <= 2 ** TO);
}
/** Four solvers get the same number of questions to the law. Which comes closest? */
export function MethodComparisonDemo() {
  const [which, setWhich] = useState<keyof typeof PROBLEMS>('comet');
  const [lb, setLb] = useState(9.5);
  const p = PROBLEMS[which];
  const all = useMemo(() => RUNNERS.map((r) => ({ ...r, runs: runs(p, r.id) })), [p]);
  const budget = Math.round(2 ** lb);
  // The best a solver manages without asking more often than allowed.
  const now = all.map((r) => {
    const can = r.runs.filter((q) => q.calls <= budget + 0.5);
    return { ...r, run: can.length ? can[can.length - 1] : null };
  });
  const truth = useMemo((): Points => {
    const s = adaptive(p.f, 0, p.y0, p.end, { tol: 1e-10, longest: p.end / 300 });
    return s.y.map((v, i) => (p.plane ? [v[0], v[1]] : [s.t[i], v[0]]) as [number, number]);
  }, [p]);
  const ranked = now.filter((r) => r.run && Number.isFinite(r.run.error)).sort((a, b) => a.run!.error - b.run!.error);
  const [first, second] = ranked;
  const axes = which === 'comet'
    ? { x: [-1.5, 2.3] as [number, number], y: [-1.4, 1.4] as [number, number], xTicks: [-1, 0, 1, 2], yTicks: [-1, 0, 1], xName: 'distance, Earth–Sun = 1', yName: '' }
    : which === 'swing'
      ? { x: [0, p.end] as [number, number], y: [-2.2, 2.2] as [number, number], xTicks: [0, 6, 12, 18], yTicks: [-2, -1, 0, 1, 2], xName: 'time', yName: 'x' }
      : { x: [0, p.end] as [number, number], y: [0, 3] as [number, number], xTicks: [0, 2, 4, 6], yTicks: [0, 1, 2, 3], xName: 'time', yName: 'y' };
  return (
    <DemoFrame>
      <Pair>
        <Panel title={`${p.name}: ${p.law}`}>
          <Stage
            label="The exact solution and what the four solvers make of it"
            height={(w) => clamp(w * 0.85, 290, 380)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { ...axes, left: 30, bottom: 36 });
              c.curve(truth, INK.exact, 1.6, [5, 5]);
              now.forEach((r) => {
                if (!r.run) return;
                c.curve(r.run.path, r.colour, 1.8);
                if (r.run.path.length < 70) r.run.path.forEach(([x, y]) => Math.abs(y) < 5 && Math.abs(x) < 30 && c.inside(() => c.dot(x, y, r.colour, 2)));
              });
              if (p.plane) c.dot(0, 0, INK.start, 6);
            }}
          />
        </Panel>
        <Panel title="Error at the end against the number of questions">
          <Stage
            label="Error of each solver against the number of times it asked for the rate of change, both on logarithmic scales"
            height={(w) => clamp(w * 0.85, 290, 380)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [FROM, TO], y: [-13, 2], xTicks: [4, 6, 8, 10, 12, 14], yTicks: [-12, -9, -6, -3, 0], xText: (v) => String(2 ** v), yText: (v) => tens(10 ** v), xName: 'times the law was asked', yName: 'error', left: 42, bottom: 36 });
              c.upright(lb, INK.exact, [4, 4]);
              all.forEach((r) => c.curve(r.runs.filter((q) => Number.isFinite(q.error)).map((q) => [Math.log2(q.calls), Math.log10(Math.max(1e-13, q.error))]), r.colour, 2.2));
              now.forEach((r) => r.run && Number.isFinite(r.run.error) && c.inside(() => c.dot(Math.log2(r.run!.calls), Math.log10(Math.max(1e-13, r.run!.error)), r.colour, 5)));
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          {RUNNERS.map((r) => <Key key={r.id} colour={r.colour}>{r.name}</Key>)}
          <Key colour={INK.exact} dashed>exact</Key>
        </Legend>
        <OptionGroup aria-label="Problem" options={(Object.keys(PROBLEMS) as (keyof typeof PROBLEMS)[]).map((k) => ({ value: k, label: PROBLEMS[k].name }))} value={which} onValueChange={setWhich} />
        <LabeledSlider label="Questions each solver may ask" value={lb} min={5} max={TO} step={0.5} displayValue={String(budget)} onValueChange={setLb} />
        <Stats>
          {now.map((r) => <DemoStat key={r.id} value={!r.run ? 'cannot finish' : Number.isFinite(r.run.error) ? sci(Math.max(1e-13, r.run.error)) : 'ran away'} label={`error, ${r.name.split(',')[0]}`} />)}
        </Stats>
        <Callout>
          {!first || first.run!.error > 0.3
            ? `With ${budget} questions nobody gets near the truth. Allow more.`
            : `With at most ${budget} questions, ${first.name.split(',')[0]} comes closest${second ? `, ${second.run!.error > 1.5 * first.run!.error ? `with an error ${sci(second.run!.error / Math.max(1e-13, first.run!.error))} times smaller than ${second.name.split(',')[0]}` : `just ahead of ${second.name.split(',')[0]}`}` : ''}. ${
              which === 'comet'
                ? 'The comet races past the Sun and then crawls for months. A solver that picks its own steps spends its questions where the path bends.'
                : which === 'swing'
                  ? 'On a smooth and even problem, the steepness of each line is the order of the method: halving the steps cuts Euler’s error by about 2, midpoint’s by 4 and Runge–Kutta’s by 16.'
                  : 'The push has sharp corners. There the higher orders lose their promise, and their lines run flatter and less evenly.'
            }`}
        </Callout>
        <DemoNote>A question means: one evaluation of the rate of change. Solvers with fixed steps use as many equal steps as the number allows. Below about 10<sup>−13</sup> the rounding of the computer’s own numbers takes over.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
