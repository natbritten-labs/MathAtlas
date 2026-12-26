'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { mix, shape, size, type Curve, type Measure } from '@/lib/functional-analysis/curves';
import { between, Callout, fmt, INK, Key, label, Legend, line, pointsOf, Shapes, SketchPad, SMALL, Stage, strip } from '../shared/kit';

const WAYS: { id: Measure; name: string; says: string; top: number }[] = [
  { id: 'sup', name: 'Largest gap', says: 'the widest gap anywhere', top: 2 },
  { id: 'one', name: 'Area between', says: 'the area between the curves', top: 1.2 },
  { id: 'two', name: 'Typical gap', says: 'the root of the average squared gap', top: 1.4 },
  { id: 'slope', name: 'Gap and slope', says: 'the typical gap, with slopes counted too', top: 20 },
];
const TASKS = {
  free: { name: 'Just draw', text: '', done: () => false },
  spike: { name: 'Small area, large gap', text: 'Get the largest gap above 0.8 while the area between stays under 0.05.', done: (d: Record<Measure, number>) => d.sup > 0.8 && d.one < 0.05 },
  hug: { name: 'Close, but not in slope', text: 'Keep every gap under 0.25 and still push “gap and slope” above 5.', done: (d: Record<Measure, number>) => d.sup < 0.25 && d.slope > 5 },
  close: { name: 'Close in every way', text: 'Bring all four under 0.6.', done: (d: Record<Measure, number>) => Math.max(d.sup, d.one, d.two, d.slope) < 0.6 },
} as const;
export function NearAndFarDemo() {
  const target = useMemo(() => shape('mixed'), []);
  const [f, setF] = useState<Curve>(() => shape('tent').map((v) => v * 0.7));
  const [task, setTask] = useState<keyof typeof TASKS>('spike');
  const gap = useMemo(() => mix(1, f, -1, target), [f, target]);
  const d = useMemo(() => Object.fromEntries(WAYS.map((w) => [w.id, size(gap, w.id)])) as Record<Measure, number>, [gap]);
  const at = gap.reduce((best, v, i) => (Math.abs(v) > Math.abs(gap[best]) ? i : best), 0);
  const won = TASKS[task].done(d);
  return (
    <DemoFrame>
      <SketchPad
        f={f}
        onDraw={setF}
        name="Your function and a yellow target"
        under={(ctx, c) => {
          between(ctx, c, f, target, INK.gapSoft);
          c.curve(pointsOf(target), INK.two, 2.4);
        }}
        over={(ctx, c) => line(ctx, c.X((at + 0.5) / f.length), c.Y(f[at]), c.X((at + 0.5) / f.length), c.Y(target[at]), INK.gap, 2.5)}
      />
      <Stage
        label="Four distances between the two functions"
        height={() => 132}
        draw={(ctx, w) => {
          const left = w < 480 ? 104 : 130;
          WAYS.forEach((q, i) => {
            const y = 14 + i * 30;
            label(ctx, q.name, 10, y + 7, INK.text, 'left');
            strip(ctx, left, y, w - left - 60, 14, Math.log1p((20 * d[q.id]) / q.top) / Math.log(21), INK.gap);
            label(ctx, fmt(d[q.id], 2), w - 10, y + 7, INK.gap, 'right', SMALL);
          });
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>yours: draw it</Key>
          <Key colour={INK.two}>the target</Key>
          <Key colour={INK.gap}>the gap between them</Key>
        </Legend>
        <Shapes onPick={(g) => setF(g)}>
          <span className="text-xs text-muted-foreground">or</span>
          <button type="button" className="text-xs text-module hover:underline" onClick={() => setF(target.slice())}>copy the target</button>
        </Shapes>
        <OptionGroup aria-label="Something to try" value={task} onValueChange={setTask} options={(Object.keys(TASKS) as (keyof typeof TASKS)[]).map((k) => ({ value: k, label: TASKS[k].name }))} />
        <Callout tone={won ? 'teal' : undefined}>
          {task === 'free' ? (
            <>Each bar is a distance between the same two functions: {WAYS.map((q) => `${q.says} (${fmt(d[q.id], 2)})`).join('; ')}. They needn’t agree on what is near.</>
          ) : won ? (
            <>Done. {task === 'close' ? 'Two functions can only be close in all four ways if one really does follow the other, slopes and all.' : 'The same two functions are near by one measure and far by another. Before anyone can say “close”, they have to say how they measure.'}</>
          ) : (
            <>{TASKS[task].text} Now: largest gap {fmt(d.sup, 2)}, area {fmt(d.one, 3)}, with slopes {fmt(d.slope, 2)}.</>
          )}
        </Callout>
        <DemoNote>Both functions are kept as 128 numbers, one for each narrow strip, and joined up for the picture. The slope is taken between neighbouring strips, so a jump counts as a very steep climb here; for a true jump the last distance has no finite value. Bars run on a stretched scale so that small distances show.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
