'use client';

import { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { inner, shape, type Curve } from '@/lib/functional-analysis/curves';
import { OBSERVABLES, portion, upTo, type ObservableId } from '@/lib/functional-analysis/calculus';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, pointsOf, Shapes, SketchPad, Stage } from '../shared/kit';

const IDS = Object.keys(OBSERVABLES) as ObservableId[];
const SAYS: Record<ObservableId, string> = {
  string: 'The curve climbs in jumps only, one at each eigenvalue, as high as the square of f’s coordinate there. This is the picture for a matrix or a compact operator.',
  place: 'The curve climbs without a single jump. Multiplication by x has no eigenvalues at all, and yet it has its spectrum, spread evenly from 0 to 1.',
  terrace: 'Smooth climbs with one great jump between them. The jump stands at 0.5, where the terrace is level and an eigenvalue sits.',
};
export function StaircaseDemo() {
  const [id, setId] = useState<ObservableId>('terrace');
  const [f, setF] = useState<Curve>(() => shape('mixed'));
  const [share, setShare] = useState(0.55);
  const { range, unit } = OBSERVABLES[id];
  const level = range[0] + share * (range[1] - range[0]);
  const part = useMemo(() => upTo(id, f, level), [id, f, level]);
  const whole = inner(f, f);
  const steps = useMemo(() => Array.from({ length: 261 }, (_, i): [number, number] => { const v = (i / 260) * range[1]; return [v, whole ? portion(id, f, v) / whole : 0]; }), [id, f, range, whole]);
  const now = whole ? portion(id, f, level) / whole : 0;
  // The mean value of the operator: the sum of λ times each rise.
  const mean = steps.slice(1).reduce((s, [v, y], i) => s + (y - steps[i][1]) * (id === 'string' ? (Math.round(v - 0.05) * Math.PI) ** 2 : v - range[1] / 520), 0);
  const jump = steps.slice(1).reduce((m, [, y], i) => Math.max(m, y - steps[i][1]), 0);
  // How much of f sits on the level stretch itself.
  const onTerrace = whole ? (portion('terrace', f, 0.5 + 1e-6) - portion('terrace', f, 0.5 - 1e-6)) / whole : 0;
  const pick = (px: number, w: number) => setShare(clamp((px - 40) / (w - 54), 0, 1));
  return (
    <DemoFrame>
      <SketchPad f={f} onDraw={setF} name="f and its part up to the level" height={(w) => clamp(w * 0.4, 190, 270)} over={(_, c) => c.curve(pointsOf(part), INK.out, 2.6)} />
      <Stage<number>
        label="Share of f that lies at or below each level"
        height={(w) => clamp(w * 0.42, 210, 290)}
        pointer={{ start: (px, _y, w) => { pick(px, w); return 0; }, move: (px, _y, _s, w) => pick(px, w) }}
        draw={(ctx, w, h) => {
          const c = chart(ctx, w, h, { x: range, y: [0, 1.08], xTicks: id === 'string' ? [0, 5, 10, 15, 20, 25] : [0, 0.25, 0.5, 0.75, 1], yTicks: [0, 0.5, 1], yName: 'share of f at or below λ. Drag across', xName: unit });
          // Draw rises as uprights: a staircase, or a slope when the rises are small.
          const pts: [number, number][] = [];
          steps.forEach(([v, y], i) => { if (i) pts.push([v, steps[i - 1][1]]); pts.push([v, y]); });
          c.curve(pts, INK.two, 2.6);
          c.upright(level, INK.out, [], 1.6);
          c.dot(level, now, INK.out, 5.5);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>f: draw it</Key>
          <Key colour={INK.out}>E(λ) f, the part of f at or below λ</Key>
          <Key colour={INK.two}>its share of the squared length</Key>
        </Legend>
        <OptionGroup aria-label="Operator" value={id} onValueChange={setId} options={IDS.map((k) => ({ value: k, label: OBSERVABLES[k].name }))} />
        <LabeledSlider label="Level λ" value={share} min={0} max={1} step={0.005} onValueChange={setShare} displayValue={id === 'string' ? `√λ ⁄ π = ${fmt(level, 1)}` : fmt(level, 2)} />
        <Shapes onPick={(g) => setF(g)} only={['mixed', 'hill', 'step', 'wave']} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${fmt(100 * now, 1)}%`} label="of f lies at or below λ" />
          <DemoStat value={whole ? `${fmt(100 * jump, 1)}%` : '—'} label="largest single rise shown" />
          <DemoStat value={whole ? fmt(mean, 2) : '—'} label={`average of the operator in f${id === 'string' ? ', tones to 26' : ''}`} />
        </div>
        <Callout>{whole ? (id === 'terrace' && onTerrace < 0.05 ? 'Your f is almost 0 where the terrace is level, so the jump at 0.5 has all but gone. The eigenvalue is still there, but f has next to nothing in it. Draw something in the middle and the jump comes back.' : SAYS[id]) : 'f is 0, so there is nothing to share out. Draw something.'}</Callout>
        <DemoNote>For each level, E(λ) is a projection: doing it twice changes nothing. Knowing all of them is knowing the operator, since it is the sum of λ times each small rise of E. On 128 samples the smooth climbs are really made of tiny steps.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
