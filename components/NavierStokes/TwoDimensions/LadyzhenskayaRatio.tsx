'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bumpIntegrals, ladyzhenskayaRatios, type Shape } from '@/lib/navier-stokes/scaling';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * Ladyzhenskaya's inequality measured on concrete functions: ‖f‖₄⁴ / (‖f‖₂²‖∇f‖₂²) is bounded for
 * functions of two variables and unbounded for functions of three.
 */

/** Best constant in the plane: 2/‖Q‖₂² with Q the ground state (Weinstein, 1983). */
export const BEST_CONSTANT = 0.1709;
const WIDTHS = [1, 0.5, 0.25, 0.125, 0.0625, 0.03125];

export function LadyzhenskayaRatio() {
  const [dim, setDim] = useState<'2' | '3'>('2');
  const [shape, setShape] = useState<Shape>('gaussian');
  const [k, setK] = useState(0);
  const d = dim === '2' ? 2 : 3;
  const curves = useMemo(() => {
    const run = (dd: 2 | 3) => WIDTHS.map((w) => ({ w, ...ladyzhenskayaRatios(bumpIntegrals(shape, w, dd, dd === 2 ? 120 : 36)) }));
    return { two: run(2), three: run(3) };
  }, [shape]);
  const w = WIDTHS[k];
  const here = (d === 2 ? curves.two : curves.three)[k];
  const profile = useMemo(() => {
    const f = (x: number) => (shape === 'gaussian' ? Math.exp(-((x / w) ** 2)) : shape === 'ring' ? Math.exp(-((Math.abs(x) / w - 2) ** 2)) : Math.exp(-((x / w - 1.5) ** 2)) + Math.exp(-((x / w + 1.5) ** 2)));
    return Array.from({ length: 401 }, (_, i) => (i - 200) / 50).map((x) => [x, f(x)] as [number, number]);
  }, [shape, w]);

  const callout =
    d === 2
      ? `For this function of two variables the ratio is ${fmt(here.form2)}. Squeeze it as narrow as you like and the ratio does not move. No function in the plane beats about 0.171, so whenever a flow concentrates, ∫|∇u|² must pay for it.`
      : `For the same shape in three variables the ratio is ${fmt(here.form2)} at width ${fmt(w)}, and each halving doubles it. There is no bound. In 3D the inequality that does hold is ‖f‖₄⁴ ≤ C‖f‖₂‖∇f‖₂³ (its ratio stays at ${fmt(here.form3)}), and the cube is one power too many for the proof.`;

  return (
    <DemoFrame>
      <div className="grid grid-cols-1 gap-3 p-3 md:grid-cols-2" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="Cross-section of the test function."
          series={[{ points: profile, color: INK.flow, label: 'slice through f' }]}
          xDomain={[-4, 4]}
          yDomain={[0, 1.15]}
          height={230}
          xLabel="x"
        />
        <LineChart
          label="The ratio against how far the function has been squeezed, in two and three dimensions."
          series={[
            { points: curves.two.map((c) => [1 / c.w, c.form2]), color: INK.energy, width: d === 2 ? 3 : 1.5, label: '2D functions' },
            { points: curves.three.map((c) => [1 / c.w, c.form2]), color: INK.dissipation, width: d === 3 ? 3 : 1.5, label: '3D functions' },
            {
              points: [
                [1, BEST_CONSTANT],
                [32, BEST_CONSTANT],
              ],
              color: INK.exact,
              dashed: true,
              label: 'best 2D constant',
            },
            { points: [[1 / w, here.form2]], color: INK.highlight, dots: true, line: false, label: 'your function' },
          ]}
          logX
          logY
          xDomain={[0.9, 36]}
          yDomain={[0.01, 10]}
          height={230}
          xLabel="squeezed by a factor"
          formatX={(v) => String(+(10 ** v).toFixed(0))}
        />
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Dimension"
          options={[
            { value: '2', label: 'Two variables' },
            { value: '3', label: 'Three variables' },
          ]}
          value={dim}
          onValueChange={setDim}
        />
        <OptionGroup
          aria-label="Shape"
          options={[
            { value: 'gaussian', label: 'One bump' },
            { value: 'ring', label: 'A ring' },
            { value: 'two-bumps', label: 'Two bumps' },
          ]}
          value={shape}
          onValueChange={setShape}
        />
        <LabeledSlider label="Squeeze" value={k} min={0} max={WIDTHS.length - 1} displayValue={`width ${w}`} onValueChange={(v) => setK(Math.round(v))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(here.form2)} label="‖f‖₄⁴ / (‖f‖₂² ‖∇f‖₂²)" tone={d === 2 ? 'emerald' : 'rose'} />
          <DemoStat value={d === 2 ? 'at most 0.171' : 'no limit'} label="Largest possible value" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          The three integrals are computed by adding up values on a grid that shrinks with the function. The best constant in the plane was found by Michael Weinstein in
          1983; Ladyzhenskaya needed only that some constant exists.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
