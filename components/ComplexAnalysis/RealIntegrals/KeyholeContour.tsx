'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, cx, formatComplex, formatReal, polar, TAU } from '@/lib/complex/arithmetic';
import { formula } from '@/lib/complex/formula';
import { betaIntegral, keyhole } from '@/lib/complex/realIntegrals';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, Legend, PortraitKey, tidyZero, TwoSides } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** Slip round the branch cut of z^(a−1): the two edges do not cancel, and that is the whole trick. */

// the power with its cut on the positive real axis: log z = log(−z) + πi
const F = formula('exp(p*(log(-z) + i*pi))/(1 + z)', ['p']);

export function KeyholeContour() {
  const [a, setA] = useState(0.3);
  const [open, setOpen] = useState(1);
  const large = 10 ** open;
  const small = 1 / large;
  const k = useMemo(() => keyhole(a, small, large), [a, small, large]);
  const sum = [k.above, k.below, k.outer, k.inner].reduce(add);
  const residue = polar(1, Math.PI * (a - 1));
  const right = cx(-TAU * residue.im, TAU * residue.re);
  const direct = betaIntegral(a);
  const closed = Math.PI / Math.sin(Math.PI * a);
  const stray = abs(k.outer) + abs(k.inner);
  const gap = 0.05;
  const arc = (r: number, back = false) => {
    const t0 = Math.asin(Math.min(0.9, gap / r));
    const p = Array.from({ length: 121 }, (_, j) => polar(r, t0 + ((TAU - 2 * t0) * j) / 120));
    return back ? p.reverse() : p;
  };
  // the picture keeps the circles at readable sizes whatever the true radii
  const [outer, inner] = [2.1, 0.35];
  const row = (colour: string, name: string, v: ReturnType<typeof cx>) => (
    <div style={{ color: colour }} className="flex justify-between gap-4"><span>{name}</span><span>{formatComplex(tidyZero(v, 1e-7), 5)}</span></div>
  );
  return (
    <DemoFrame>
      <div className="mx-auto max-w-md p-3 sm:p-4">
        <Plane view={{ re: 0, im: 0, half: 2.5 }} paint={F} params={[cx(a - 1)]} label="Phase portrait of the integrand with a keyhole contour" caption="The contour, not to scale" overlay={(pen) => {
          pen.line([cx(inner, gap), cx(outer, gap)], INK.output, { width: 3, halo: true });
          pen.line([cx(inner, -gap), cx(outer, -gap)], INK.other, { width: 3, halo: true });
          pen.line(arc(outer), INK.path, { width: 3, halo: true });
          pen.line(arc(inner, true), INK.bad, { width: 3, halo: true });
          pen.dot(cx(-1), INK.exact, 6);
          pen.text(cx(-1), 'pole', INK.exact);
        }} />
      </div>
      <DemoControls>
        <LabeledSlider label="a" value={a} min={0.1} max={0.9} step={0.01} displayValue={formatReal(a)} onValueChange={setA} />
        <LabeledSlider label="open the keyhole" value={open} min={0.3} max={12} step={0.1} displayValue={`radii 1/R and R, R = ${large < 1000 ? formatReal(large, 1) : `10^${formatReal(open, 1)}`}`} onValueChange={setOpen} />
        <PortraitKey />
        <div className="space-y-1 rounded-lg p-3 font-mono text-xs sm:text-sm" style={{ background: INK.background }}>
          {row(INK.output, 'out, above the cut', k.above)}
          {row(INK.other, 'back, below the cut', k.below)}
          {row(INK.path, 'large circle', k.outer)}
          {row(INK.bad, 'small circle', k.inner)}
        </div>
        <TwoSides left={sum} right={right} leftLabel="all four together" rightLabel="2πi × residue at −1" tolerance={1e-5} />
        <DemoCallout>
          {stray > 0.05
            ? 'The four pieces already add up to the residue. Open the keyhole wider and the two circles fade away.'
            : `Only the two edges are left. The lower one is −e^(2πia) times the upper, because the angle of z has grown by 2π. Solve for the upper edge and the integral is π/sin(πa) = ${formatReal(closed, 6)}. Adding up the real integral directly gives ${formatReal(direct, 6)}.`}
        </DemoCallout>
        <DemoNote>The integral is ∫ x<sup>a−1</sup>/(1 + x) dx from 0 to ∞, which converges for a between 0 and 1. Near either end the circles fade slowly, so R has to be very large.</DemoNote>
        <Legend items={[[INK.exact, 'the only pole']]} />
      </DemoControls>
    </DemoFrame>
  );
}
