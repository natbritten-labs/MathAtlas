'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { sample, size, type Curve } from '@/lib/functional-analysis/curves';
import { halves } from '@/lib/functional-analysis/functionals';
import { between, Callout, clamp, fmt, INK, Key, LabeledSlider, Legend, SketchPad, Stage, label, line, SMALL } from '../shared/kit';

export function EdgeDemo() {
  const [rule, setRule] = useState<'height' | 'square'>('height');
  const [steep, setSteep] = useState(3);
  const [f, setF] = useState<Curve>(() => sample((x) => clamp(4 * (0.5 - x), -1, 1)));
  const [best, setBest] = useState({ height: 0, square: 0 });
  // Whatever is drawn is brought to length 1 by the chosen measure before it counts.
  const l = size(f, rule === 'height' ? 'sup' : 'two');
  const g = l > 1e-6 ? f.map((v) => v / l) : f;
  const score = l > 1e-6 ? halves(g) : 0;
  const top = Math.max(best[rule], score);
  if (top > best[rule] + 1e-9) setBest((b) => ({ ...b, [rule]: top }));
  const ramp = (s: number) => setF(sample((x) => clamp(2 ** s * (0.5 - x), -1, 1)));
  return (
    <DemoFrame>
      <SketchPad
        f={f}
        onDraw={setF}
        name="Your function. The first half counts plus, the second half minus"
        under={(ctx, c) => {
          between(ctx, c, f.slice(0, 64), 0, INK.outSoft, 0, 0.5);
          between(ctx, c, f.slice(64), 0, INK.gapSoft, 0.5, 1);
          c.upright(0.5, INK.dim);
          label(ctx, 'counts as it is', c.X(0.25), c.bottom - 10, INK.out, 'center', SMALL);
          label(ctx, 'counts upside down', c.X(0.75), c.top + 8, INK.gap, 'center', SMALL);
        }}
      />
      <Stage
        label={`Score ${fmt(score, 4)} of a possible 1`}
        height={() => 72}
        draw={(ctx, w) => {
          const [a, b] = [14, w - 22];
          const X = (v: number) => a + clamp(v, 0, 1) * (b - a);
          ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
          ctx.fillRect(a, 26, b - a, 14);
          ctx.fillStyle = INK.one;
          ctx.fillRect(a, 26, X(score) - a, 14);
          line(ctx, X(top), 20, X(top), 46, INK.two, 3);
          line(ctx, X(1), 18, X(1), 48, INK.exact, 2);
          label(ctx, 'score', a, 12, INK.dim, 'left', SMALL);
          label(ctx, '1', X(1), 58, INK.exact, 'center', SMALL);
        }}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.one}>your function, and its score</Key>
          <Key colour={INK.two}>your best</Key>
        </Legend>
        <OptionGroup aria-label="Length is" value={rule} onValueChange={setRule} options={[{ value: 'height', label: 'Length = greatest height' }, { value: 'square', label: 'Length = root of average square' }]} />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-48 flex-1" label="A ramp this steep" value={steep} min={1} max={7} onValueChange={(v) => { setSteep(v); ramp(v); }} displayValue={2 ** steep} />
          <ActionButton onClick={() => setF(sample((x) => (x < 0.5 ? 1 : -1)))}>Allow a jump</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(score, 4)} label="score of yours, scaled to length 1" />
          <DemoStat value={fmt(1 - score, 4)} label="short of 1 by" />
          <DemoStat value={fmt(top, 4)} label="your best" />
        </div>
        <Callout tone={rule === 'square' ? 'teal' : score > 1 - 1e-9 ? 'orange' : undefined}>
          {rule === 'square'
            ? score > 1 - 1e-9
              ? <>A score of 1, and this time it counts. With the root of the average square as length, functions with a jump belong to the space, L<sup>2</sup>. The functional attains its norm, at its own representer: +1 on the first half and −1 on the second.</>
              : <>With this length the space is L<sup>2</sup>, and functions in it may jump. So one of them does score 1. Allow the jump, and see what it looks like.</>
            : score > 1 - 1e-9
            ? <>A score of 1, but with a jump in the middle. This function isn’t continuous, so it isn’t in the space C[0, 1]. The jump is the price of reaching the edge.</>
            : <>The score is the area under the first half minus the area under the second. To score 1 you need height +1 all along the first half and −1 all along the second. A continuous function can come as close as you like and never get there: a functional of norm 1 that no function of length 1 brings to 1.</>}
        </Callout>
        <DemoNote>In a Hilbert space this can’t happen: every bounded functional attains its norm, at its own representer. James’s theorem says that among Banach spaces the reflexive ones are exactly those where every functional attains its norm on the unit ball. Your curve is 128 samples joined up, so “no jump” is a matter of trust here.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
