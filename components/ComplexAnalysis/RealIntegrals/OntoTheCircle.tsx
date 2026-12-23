'use client';

import React, { useState } from 'react';
import { cx, formatReal } from '@/lib/complex/arithmetic';
import { circle } from '@/lib/complex/find';
import { formula } from '@/lib/complex/formula';
import { innerPole, trigIntegral } from '@/lib/complex/realIntegrals';
import { residueAt } from '@/lib/complex/series';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, Legend, LineChart, PortraitKey, TwoSides } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** ∫₀^{2π} cos nθ/(a + cos θ · b) dθ is a loop integral round the unit circle in disguise. */

const F = [0, 1, 2, 3, 4].map((n) => formula(`2*z^${n}/(i*(b*z^2 + 2*a*z + b))`, ['a', 'b']));

export function OntoTheCircle() {
  const [a, setA] = useState(1.5);
  const [b, setB] = useState(1);
  const [n, setN] = useState(0);
  const params = [cx(a), cx(b)];
  const fails = Math.abs(b) >= a - 1e-9;
  const p = fails ? 0 : innerPole(a, b);
  const flat = Math.abs(b) < 1e-9;
  const residue = fails ? null : residueAt((x, y) => F[n].at(x, y, params), cx(p), 0.25 * (1 - Math.abs(p)), 256);
  const direct = fails ? null : trigIntegral(n, a, b);
  const at = (deg: number) => {
    const t = (deg * Math.PI) / 180;
    return Math.cos(n * t) / (a + b * Math.cos(t));
  };
  const graph = Array.from({ length: 361 }, (_, k) => [k, at(k)] as const);
  const top = fails ? 6 : Math.max(0.5, 1.1 / (a - Math.abs(b)));
  // 2πi × residue is the whole loop integral; its real part is the integral wanted
  const right = residue ? cx(-2 * Math.PI * residue.im) : null;
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <LineChart
          label="The integrand against θ"
          series={[{ points: graph, colour: INK.output }]}
          x={[0, 360]}
          y={[n ? -top : 0, top]}
          xTicks={[0, 90, 180, 270, 360]}
          yTicks={n ? [-top / 1.1, 0, top / 1.1] : [0, top / 1.1]}
          formatX={(v) => `${v}°`}
          formatY={(v) => formatReal(v, 1)}
          marks={[{ y: 0, colour: INK.axis, dash: false }]}
          yLabel={`cos ${n}θ/(a + b cos θ)`.replace('cos 0θ', '1').replace('cos 1θ', 'cos θ')}
          height={260}
        />
        <Plane view={{ re: 0, im: 0, half: 3.2 }} paint={F[n]} params={params} label="The matching function of z, with the unit circle" overlay={(pen) => {
          pen.line(circle(cx(0), 1, 160), INK.path, { closed: true, halo: true });
          if (!fails) {
            pen.dot(cx(p), INK.exact, 5.5);
            if (!flat) pen.dot(cx(1 / p), INK.background, 5);
          }
        }} />
      </div>
      <DemoControls>
        <LabeledSlider label="a" value={a} min={1.05} max={3} step={0.05} displayValue={formatReal(a)} onValueChange={setA} />
        <LabeledSlider label="b" value={b} min={-2} max={2} step={0.05} displayValue={formatReal(b)} onValueChange={setB} />
        <LabeledSlider label="n" value={n} min={0} max={4} onValueChange={setN} />
        <Legend items={[[INK.path, 'the unit circle, z = e^(iθ)'], [INK.exact, 'the pole inside'], ['#475569', 'its partner outside, at 1/p']]} />
        <PortraitKey />
        <TwoSides left={direct === null ? null : cx(direct)} right={right} leftLabel="the integral, from 4096 values of the graph" rightLabel="2πi × the one residue inside" digits={8} tolerance={1e-8} />
        <DemoCallout tone={fails ? 'rose' : undefined}>
          {fails
            ? 'With |b| at least a, the denominator reaches 0 for some θ and the integral diverges. In the plane, the two poles have met the unit circle.'
            : flat
              ? 'With b = 0 the denominator is constant, and only n = 0 gives anything.'
              : `The poles are at ${formatReal(p, 3)} and ${formatReal(1 / p, 3)}, always one inside and one outside, because their product is 1. ${n === 0 ? `The answer is 2π/√(a² − b²) = ${formatReal((2 * Math.PI) / Math.sqrt(a * a - b * b), 5)}.` : `The answer is 2πpⁿ/√(a² − b²), with p the inner pole. Raising n multiplies it by p.`}`}
        </DemoCallout>
        <DemoNote>With z = e<sup>iθ</sup>, cos θ = (z + 1/z)/2 and dθ = dz/(iz). For n above 0, cos nθ is the real part of zⁿ, and the imaginary part integrates to 0 by symmetry.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
