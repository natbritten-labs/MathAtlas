'use client';

import { useMemo, useState } from 'react';
import { step2 } from '@/lib/diff-equations/plane';
import { freeMotion } from '@/lib/diff-equations/shake';
import { ActionButton, Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, Grip, INK, KeepPair, Key, LabeledSlider, layout, Legend, line, OptionGroup, Pair, Panel, Stage, Stats, type Axes, type Points } from '../shared/kit';

const T = 14;
const HH = 0.02;
const AXES: Axes = { x: [-3, 3], y: [-3, 3], xTicks: [-2, 0, 2], yTicks: [-2, 0, 2], xName: 'starting position', yName: 'starting speed', left: 28, bottom: 36 };
/** Two solutions of a linear law and every mixture of them; for a pendulum the mixture goes wrong. */
export function TwoSolutionsDemo() {
  const [law, setLaw] = useState<'spring' | 'pendulum'>('spring');
  const [a, setA] = useState(0.08);
  const [mix, setMix] = useState<[number, number]>([1.6, 1.2]);
  const solve = useMemo(() => (y0: number, v0: number): Points => {
    if (law === 'spring') return Array.from({ length: T / HH / 4 + 1 }, (_, i) => [4 * i * HH, freeMotion(a, 1, y0, v0, 4 * i * HH)[0]] as const);
    const out: [number, number][] = [[0, y0]];
    let [y, v] = [y0, v0];
    for (let i = 1; i <= T / HH; i++) {
      [y, v] = step2((p, q) => [q, -Math.sin(p) - 2 * a * q], y, v, HH);
      if (i % 4 === 0) out.push([i * HH, y]);
    }
    return out;
  }, [law, a]);
  const [one, two] = useMemo(() => [solve(1, 0), solve(0, 1)], [solve]);
  const [c1, c2] = mix;
  const sum = useMemo((): Points => one.map(([t, v], i) => [t, c1 * v + c2 * two[i][1]] as const), [one, two, c1, c2]);
  const truth = useMemo(() => solve(c1, c2), [solve, c1, c2]);
  const off = Math.max(...sum.map(([, v], i) => Math.abs(v - truth[i][1])));
  const top = Math.max(2.4, Math.ceil(Math.max(...truth.map((p) => Math.abs(p[1])), ...sum.map((p) => Math.abs(p[1]))) * 1.05));
  const set = (x: number, y: number) => setMix([clamp(x, -3, 3), clamp(y, -3, 3)]);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="Choose any start">
          <Stage
            label="Plane of starting positions and speeds"
            height={(w) => clamp(w * 0.85, 290, 370)}
            pointer={{ start: (px, py, w, h) => { const p = layout(w, h, AXES); set(p.atX(px), p.atY(py)); return {}; }, move: (px, py, _s, w, h) => { const p = layout(w, h, AXES); set(p.atX(px), p.atY(py)); } }}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, AXES);
              c.level(0, INK.axis, []);
              c.upright(0, INK.axis, []);
              c.inside(() => {
                line(ctx, c.X(0), c.Y(0), c.X(c1), c.Y(0), INK.start, 4);
                line(ctx, c.X(c1), c.Y(0), c.X(c1), c.Y(c2), INK.other, 4);
              });
              c.dot(1, 0, INK.start, 5);
              c.dot(0, 1, INK.other, 5);
            }}
            overlay={(w, h) => {
              const p = layout(w, h, AXES);
              return <Grip x={p.X(c1)} y={p.Y(c2)} colour={INK.path} name="Start" value={`position ${fmt(c1, 2)}, speed ${fmt(c2, 2)}`} onMove={(x, y) => set(p.atX(x), p.atY(y))} onNudge={(x, y) => set(c1 + 0.1 * x, c2 + 0.1 * y)} />;
            }}
          />
        </Panel>
        <Panel title="The two basic solutions, and their mixture">
          <Stage
            label="Two basic solutions, their mixture and the true solution"
            height={(w) => clamp(w * 0.85, 290, 370)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, T], y: [-top, top], xTicks: [0, 4, 8, 12], yTicks: [-Math.floor(top), 0, Math.floor(top)], xName: 'time', yName: law === 'spring' ? 'position' : 'angle, in radians', left: 28, bottom: 36 });
              c.level(0, INK.axis, []);
              c.curve(one, INK.start, 1.5);
              c.curve(two, INK.other, 1.5);
              c.curve(sum, INK.path, 3.4);
              c.curve(truth, INK.exact, 1.8, [6, 5]);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.start}>u, from position 1 at rest</Key>
          <Key colour={INK.other}>v, from the middle with speed 1</Key>
          <Key colour={INK.path}>the mixture</Key>
          <Key colour={INK.exact} dashed>true solution from your start</Key>
        </Legend>
        <OptionGroup aria-label="Law" options={[{ value: 'spring', label: 'A spring (linear)' }, { value: 'pendulum', label: 'A pendulum (not linear)' }]} value={law} onValueChange={setLaw} />
        <KeepPair name="start" x={[-3, 3]} y={[-3, 3]} value={mix} onRestore={setMix} />
        <LabeledSlider label="Friction" value={a} min={0} max={0.6} step={0.02} displayValue={fmt(a, 2)} onValueChange={setA} />
        <ActionButton onClick={() => setMix([0.2, 0.15])}>A tiny swing</ActionButton>
        <Stats>
          <DemoStat value={`${fmt(c1, 1)}u ${c2 < 0 ? '−' : '+'} ${fmt(Math.abs(c2), 1)}v`} label="the mixture" />
          <DemoStat value={law === 'spring' ? '0' : fmt(off, 3)} label="largest gap to the true solution" alarming={law === 'pendulum' && off > 0.2} />
        </Stats>
        <Callout>
          {law === 'spring'
            ? 'Every start is so much of the first and so much of the second, and the solution is the same mixture of u and v. Two solutions know all the others. That is what linear means, and it holds for every start in the plane.'
            : off < 0.05
              ? 'For such a small swing the sine of the angle is nearly the angle itself. The pendulum is almost linear, and the mixture is hard to tell from the truth.'
              : `The pull on a pendulum is not proportional to its angle. The mixture misses the true motion by up to ${fmt(off, 2)}. Knowing two solutions, or a hundred, does not give you the next one.`}
        </Callout>
        <DemoNote>Spring: x″ + 2a x′ + x = 0. Pendulum: θ″ + 2a θ′ + sin θ = 0, solved in small steps. An angle beyond π means that it went over the top.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
