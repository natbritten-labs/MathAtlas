'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, cx, div, formatComplex, formatTiny, isFinite2, mul, polar, scale, sub, TAU, ZERO, type Complex } from '@/lib/complex/arithmetic';
import { singularitiesOf } from '@/lib/complex/bookkeeping';
import { circle } from '@/lib/complex/find';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, FormulaInput, LabeledSlider, Legend, PortraitKey, tidyZero, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { noCuts } from '../shared/loops';
import { Plane } from '../shared/Plane';

/** Cauchy's formula with N samples: the right-hand picture is made from values on the circle and nothing else. */

const VIEW = { re: 0, im: 0, half: 2.2 };
const PRESETS = [
  { label: 'z³ − z + 1', value: 'z^3 - z + 1' },
  { label: 'eᶻ', value: 'exp(z)' },
  { label: 'sin 2z', value: 'sin(2z)' },
  { label: '1/(z − 1.8)', value: '1/(z - 1.8)' },
  { label: '1/z', value: '1/z' },
  { label: 'conj(z)', value: 'conj(z)' },
];

/** (1/2πi) ∮ g(ζ)/(ζ − a) dζ on a circle, from equally spaced samples. */
function cauchySum(c: Complex, r: number, samples: readonly Complex[], a: Complex): Complex {
  let sum: Complex = ZERO;
  const n = samples.length;
  for (let k = 0; k < n; k++) {
    const arm = polar(r, (TAU * k) / n);
    sum = add(sum, div(mul(samples[k], arm), sub(add(c, arm), a)));
  }
  return scale(sum, 1 / n);
}

export function RebuildTheInside() {
  const [f, setF] = useFormula('z^3 - z + 1');
  const [c, setC] = useState(cx(0.1, 0));
  const [r, setR] = useState(1.4);
  const [n, setN] = useState(24);
  const [a, setA] = useState(cx(0.5, 0.6));
  const samples = useMemo(() => Array.from({ length: n }, (_, k) => {
    const z = add(c, polar(r, (TAU * k) / n));
    return f.at(z.re, z.im);
  }), [f, c, r, n]);
  const rebuilt = useMemo(() => (x: number, y: number) => cauchySum(c, r, samples, cx(x, y)), [c, r, samples]);
  const truth = f.at(a.re, a.im);
  const value = rebuilt(a.re, a.im);
  const inside = abs(sub(a, c)) < r;
  const edge = Math.abs(abs(sub(a, c)) - r) < (2.5 * r) / n;
  const poles = f.analytic ? singularitiesOf(f, 3.5).filter((s) => s.kind !== 'removable' && abs(sub(s.z, c)) < r) : [];
  const error = isFinite2(truth) && isFinite2(value) ? abs(sub(truth, value)) : NaN;
  const fine = samples.every(isFinite2);
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane
          view={VIEW}
          paint={f}
          label={`Phase portrait of ${f.text}, sampled on a circle`}
          caption="The function, sampled at the white dots"
          handles={[{ id: 'c', label: 'The centre of the circle', z: c, onMove: setC, colour: INK.path }, { id: 'a', label: 'The point a', z: a, onMove: setA, tag: 'a' }]}
          overlay={(pen) => {
            pen.line(circle(c, r, 120), INK.path, { closed: true, halo: true });
            for (let k = 0; k < n; k++) pen.dot(add(c, polar(r, (TAU * k) / n)), INK.white, n > 40 ? 2.5 : 3.5);
          }}
        />
        <Plane
          view={VIEW}
          paint={fine ? rebuilt : null}
          label="The function rebuilt from its values on the circle"
          caption="Rebuilt from those values alone"
          overlay={(pen) => {
            pen.line(circle(c, r, 120), INK.path, { closed: true, halo: true });
            pen.dot(a, INK.input, 6);
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} check={noCuts} />
        <LabeledSlider label="samples on the circle" value={n} min={3} max={64} onValueChange={setN} />
        <LabeledSlider label="radius" value={r} min={0.4} max={2} step={0.05} onValueChange={setR} />
        <Legend items={[[INK.path, 'the circle'], [INK.input, 'the point a']]} />
        <PortraitKey />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={isFinite2(truth) ? formatComplex(truth, 4) : 'undefined'} label="f(a)" />
          <DemoStat value={fine && isFinite2(value) ? formatComplex(tidyZero(value), 4) : '–'} label="rebuilt value at a" />
          <DemoStat value={Number.isFinite(error) ? (error < 1e-3 ? formatTiny(error) : error.toFixed(3)) : '–'} label="difference" />
        </div>
        <DemoCallout tone={fine && f.analytic && !poles.length ? undefined : 'rose'}>
          {!fine
            ? 'One of the samples has no value, because the circle runs through a singularity. Move it.'
            : !f.analytic
              ? 'This function is not analytic, and the picture rebuilt from the circle is a different function altogether. The values on the circle say nothing about the inside.'
              : poles.length
                ? 'There is a pole inside the circle, so the theorem does not apply. The formula builds something, but not f.'
                : edge
                  ? 'Too near the circle for this number of samples. Add more, or move a inwards.'
                  : !inside
                    ? 'Outside the circle the same sum gives 0. The formula knows only about the inside.'
                    : error < 1e-3
                      ? `${n} values on the circle give f(a) with an error below ${error < 1e-12 ? 'a millionth of a millionth' : 'a thousandth'}, and the same goes for every point well inside.`
                      : 'The colours inside already agree. With more samples the numbers will too.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
