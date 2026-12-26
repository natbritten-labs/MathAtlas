'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { apply2, pNormOf, stretchOf, type Vec } from '@/lib/functional-analysis/planes';
import { arrow, Callout, chart, clamp, fmt, Grip, INK, KeepPoint, Key, label, LabeledSlider, Legend, mapped, Pair, Panel, planeAxes, planeOf, region, SMALL, Stage } from '../shared/kit';

const HALF = 2.6;
const PRESETS: { name: string; a: Vec; b: Vec }[] = [
  { name: 'Shear', a: [1, 0], b: [1.2, 1] },
  { name: 'Turn', a: [0.8, 0.6], b: [-0.6, 0.8] },
  { name: 'Uneven', a: [1.4, -0.8], b: [0.3, 1.1] },
  { name: 'Flatten', a: [1, 0.5], b: [1, 0.5] },
];
/** t = 1⁄p runs from 0 (the max norm) to 1. */
const at = (t: number) => pNormOf(t < 1e-9 ? Infinity : 1 / t);
export function PlaneNormDemo() {
  const [a, setA] = useState<Vec>(PRESETS[2].a);
  const [b, setB] = useState<Vec>(PRESETS[2].b);
  const [t, setT] = useState(0.5);
  const norm = useMemo(() => at(t), [t]);
  const best = useMemo(() => stretchOf(norm, a, b), [norm, a, b]);
  const curve = useMemo(() => Array.from({ length: 41 }, (_, i): [number, number] => [i / 40, stretchOf(at(i / 40), a, b).value]), [a, b]);
  const image = apply2(a, b, best.at);
  const [low, high] = [Math.log(Math.max(1e-6, curve[0][1])), Math.log(Math.max(1e-6, curve[40][1]))];
  const chord = Math.exp(low + (high - low) * t);
  const top = Math.max(1, ...curve.map((c) => c[1])) * 1.15;
  const name = t < 1e-9 ? '∞' : fmt(1 / t, 2);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The unit ball and its image. Drag where the axes go" tone={INK.out}>
          <Stage
            label="The unit ball and what the matrix makes of it"
            height={(w) => Math.min(w, 340)}
            draw={(ctx, w, h) => {
              const v = planeOf(w, h, HALF);
              planeAxes(ctx, w, h, v);
              region(ctx, mapped(v, norm.edge.map((q) => [q[0] * best.value, q[1] * best.value])), null, INK.gap, 1.2, [5, 4]);
              region(ctx, mapped(v, norm.edge), INK.crowdSoft, INK.crowd, 2);
              region(ctx, mapped(v, norm.edge.map((q) => apply2(a, b, q))), INK.outSoft, INK.out, 2.2);
              arrow(ctx, v.X(0), v.Y(0), v.X(best.at[0]), v.Y(best.at[1]), INK.two, 2.6);
              arrow(ctx, v.X(0), v.Y(0), v.X(image[0]), v.Y(image[1]), INK.gap, 2.6);
            }}
            overlay={(w, h) => {
              const v = planeOf(w, h, HALF);
              const keep = (q: Vec): Vec => [clamp(q[0], -2, 2), clamp(q[1], -2, 2)];
              return ([[a, setA, 'first'], [b, setB, 'second']] as const).map(([q, set, n]) => <Grip key={n} x={v.X(q[0])} y={v.Y(q[1])} colour={INK.exact} name={`Image of the ${n} axis vector`} value={`${fmt(q[0], 2)}, ${fmt(q[1], 2)}`} onMove={(px, py) => set(keep(v.at(px, py)))} onNudge={(dx, dy) => set(keep([q[0] + 0.05 * dx, q[1] + 0.05 * dy]))} />);
            }}
          />
        </Panel>
        <Panel title="The norm of the same matrix for every p" tone={INK.gap}>
          <Stage<number>
            label="Operator norm against one over p"
            height={(w) => Math.min(w, 340)}
            pointer={{ start: (px, _y, w) => { setT(clamp(Math.round(((px - 40) / (w - 54)) * 40) / 40, 0, 1)); return 0; }, move: (px, _y, _s, w) => setT(clamp(Math.round(((px - 40) / (w - 54)) * 40) / 40, 0, 1)) }}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 1], y: [0, top], xTicks: [0, 0.5, 1], xText: (v) => (v === 0 ? 'p = ∞' : v === 1 ? 'p = 1' : 'p = 2'), yTicks: [0, 1, 2, 3].filter((v) => v < top), yName: 'norm', xName: 'position is 1 ⁄ p' });
              c.curve(Array.from({ length: 41 }, (_, i): [number, number] => [i / 40, Math.exp(low + ((high - low) * i) / 40)]), INK.old, 1.6, [5, 4]);
              c.curve(curve, INK.gap, 2.6);
              c.upright(t, INK.crowd);
              c.dot(t, best.value, INK.gap, 5);
              label(ctx, 'never above this', c.right - 6, clamp(c.Y(Math.exp(high)) - 14, 36, h), INK.old, 'right', SMALL);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.crowd}>all vectors of length 1</Key>
          <Key colour={INK.out}>their images</Key>
          <Key colour={INK.two}>the vector stretched most</Key>
          <Key colour={INK.gap}>its image, and the norm</Key>
        </Legend>
        <LabeledSlider label="p" value={1 - t} min={0} max={1} step={0.025} onValueChange={(v) => setT(1 - v)} displayValue={name} />
        <div className="flex flex-wrap gap-2">{PRESETS.map((q) => <ActionButton key={q.name} onClick={() => { setA(q.a); setB(q.b); }}>{q.name}</ActionButton>)}</div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={fmt(best.value, 3)} label={`norm of the matrix for p = ${name}`} />
          <DemoStat value={fmt(chord, 3)} label="bound from the two ends alone" />
          <DemoStat value={`${fmt(best.at[0], 2)}, ${fmt(best.at[1], 2)}`} label="where the largest stretch happens" />
        </div>
        <Callout>
          Blow the blue ball up until it just holds the teal image: the factor, {fmt(best.value, 2)}, is the norm of the matrix. It depends on which ball you use. For p = 1 and p = ∞ it can be read off the columns and rows, and between them it never rises above the dashed curve.
        </Callout>
        <DemoNote>The dashed curve joins the two ends by a straight line in the logarithm. That the norm stays below it is the Riesz–Thorin theorem, proved for whole families of function spaces with numbers allowed to be complex. For real numbers, as here, it holds from p to p too, since these norms agree for real matrices.</DemoNote>
        <KeepPoint name="First axis" x={a[0]} y={a[1]} max={3} onRestore={(x, y) => setA([x, y])} />
        <KeepPoint name="Second axis" x={b[0]} y={b[1]} max={3} onRestore={(x, y) => setB([x, y])} />
      </DemoControls>
    </DemoFrame>
  );
}
