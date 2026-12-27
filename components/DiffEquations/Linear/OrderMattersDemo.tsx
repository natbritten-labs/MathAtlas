'use client';

import { useState } from 'react';
import { apply2, expm2, times2, type M2 } from '@/lib/diff-equations/plane';
import { Callout, chart, clamp, DemoControls, DemoFrame, DemoNote, DemoStat, fmt, INK, Key, label, LabeledSlider, Legend, line, OptionGroup, Pair, Panel, polyline, sci, SMALL, Stage, Stats, type Points } from '../shared/kit';

type Name = 'turn' | 'shear' | 'grow' | 'flat';
const MOVES: Record<Name, { name: string; m: M2 }> = {
  turn: { name: 'turn', m: [0, -1.2, 1.2, 0] },
  shear: { name: 'shear', m: [0, 1.3, 0, 0] },
  flat: { name: 'press flat', m: [0.6, 0, 0, -0.6] },
  grow: { name: 'grow evenly', m: [0.35, 0, 0, 0.35] },
};
const F: [number, number][] = [[0, 0], [0, 1.5], [1, 1.5], [1, 1.2], [0.32, 1.2], [0.32, 0.9], [0.8, 0.9], [0.8, 0.6], [0.32, 0.6], [0.32, 0], [0, 0]];
const sum = (a: M2, b: M2): M2 => [a[0] + b[0], a[1] + b[1], a[2] + b[2], a[3] + b[3]];
const power = (m: M2, n: number): M2 => {
  let out: M2 = [1, 0, 0, 1];
  for (let i = 0; i < n; i++) out = times2(m, out);
  return out;
};
const off = (a: M2, b: M2) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
/** Two laws one after the other, both at once, and in many thin turns: when the order of e^A and e^B matters. */
export function OrderMattersDemo() {
  const [one, setOne] = useState<Name>('turn');
  const [two, setTwo] = useState<Name>('shear');
  const [n, setN] = useState(1);
  const [A, B] = [MOVES[one].m, MOVES[two].m];
  const both = expm2(sum(A, B));
  const slice = (k: number) => power(times2(expm2(B, 1 / k), expm2(A, 1 / k)), k);
  const cut = slice(n);
  const other = power(times2(expm2(A, 1 / n), expm2(B, 1 / n)), n);
  const miss = off(cut, both);
  const same = off(times2(A, B), times2(B, A)) < 1e-12;
  const errors = Array.from({ length: 64 }, (_, i) => [i + 1, Math.max(1e-6, off(slice(i + 1), both))] as const) as Points;
  // The way there, slice by slice: A for a while, then B, and again.
  const way: [number, number][] = [[1, 1.5]];
  let p: readonly [number, number] = [1, 1.5];
  for (let i = 0; i < n; i++) for (const m of [A, B]) {
    const from = p;
    for (let s = 1; s <= 6; s++) way.push((p = apply2(expm2(m, s / (6 * n)), from[0], from[1])) as [number, number]);
  }
  const smooth = Array.from({ length: 60 }, (_, i) => apply2(expm2(sum(A, B), i / 59), 1, 1.5));
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The letter F, moved by both laws for one unit of time each">
          <Stage
            label="A letter F at the start, after the two laws in turns, and after both at once"
            height={(w) => clamp(w * 0.95, 300, 420)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [-3.2, 3.2], y: [-2.4, 3.6], xTicks: [-2, 0, 2], yTicks: [-2, 0, 2], left: 24, right: 8, top: 8, bottom: 22 });
              const draw = (m: M2, colour: string, fill: string | null, dash: number[] = [], width = 2.4) => c.inside(() => {
                const pts = F.map(([x, y]) => {
                  const [u, v] = apply2(m, x, y);
                  return [c.X(u), c.Y(v)] as [number, number];
                });
                if (fill) {
                  ctx.fillStyle = fill;
                  ctx.beginPath();
                  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
                  ctx.fill();
                }
                polyline(ctx, pts, colour, width, dash);
              });
              draw([1, 0, 0, 1], INK.start, null, [4, 4], 1.5);
              draw(other, INK.other, INK.otherSoft);
              draw(cut, INK.path, INK.pathSoft);
              draw(both, INK.exact, null, [6, 5], 2);
              c.curve(smooth, INK.exact, 1.2, [3, 4]);
              c.curve(way, INK.path, 1.6);
            }}
          />
        </Panel>
        <Panel title="How far taking turns is from doing both at once">
          <Stage
            label="Difference against number of slices, on logarithmic scales"
            height={(w) => clamp(w * 0.95, 260, 420)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [1, 64], y: [1e-3, 3], logX: true, logY: true, xTicks: [1, 2, 4, 8, 16, 32, 64], yTicks: [0.001, 0.01, 0.1, 1], xName: 'number of slices', yName: 'largest difference between the matrices' });
              if (same) {
                label(ctx, 'no difference at all', (c.left + c.right) / 2, (c.top + c.bottom) / 2, INK.good, 'center');
                return;
              }
              line(ctx, c.X(1), c.Y(errors[63][1] * 64), c.X(64), c.Y(errors[63][1]), INK.exact, 1.4, [6, 5]);
              label(ctx, 'half the slices, twice the error', c.right - 6, c.top + 12, INK.dim, 'right', SMALL);
              c.curve(errors, INK.path, 2.4);
              c.dot(n, miss, INK.start, 6);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.start} dashed>start</Key>
          <Key colour={INK.path}>first A, then B{n > 1 ? `, in ${n} slices` : ''}</Key>
          <Key colour={INK.other}>first B, then A{n > 1 ? `, in ${n} slices` : ''}</Key>
          <Key colour={INK.exact} dashed>both at once</Key>
        </Legend>
        <div className="space-y-2">
          <OptionGroup aria-label="Law A" options={(Object.keys(MOVES) as Name[]).map((k) => ({ value: k, label: `A: ${MOVES[k].name}` }))} value={one} onValueChange={setOne} />
          <OptionGroup aria-label="Law B" options={(Object.keys(MOVES) as Name[]).map((k) => ({ value: k, label: `B: ${MOVES[k].name}` }))} value={two} onValueChange={setTwo} />
        </div>
        <LabeledSlider label="Cut the unit of time into this many slices, and take turns in each" value={n} min={1} max={64} step={1} onValueChange={setN} />
        <Stats>
          <DemoStat value={same ? '0' : sci(miss, 2)} label="turns against both at once" />
          <DemoStat value={same ? '0' : sci(off(cut, other), 2)} label="A first against B first" />
        </Stats>
        <Callout>
          {one === two
            ? 'A law and itself: doing it twice is doing it for twice as long. Choose two different laws.'
            : same
              ? `“${MOVES[one].name}” and “${MOVES[two].name}” do not mind the order: AB = BA. Then, and here only then, e^A times e^B equals e^(A+B).`
              : n === 1
                ? `First ${MOVES[one].name}, then ${MOVES[two].name}, lands somewhere else than the other way round, and neither lands where both at once would. Now cut the time into slices.`
                : `With ${n} slices the ${n > 12 ? 'three letters nearly coincide' : 'letters draw together'}. The error is about ${fmt(miss * n, 2)} divided by the number of slices. In the limit, taking turns is the same as doing both at once.`}
        </Callout>
        <DemoNote>Sophus Lie knew this limit for matrices, and Hale Trotter proved a far-reaching version in 1959. Weather models and quantum computers use it: they follow one part of a law at a time, in thin slices.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
