'use client';

import { useDeferredValue, useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { withMath } from '@/components/shared/MathText';
import { measuredGap, melnikovGap } from '@/lib/chaos/tangle';
import { Callout, chart, clamp, fmt, INK, Key, LabeledSlider, Legend, Pair, Panel, sci, Stage, tens, trace } from '../shared/kit';

const BEATS = [1, 10] as const;
/** The gap between the two curves, which every power series says is zero. */
export function SmallMistakeDemo() {
  const [beat, setBeat] = useState(3);
  const [push, setPush] = useState(0.02);
  const slowBeat = useDeferredValue(beat);
  const slowPush = useDeferredValue(push);
  const seen = useMemo(() => measuredGap(slowPush, slowBeat, 0), [slowPush, slowBeat]);
  const wave = useMemo(() => [0, 1 / 6, 1 / 3, 0.62, 5 / 6].map((t): [number, number] => [t, t === 0 ? seen : measuredGap(slowPush, slowBeat, 2 * Math.PI * t)]), [slowPush, slowBeat, seen]);
  const theory = melnikovGap(push, beat);
  return (
    <DemoFrame>
      <Pair>
        <Panel title="The widest gap, for faster and faster shaking">
          <Stage
            label="Gap between the curves against the pace of the shaking, on a logarithmic scale"
            height={(w) => clamp(w * 0.8, 260, 350)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: BEATS, y: [1e-10, 1], logY: true, xTicks: [1, 2, 4, 6, 8, 10], yTicks: [1e-10, 1e-8, 1e-6, 1e-4, 1e-2, 1], yText: tens, xName: 'shakes during one small swing', yName: 'gap in speed', left: 48 });
              c.curve(trace((b) => melnikovGap(push, b), ...BEATS), INK.theory, 1.8, [5, 4]);
              c.level(1e-3, INK.limit, [2, 4]);
              c.dot(slowBeat, Math.abs(seen), INK.one, 6.5);
            }}
          />
        </Panel>
        <Panel title={withMath(`The gap round one shake, made ${sci(1 / theory, 0)} times larger`)}>
          <Stage
            label="Gap between the curves at different moments of the shaking"
            height={(w) => clamp(w * 0.8, 260, 350)}
            draw={(ctx, w, h) => {
              const c = chart(ctx, w, h, { x: [0, 1], y: [-1.35, 1.35], xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [0], yText: () => '0', xText: (v) => ['0', '¼', '½', '¾', '1'][Math.round(4 * v)], xName: 'moment, as a part of one shake', yName: 'speed out − speed in', left: 26 });
              c.inside(() => {
                ctx.fillStyle = INK.oneSoft;
                ctx.beginPath();
                ctx.moveTo(c.X(0), c.Y(0));
                for (let i = 0; i <= 100; i++) ctx.lineTo(c.X(i / 100), c.Y(Math.cos((2 * Math.PI * i) / 100)));
                ctx.lineTo(c.X(1), c.Y(0));
                ctx.fill();
              });
              c.level(0, INK.crowd, [], 2);
              c.curve(trace((t) => Math.cos(2 * Math.PI * t), 0, 1), INK.theory, 1.8, [5, 4]);
              const unit = melnikovGap(slowPush, slowBeat);
              for (const [t, g] of [...wave, [1, seen] as [number, number]]) c.dot(t, g / unit, INK.one, 5.5);
            }}
          />
        </Panel>
      </Pair>
      <DemoControls>
        <Legend>
          <Key colour={INK.one} dot>measured from the exact equations</Key>
          <Key colour={INK.theory} dashed>formula</Key>
          <Key colour={INK.crowd}>the other curve; what a power series says</Key>
          <Key colour={INK.limit} dashed>a thousandth</Key>
        </Legend>
        <LabeledSlider label="Pace of the shaking" value={beat} min={BEATS[0]} max={BEATS[1]} step={0.5} displayValue={fmt(beat, 1)} onValueChange={setBeat} />
        <LabeledSlider label="Strength of the shaking" value={push} min={0.005} max={0.03} step={0.005} displayValue={fmt(push, 3)} onValueChange={setPush} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={withMath(sci(Math.abs(seen), 3))} label="gap, measured" />
          <DemoStat value={withMath(sci(theory, 3))} label="gap, by the formula" />
        </div>
        <Callout>
          {theory > 1e-3
            ? 'The shaking is slow, and the gap is plain to see. The two curves cross wherever it changes sign, and that means a tangle.'
            : theory > 1e-6
              ? 'The gap is below a thousandth now. A drawing would show one curve. Each step up in the pace divides it by about five, no matter how small it is already.'
              : `The gap is ${sci(theory, 0)}, and still it is not zero. A series in powers of a small number gives 0 for it, term after term, for ever. So one can calculate correctly for years and conclude that the curves close up.`}
        </Callout>
        <DemoNote>A pendulum shaken by a small force push · cos(beat · t). Both curves are followed with a step so small that the two numbers agree to about five digits. For Poincaré’s planets the gap is of the same kind, smaller than every power of the masses involved.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
