'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { shape, type Curve } from '@/lib/functional-analysis/curves';
import { ESCAPES, probe, type EscapeId } from '@/lib/functional-analysis/spaces';
import { between, Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Shapes, SketchPad, Stage, trace } from '../shared/kit';

const IDS = Object.keys(ESCAPES) as EscapeId[];
const MOST: Record<EscapeId, number> = { ripple: 40, narrow: 9, slide: 11 };
const SAYS: Record<EscapeId, string> = {
  ripple: 'its ups and downs cancel against anything that changes slowly',
  narrow: 'it grows taller, but over so short a stretch that an average hardly notices',
  slide: 'it moves off to where the probe has nothing left (yours ends at 12, and any probe of finite length fades out somewhere)',
};
export function ProbesDemo() {
  const [id, setId] = useState<EscapeId>('ripple');
  const [raw, setN] = useState(5);
  const [g, setG] = useState<Curve>(() => shape('mixed'));
  const n = Math.min(raw, MOST[id]);
  const values = useMemo(() => Array.from({ length: MOST[id] }, (_, i) => probe(id, i + 1, g)), [id, g]);
  const wide = id === 'slide' ? 12 : 1;
  const top = Math.max(0.5, ...values.map(Math.abs)) * 1.15;
  const reach = id === 'narrow' ? 34 : 2;
  return (
    <DemoFrame>
      <Stage
        label={`Function number ${n} of the sequence, always of length 1`}
        height={(w) => clamp(w * 0.32, 170, 220)}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, wide], y: id === 'narrow' ? [0, reach] : [-reach, reach], xTicks: id === 'slide' ? [0, 3, 6, 9, 12] : [0, 0.5, 1], yTicks: id === 'narrow' ? [0, 10, 20, 30] : [-1, 0, 1], yName: `function ${n}: length 1`, left: 34, bottom: 30 });
          if (id === 'narrow') {
            const [a, b, t] = [2 ** -n / 2, 2 ** -n, Math.sqrt(2 ** (n + 1))];
            c.curve([[0, 0], [a, 0], [a, t], [b, t], [b, 0], [1, 0]], INK.one, 2.4);
          } else c.curve(trace((x) => ESCAPES[id].at(n, x), 0, wide, 1200), INK.one, 2);
        }}
      />
      <SketchPad f={g} onDraw={setG} colour={INK.aid} name="The probe" axes={{ yName: `the probe. Draw it${id === 'slide' ? ' (stretched over 0 to 12)' : ''}`, xTicks: [0, 0.5, 1], xText: (v) => String(v * wide) }} height={(w) => clamp(w * 0.32, 170, 220)} under={(ctx, c) => between(ctx, c, g, 0, INK.aidSoft)} />
      <Stage
        label="What the probe reads for each function of the sequence"
        height={() => 180}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: [0, MOST[id]], y: [-top, top], yTicks: [0], xTicks: [1, Math.round(MOST[id] / 2), MOST[id]].map((v) => v - 0.5), xText: (v) => String(v + 0.5), yName: 'the probe reads ∫ function × probe', xName: 'number of the function' });
          values.forEach((v, i) => {
            c.curve([[i + 0.5, 0], [i + 0.5, v]], i + 1 === n ? INK.out : INK.old, i + 1 === n ? 5 : 3);
            c.dot(i + 0.5, v, i + 1 === n ? INK.out : INK.old, i + 1 === n ? 5 : 3);
          });
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>the function</Key>
          <Key colour={INK.aid}>the probe</Key>
          <Key colour={INK.out}>the reading</Key>
        </Legend>
        <OptionGroup aria-label="Way to go away" value={id} onValueChange={setId} options={IDS.map((k) => ({ value: k, label: ESCAPES[k].name }))} />
        <LabeledSlider label="Number of the function" value={n} min={1} max={MOST[id]} onValueChange={setN} />
        <Shapes onPick={(f) => setG(f)} only={['mixed', 'hill', 'step', 'saw']} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value="1.00" label="length of every function in the sequence" />
          <DemoStat value={fmt(values[n - 1], 3)} label="reading of the probe now" />
          <DemoStat value={fmt(values[MOST[id] - 1], 3)} label="reading at the last one shown" />
        </div>
        <Callout>
          The functions never get shorter, and never near one another. Yet whatever probe you draw, its reading goes to 0 in the end, because {SAYS[id]}. In that sense the sequence goes to 0: weakly, seen through every probe, but not in length.
        </Callout>
        <DemoNote>A probe with many wiggles of its own can answer strongly for a while; it takes longer then, but the sum of the squares of its readings can’t exceed its own squared length, so they must die away. The integrals use 4,096 samples.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
