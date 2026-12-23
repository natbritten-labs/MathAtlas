'use client';

import React, { useState } from 'react';
import { abs, add, cx, formatComplex, formatReal, formatTiny, isFinite2, polar, sub, TAU } from '@/lib/complex/arithmetic';
import { slope } from '@/lib/complex/fields';
import { derivative } from '@/lib/complex/formula';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, FormulaInput, LabeledSlider, Legend, PortraitKey, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** The slope (f(z + h) − f(z))/h for steps h in every direction, all plotted at once. */

const VIEW = { re: 0, im: 0, half: 2.2 };
const N = 48;
const PRESETS = [
  { label: 'z²', value: 'z^2' },
  { label: 'eᶻ', value: 'exp(z)' },
  { label: '1/z', value: '1/z' },
  { label: 'conj(z)', value: 'conj(z)' },
  { label: '|z|²', value: 'z*conj(z)' },
  { label: 'Re(z)', value: 'Re(z)' },
];

export function EveryDirection() {
  const [f, setF] = useFormula('z^2');
  const [z, setZ] = useState(cx(0.8, 0.5));
  const [size, setSize] = useState(0);
  const h = 10 ** -(size / 10) * 0.8;
  const exact = f.analytic ? derivative(f)?.at(z.re, z.im) ?? null : null;
  const slopes = Array.from({ length: N }, (_, k) => {
    const step = polar(h, (TAU * k) / N);
    return { at: add(z, step), s: slope(f.at, z, step), hue: `hsl(${(360 * k) / N}, 85%, 65%)` };
  }).filter((p) => isFinite2(p.s) && abs(p.s) < 1e6);
  const mean = slopes.length ? slopes.reduce((a, p) => add(a, cx(p.s.re / slopes.length, p.s.im / slopes.length)), cx(0)) : cx(0);
  const spread = Math.max(0, ...slopes.map((p) => abs(sub(p.s, mean))));
  const broken = slopes.length < N;
  const reach = Math.max(1.5, Math.min(1e6, 1.35 * Math.max(...slopes.map((p) => abs(p.s)), abs(exact ?? cx(0)))));
  const tight = !broken && spread < 0.02;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane
          view={VIEW}
          paint={f}
          label={`Phase portrait of ${f.text}, with steps from z in every direction`}
          caption="Steps h from z, one colour per direction"
          handles={[{ id: 'z', label: 'The point z', z, onMove: setZ, tag: 'z' }]}
          overlay={(pen) => {
            for (const p of slopes) {
              pen.line([z, p.at], 'rgba(10,10,26,0.55)', { width: 1 });
              pen.dot(p.at, p.hue, 3.5);
            }
          }}
        />
        <Plane
          view={{ re: 0, im: 0, half: reach }}
          label="The slopes in every direction"
          caption="The slope each step gives"
          overlay={(pen) => {
            for (const p of slopes) pen.dot(p.s, p.hue, 4);
            if (exact && isFinite2(exact)) {
              pen.dot(exact, INK.exact, 5);
              pen.text(exact, 'f′(z)', INK.exact, { dx: 10, dy: -10 });
            }
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} />
        <LabeledSlider label="shrink the step h" value={size} min={0} max={50} displayValue={`|h| = ${h < 0.01 ? formatTiny(h) : formatReal(h, 3)}`} onValueChange={setSize} />
        <Legend items={[['conic-gradient(red, yellow, lime, cyan, blue, magenta, red)', 'direction of the step'], [INK.exact, 'f′(z) from the rules of differentiation']]} />
        <PortraitKey />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={slopes.length ? formatComplex(mean, 3) : '–'} label="average slope" />
          <DemoStat value={broken ? '–' : spread < 1e-3 ? formatTiny(spread) : formatReal(spread, 3)} label="spread of the slopes" alarming={!tight && h < 0.01} />
          <DemoStat value={exact && isFinite2(exact) ? formatComplex(exact, 3) : 'none'} label="f′(z)" />
        </div>
        <DemoCallout tone={!tight && h < 0.01 ? 'rose' : undefined}>
          {broken
            ? 'Some of the steps land where f has no value. Shrink the step or move z.'
            : tight
              ? f.analytic
                ? 'All forty-eight directions agree. That common value is the complex derivative.'
                : `The slopes agree here, at ${formatComplex(z)}. Move z away and see whether they still do.`
              : h < 0.01
                ? 'However small the step, the slope still depends on which way you go. There is no derivative here.'
                : 'Each direction gives its own slope. Shrink the step and see whether they come together.'}
        </DemoCallout>
        <DemoNote>For |z|² the slopes come together at one point only, z = 0. A function with a complex derivative at every point of an open region is called analytic there, or holomorphic.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
