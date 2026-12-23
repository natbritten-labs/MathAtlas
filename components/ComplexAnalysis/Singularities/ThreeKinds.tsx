'use client';

import React, { useState } from 'react';
import { abs, cx, formatComplex, formatReal, type Complex } from '@/lib/complex/arithmetic';
import { singularitiesOf } from '@/lib/complex/bookkeeping';
import { circle } from '@/lib/complex/find';
import type { Formula } from '@/lib/complex/formula';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, FormulaInput, LabeledSlider, Legend, LineChart, OptionGroup, PortraitKey, tidyZero, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** The largest and smallest |f| on circles shrinking on to a point tell the three kinds apart. */

const PRESETS = [
  { label: 'sin(z)/z', value: 'sin(z)/z' },
  { label: '(z + 1)/z²', value: '(z + 1)/z^2' },
  { label: 'e^(1/z)', value: 'exp(1/z)' },
  { label: 'z sin(1/z)', value: 'z*sin(1/z)' },
  { label: '1/sin z', value: '1/sin(z)' },
  { label: '(eᶻ − 1)/(z(z − 1)³)', value: '(exp(z)-1)/(z*(z-1)^3)' },
];
const NAMES = { removable: 'removable', pole: 'a pole', essential: 'essential', branch: 'a branch point', crowded: 'not isolated' };

/** log₁₀ of the largest and smallest |f| on the circle of radius r about z. */
function extremes(f: Formula, z: Complex, r: number) {
  let hi = -Infinity;
  let lo = Infinity;
  for (const p of circle(z, r, 240)) {
    const v = Math.log10(abs(f.at(p.re, p.im)));
    if (Number.isNaN(v)) continue;
    hi = Math.max(hi, v);
    lo = Math.min(lo, v);
  }
  return { hi: Math.min(400, hi), lo: Math.max(-400, lo) };
}

export function ThreeKinds() {
  const [f, setF] = useFormula('(z + 1)/z^2');
  const [which, setWhich] = useState(0);
  const [depth, setDepth] = useState(6);
  const list = singularitiesOf(f, 3.4).slice().sort((a, b) => abs(a.z) - abs(b.z)).slice(0, 6);
  const s = list[Math.min(which, list.length - 1)];
  const z = s?.z ?? cx(0);
  // depth runs from 10^0.2 down to 10^−1.8 in twentieths of a power of ten
  const half = 10 ** (0.2 - depth / 20);
  const radii = Array.from({ length: 41 }, (_, k) => -2 + k * 0.05);
  const curves = s ? radii.map((l) => ({ l, ...extremes(f, z, 10 ** l) })) : [];
  const kind = s?.kind;
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <Plane
          view={{ re: z.re, im: z.im, half }}
          paint={f}
          label={`Phase portrait of ${f.text} near a singularity`}
          overlay={(pen) => pen.line(circle(z, half * 0.6, 120), INK.white, { closed: true, halo: true })}
        />
        <LineChart
          label="Largest and smallest size of f on circles round the point"
          series={[{ points: curves.map((p) => [-p.l, p.hi] as const), colour: INK.bad }, { points: curves.map((p) => [-p.l, p.lo] as const), colour: INK.output }]}
          x={[0, 2]}
          y={[-6, 8]}
          xTicks={[0, 1, 2]}
          yTicks={[-6, -3, 0, 3, 6]}
          formatX={(v) => ['1', '0.1', '0.01'][v] ?? ''}
          formatY={(v) => ({ '-6': '10⁻⁶', '-3': '10⁻³', 0: '1', 3: '10³', 6: '10⁶' })[v] ?? ''}
          marks={[{ x: Math.max(0, -Math.log10(half * 0.6)), colour: INK.white }]}
          xLabel="radius of the circle, shrinking"
          yLabel="|f| on the circle"
          height={270}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={(v) => {
          setF(v);
          setWhich(0);
        }} presets={PRESETS} check={(g) => (g.analytic ? null : 'This demo looks at analytic functions, so no conj, Re, Im, arg or |z|')} />
        {list.length > 1 && <OptionGroup aria-label="Singularity" className="flex-wrap" options={list.map((p, k) => ({ value: k, label: formatComplex(tidyZero(p.z, 1e-6)) }))} value={Math.min(which, list.length - 1)} onValueChange={setWhich} />}
        <LabeledSlider label="zoom in" value={depth} min={0} max={40} displayValue={`window ${formatReal(2 * half, half < 0.05 ? 3 : 2)} wide`} onValueChange={setDepth} />
        <Legend items={[[INK.bad, 'largest |f| on the circle'], [INK.output, 'smallest'], [INK.white, 'the circle drawn on the portrait']]} />
        <PortraitKey />
        <DemoCallout>
          {!s
            ? 'No singularity in the window |Re z|, |Im z| < 3.4. This function is analytic there.'
            : <>
              <strong>{formatComplex(tidyZero(z, 1e-6))} is {NAMES[kind!]}{kind === 'pole' ? ` of order ${s.order}` : ''}.</strong>{' '}
              {kind === 'removable'
                ? 'Largest and smallest both settle at the same number. The formula has a hole here, the function does not: fill in that value and it is analytic.'
                : kind === 'pole'
                  ? `Both lines climb together, by ${s.order === 1 ? 'one power' : `${['', '', 'two', 'three', 'four', 'five'][s.order] ?? s.order} powers`} of ten for each tenfold shrinking. Every colour meets the point ${s.order === 1 ? 'once' : s.order === 2 ? 'twice' : `${s.order} times`}.`
                  : kind === 'essential'
                    ? 'One line climbs and the other falls or stays down. However small the circle, f takes huge and tiny values on it, and no order of pole describes that.'
                    : kind === 'crowded'
                      ? 'Other singularities crowd towards it without end, so no circle round it is small enough to have it alone inside. It has no Laurent series and none of the three words applies.'
                      : 'Go round it and f does not return to its value, so it is not an isolated singularity, and none of the three words applies.'}
            </>}
        </DemoCallout>
        <DemoNote>The kind is worked out from the function’s values on two small circles: which negative powers appear in its Laurent series, and whether more of them turn up as the circle shrinks.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
