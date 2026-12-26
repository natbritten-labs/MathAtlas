'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { GRID, shape, type Curve } from '@/lib/functional-analysis/curves';
import { catalogue, entryAt, lookUp, obeyLimit } from '@/lib/functional-analysis/crowds';
import { between, Callout, clamp, fmt, INK, Key, LabeledSlider, Legend, line, Shapes, SketchPad } from '../shared/kit';

const FINE = [0.5, 0.33, 0.25, 0.2, 0.15, 0.1];
export function CatalogueDemo() {
  const [raw, setRaw] = useState<Curve>(() => shape('mixed'));
  const [K, setK] = useState(4);
  const [e, setE] = useState(1);
  const eps = FINE[e];
  const f = useMemo(() => obeyLimit(raw, K), [raw, K]);
  const list = useMemo(() => catalogue(K, eps), [K, eps]);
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
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={count} label="curves in the catalogue" />
          <DemoStat value={fmt(miss, 3)} label={`farthest yours strays from its entry (never above ${eps})`} />
          <DemoStat value={entry.slice(1).map((v, j) => (v > entry[j] ? '↗' : v < entry[j] ? '↘' : '→')).join('')} label="its entry, read out" className="min-w-0" />
        </div>
        <Callout>
          Whatever curve you draw, some entry of this finite list stays within {eps} of it all the way along. Finitely many curves are enough for infinitely many. That works because the slope is limited to {K}: allow any slope, and no finite list will do.
        </Callout>
        <DemoNote>A curve that would be too steep is flattened to slope {K} at most as you draw. Entries are broken lines over posts 1⁄{list.posts} apart, whose heights are multiples of ε and change by at most one step from post to post. The same count for every ε is the idea behind the theorem of Arzelà and Ascoli.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
