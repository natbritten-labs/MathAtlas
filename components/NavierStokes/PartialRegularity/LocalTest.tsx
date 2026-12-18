'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { scaledDissipation } from '@/lib/navier-stokes/regularity';
import { LineChart, fmt } from '../shared/LineChart';
import { INK } from '../shared/palette';

/**
 * The local test behind partial regularity: the dissipation in a small parabolic cylinder divided
 * by its radius, for a model concentration u = λU(λx) with λ = (T − t)^{−γ}.
 */

const LEVELS = Array.from({ length: 13 }, (_, i) => i);
/** An illustrative threshold: the theorem gives some ε > 0 without a useful value. */
const EPS = 0.1;

export function LocalTest() {
  const [g, setG] = useState(8);
  const [level, setLevel] = useState(3);
  const gamma = g / 20;
  const curve = useMemo(() => LEVELS.map((k) => [2 ** k, scaledDissipation(gamma, 2 ** -k, 1500)] as [number, number]), [gamma]);
  const here = curve[level][1];
  const r = 2 ** -level;
  const passes = here < EPS;
  const eventually = gamma < 0.5;

  const callout =
    gamma === 0.5
      ? `This is the scaling of the equations themselves. The quantity is ${fmt(here)} at every size, so zooming in never brings it under the threshold. A self-similar singularity of this kind would be invisible to the energy yet never pass the test.`
      : eventually
        ? `The flow concentrates more slowly than the natural rate ½. In a cylinder of radius ${fmt(r)} the quantity is ${fmt(here)}, ${passes ? 'under the threshold, so the point is proved smooth' : 'still above the threshold, but keep zooming in and it will fall below'}. Concentration this slow cannot be a singularity.`
        : `The flow concentrates faster than the natural rate ½, and zooming in makes the quantity grow: ${fmt(here)} at radius ${fmt(r)}. Such a point would be singular. There cannot be many of them, because each uses up dissipation of at least ε times its radius.`;

  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background, color: INK.text }}>
        <LineChart
          label="Scaled dissipation against the zoom, on logarithmic scales, with the threshold."
          series={[
            {
              points: [
                [1, EPS],
                [4096, EPS],
              ],
              color: INK.exact,
              dashed: true,
              label: 'threshold ε',
            },
            { points: curve, color: eventually ? INK.energy : gamma === 0.5 ? INK.enstrophy : INK.dissipation, label: 'dissipation ÷ radius' },
            { points: [[2 ** level, here]], color: INK.highlight, dots: true, line: false, label: 'your cylinder' },
          ]}
          logX
          logY
          xDomain={[1, 4096]}
          yDomain={[1e-4, 100]}
          height={(w) => Math.min(300, Math.max(230, w * 0.5))}
          xLabel="zoom 1/r"
          formatX={(v) => String(Math.round(10 ** v))}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="How fast the flow concentrates, γ: its size is (T − t)^γ" value={g} min={2} max={16} displayValue={gamma.toFixed(2)} onValueChange={(v) => setG(Math.round(v))} />
        <LabeledSlider label="Zoom in on the point" value={level} min={0} max={12} displayValue={`radius ${fmt(r)}`} onValueChange={(v) => setLevel(Math.round(v))} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(here)} label="r⁻¹ ∬|∇u|² over the cylinder" tone={passes ? 'emerald' : 'rose'} />
          <DemoStat value={passes ? 'smooth here' : 'not decided'} label="What the test says at this radius" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          A model, not a solution: a fixed profile shrinking like (T − t)<sup>γ</sup>, integrated over |x| &lt; r and the last r² of time. The theorem provides some threshold ε
          without a practical value; ε = {EPS} here is only for illustration.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
