'use client';

import React, { useMemo, useState } from 'react';
import { abs, cx, formatComplex, formatReal, isFinite2, sub } from '@/lib/complex/arithmetic';
import { hasCuts, singularitiesOf } from '@/lib/complex/bookkeeping';
import { circle } from '@/lib/complex/find';
import { radiusFromCoefficients, radiusFromSingularities, sumSeries, taylor } from '@/lib/complex/series';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, FormulaInput, LabeledSlider, Legend, PortraitKey, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** A Taylor polynomial beside its function, and the radius of convergence found two ways. */

const VIEW = { re: 0, im: 0, half: 2.6 };
const TERMS = 96;
const PRESETS = [
  { label: '1/(1 + z²)', value: '1/(1 + z^2)' },
  { label: 'eᶻ', value: 'exp(z)' },
  { label: 'log z', value: 'log(z)' },
  { label: 'tan z', value: 'tan(z)' },
  { label: 'z/(eᶻ − 1)', value: 'z/(exp(z) - 1)' },
  { label: 'Γ(z)', value: 'gamma(z)' },
];
const needsAnalytic = (f: { analytic: boolean }) => (f.analytic ? null : 'A power series needs an analytic function, so no conj, Re, Im, arg or |z|');

export function GrowTheDisc() {
  const [f, setF] = useFormula('1/(1 + z^2)');
  const [c, setC] = useState(cx(0.5, 0));
  const [n, setN] = useState(8);
  const a = useMemo(() => taylor(f, c, TERMS), [f, c]);
  const list = singularitiesOf(f, 7).filter((s) => s.kind !== 'removable');
  const nearest = radiusFromSingularities(list, c);
  const onOne = nearest < 0.02;
  const measured = a && !onOne ? radiusFromCoefficients(a) : NaN;
  const R = Math.min(nearest, 9);
  const sum = useMemo(() => (a ? (x: number, y: number) => sumSeries(a, c, cx(x, y), n + 1) : null), [a, c, n]);
  const blockers = list.filter((s) => Math.abs(abs(sub(s.z, c)) - nearest) < 1e-6);
  const cuts = hasCuts(f);
  const show = (v: number) => (Number.isNaN(v) ? '–' : v > 8.9 ? 'no limit found' : formatReal(v, 3));
  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <Plane
          view={VIEW}
          paint={f}
          label={`Phase portrait of ${f.text}`}
          caption={f.text}
          handles={[{ id: 'c', label: 'The centre c of the series', z: c, onMove: setC, tag: 'c' }]}
          overlay={(pen) => {
            if (R < 9) pen.line(circle(c, R, 160), INK.path, { closed: true, halo: true });
            for (const s of list) pen.dot(s.z, INK.background, 5);
          }}
        />
        <Plane
          view={VIEW}
          paint={onOne ? null : sum}
          label="Phase portrait of the Taylor polynomial"
          caption={`Its Taylor polynomial of degree ${n} about c`}
          overlay={(pen) => {
            if (R < 9) pen.line(circle(c, R, 160), INK.path, { closed: true, halo: true });
            pen.dot(c, INK.input, 5);
          }}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} check={needsAnalytic} />
        <LabeledSlider label="degree" value={n} min={0} max={80} onValueChange={setN} />
        <Legend items={[[INK.path, 'circle through the nearest singularity'], [INK.input, 'the centre c']]} />
        <PortraitKey />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={show(nearest)} label="distance from c to the nearest singularity" />
          <DemoStat value={onOne || !a ? '–' : show(measured)} label="radius estimated from the coefficients" />
        </div>
        <DemoCallout>
          {onOne || !a || !isFinite2(a[0])
            ? 'The centre sits on a singularity, where there is no Taylor series. Move it.'
            : nearest > 8.9
              ? 'There is no singularity in reach, so nothing stops the disc. Raise the degree and the agreement spreads outwards.'
              : `Raise the degree and the two pictures agree on more and more of the disc, but never beyond it. What stops it is the point ${blockers.map((s) => formatComplex(s.z)).join(' and the point ')}.${cuts ? ' Inside the disc the series takes no notice of where the principal value has its cut.' : ''}`}
        </DemoCallout>
        <DemoNote>The two radii are found separately. One looks for the places where f breaks down. The other sees only how fast the first {TERMS} coefficients grow, and never leaves c.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
