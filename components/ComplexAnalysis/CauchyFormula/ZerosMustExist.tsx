'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, cx, div, formatComplex, formatReal, inv, ONE, polar, scale, TAU, ZERO, type Complex } from '@/lib/complex/arithmetic';
import { circle } from '@/lib/complex/find';
import { formula } from '@/lib/complex/formula';
import { evalPoly, fromRoots } from '@/lib/complex/polynomial';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, Legend, LineChart, PortraitKey, tidyZero } from '../shared/kit';
import { INK, SERIES } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** The average of 1/p round |z| = R: stuck at 1/p(0) while 1/p has no pole inside, and forced to 0 far out. */

const F = formula('1/((z-a)*(z-b)*(z-c))', ['a', 'b', 'c']);
const NAMES = ['a', 'b', 'c'];
const FAR = 6;

/** Average of 1/p over the circle of radius R about 0, from many samples. */
function averageOver(p: readonly Complex[], R: number, n = 720): Complex {
  let s: Complex = ZERO;
  for (let k = 0; k < n; k++) s = add(s, div(ONE, evalPoly(p, polar(R, (TAU * (k + 0.5)) / n))));
  return scale(s, 1 / n);
}

export function ZerosMustExist() {
  const [roots, setRoots] = useState([cx(1.1, 0.7), cx(-1.7, 0.9), cx(0.4, -2.4)]);
  const [R, setR] = useState(0.8);
  const p = useMemo(() => fromRoots(roots), [roots]);
  const start = inv(p[0]);
  const curve = useMemo(() => Array.from({ length: 121 }, (_, k) => {
    const x = (FAR * k) / 120;
    // on a zero's own circle 1/p is infinite and there is no average
    const blocked = roots.some((z) => Math.abs(abs(z) - x) < 0.04);
    return [x, blocked ? NaN : abs(averageOver(p, x, 360))] as const;
  }), [p, roots]);
  const mean = averageOver(p, R);
  const sizes = roots.map(abs);
  const inside = sizes.filter((s) => s < R).length;
  const onEdge = sizes.some((s) => Math.abs(s - R) < 0.03);
  const small = sizes.some((s) => s < 0.12);
  const tall = Math.min(1e4, 1.35 * abs(start));
  const round = (v: number) => (v >= 10 ? formatReal(v, 0) : formatReal(v, v < 0.1 ? 4 : 2));
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <Plane
          view={{ re: 0, im: 0, half: 4 }}
          paint={F}
          params={roots}
          label="Phase portrait of one over a cubic, with a circle about 0"
          caption="1/p(z), white at the zeros of p"
          handles={roots.map((z, k) => ({ id: NAMES[k], label: `Zero ${NAMES[k]} of p`, z, tag: NAMES[k], onMove: (to) => setRoots((all) => all.map((v, j) => (j === k ? (abs(to) < 0.15 ? cx(0.15) : to) : v))) }))}
          overlay={(pen) => {
            pen.line(circle(ZERO, R, 120), INK.path, { closed: true, halo: true });
            pen.dot(ZERO, INK.white, 4);
          }}
        />
        <LineChart
          label="Size of the average of 1/p against the radius of the circle"
          series={[{ points: curve, colour: INK.path }, { points: [[R, Math.min(1e6, abs(mean))]], colour: INK.measured, dots: true, width: 0 }]}
          x={[0, FAR]}
          y={[0, tall]}
          xTicks={[0, 1, 2, 3, 4, 5, 6]}
          yTicks={[0, abs(start)]}
          formatY={(v) => (v === 0 ? '0' : round(v))}
          marks={[{ y: abs(start), colour: INK.exact }, ...sizes.filter((s) => s <= FAR).map((s) => ({ x: s, colour: SERIES[3] }))]}
          xLabel="radius R"
          yLabel="|average of 1/p on the circle|"
          height={270}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="radius R" value={R} min={0.1} max={FAR} step={0.05} displayValue={formatReal(R)} onValueChange={setR} />
        <Legend items={[[INK.exact, '|1/p(0)|'], [SERIES[3], 'distances of the zeros of p from 0'], [INK.path, 'the circle, and its average']]} />
        <PortraitKey />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={onEdge ? '–' : formatComplex(tidyZero(mean, 1e-6), 4)} label="average of 1/p on the circle" />
          <DemoStat value={formatComplex(tidyZero(start), 4)} label="1/p(0)" />
        </div>
        <DemoCallout>
          {onEdge
            ? 'The circle passes through a zero of p, where 1/p is infinite.'
            : small
              ? 'One zero is very close to 0, so 1/p(0) is large. Move it out to see the plateau.'
              : inside === 0
                ? 'No zero of p inside, so 1/p is analytic there and its average is exactly 1/p(0). If p had no zeros at all, this would go on for ever. Widen the circle.'
                : inside === 3
                  ? 'Past the last zero. The average is now essentially 0, as it has to be far out where |p| is huge. It could not have come down from the green line without a zero to let it.'
                  : `${inside === 1 ? 'One zero is' : 'Two zeros are'} inside, and the average has left the green line.`}
        </DemoCallout>
        <DemoNote>p(z) = (z − a)(z − b)(z − c). The averages are taken from samples on each circle, with no knowledge of where the zeros are.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
