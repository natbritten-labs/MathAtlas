'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { GRID, shape, type Curve } from '@/lib/functional-analysis/curves';
import { catalogue, entryAt, lookUp, obeyLimit } from '@/lib/functional-analysis/crowds';
import { between, Callout, chart, clamp, fmt, INK, Key, label, LabeledSlider, layout, Legend, line, Shapes, SketchPad, SMALL, Stage, tens } from '../shared/kit';

const FINE = [0.5, 0.33, 0.25, 0.2, 0.15, 0.1];
const AXES = { x: [0, FINE.length] as const, left: 40, right: 14 };
export function CatalogueDemo() {
  const [raw, setRaw] = useState<Curve>(() => shape('mixed'));
  const [K, setK] = useState(4);
  const [e, setE] = useState(1);
  const eps = FINE[e];
  const f = useMemo(() => obeyLimit(raw, K), [raw, K]);
  const list = useMemo(() => catalogue(K, eps), [K, eps]);
  const digits = useMemo(() => FINE.map((v) => catalogue(K, v).tens), [K]);
  const entry = useMemo(() => lookUp(f, list), [f, list]);
  const miss = Math.max(...Array.from(GRID, (x, i) => Math.abs(f[i] - entryAt(entry, list, x))));
  const whole = Math.floor(list.tens);
  const count = list.tens < 6 ? Math.round(10 ** list.tens).toLocaleString('en-US') : <>{fmt(10 ** (list.tens - whole), 1)} × 10<sup>{whole}</sup></>;
  return (
    <DemoFrame>
      <SketchPad
        f={f}
        onDraw={(g) => setRaw(() => g(f))}
        name="A curve that is not too steep, and the entry of the catalogue nearest to it"
        height={(w) => clamp(w * 0.52, 240, 370)}
        axes={{ yTicks: [-1, 1] }}
        under={(ctx, c) => {
          for (let k = -Math.ceil(1 / eps); k <= Math.ceil(1 / eps); k++) line(ctx, c.left, c.Y(k * eps), c.right, c.Y(k * eps), INK.grid);
          for (let j = 0; j <= list.posts; j++) line(ctx, c.X(j / list.posts), c.top, c.X(j / list.posts), c.bottom, INK.grid);
          const near = GRID.map((x) => entryAt(entry, list, x));
          between(ctx, c, near.map((v) => v + eps), near.map((v) => v - eps), INK.outSoft);
        }}
        over={(_, c) => {
          c.curve(entry.map((v, j): [number, number] => [j / list.posts, v * eps]), INK.out, 2.2);
          entry.forEach((v, j) => c.dot(j / list.posts, v * eps, INK.out, 3.6));
        }}
      />
      <Stage<number>
        label={`Size of the catalogue for each accuracy: ${FINE.map((v, i) => `for ${v}, about ten to the ${fmt(digits[i], 1)}`).join('; ')}`}
        height={() => 170}
        pointer={{ start: (px, _y, w, h) => { setE(clamp(Math.floor(layout(w, h, { ...AXES, y: [0, 1] }).atX(px)), 0, FINE.length - 1)); return 0; }, move: () => {} }}
        draw={(ctx, w, h) => {
          const top = Math.max(...digits) * 1.2;
          const c = chart(ctx, w, h, { ...AXES, y: [0, top], yTicks: [], yName: 'curves in the catalogue, in powers of ten. Touch a bar', xName: 'ε, the accuracy wanted' });
          digits.forEach((v, i) => {
            c.bar(i + 0.15, i + 0.85, v, i === e ? INK.out : INK.old);
            const n = Math.floor(v);
            label(ctx, v < 4 ? Math.round(10 ** v).toLocaleString('en-US') : tens(10 ** n), c.X(i + 0.5), c.Y(v) - 9, i === e ? INK.out : INK.dim, 'center', SMALL);
            label(ctx, String(FINE[i]), c.X(i + 0.5), c.bottom + 11, INK.dim, 'center', SMALL);
          });
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>your curve</Key>
          <Key colour={INK.out}>its entry in the catalogue, with a margin of ε</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Steepest slope allowed" value={K} min={1} max={12} onValueChange={setK} />
          <LabeledSlider label="ε, the accuracy wanted" value={e} min={0} max={FINE.length - 1} onValueChange={setE} displayValue={eps} />
        </div>
        <Shapes onPick={(g) => setRaw(g)} only={['mixed', 'hill', 'step', 'saw']} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count} label="curves in the catalogue" />
          <DemoStat value={fmt(miss, 3)} label={`farthest yours strays from its entry (never above ${eps})`} />
        </div>
        <Callout>
          Whatever curve you draw, some entry of this finite list stays within {eps} of it all the way along. Finitely many curves are enough for infinitely many. That works because the slope is limited to {K}: allow any slope, and no finite list will do.
        </Callout>
        <DemoNote>A curve that would be too steep is flattened to slope {K} at most as you draw. Entries are broken lines over posts 1⁄{list.posts} apart, whose heights are multiples of ε and change by at most one step from post to post. The same count for every ε is the idea behind the theorem of Arzelà and Ascoli.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
