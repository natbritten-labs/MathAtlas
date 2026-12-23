'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, cx, formatReal, polar, sub, TAU } from '@/lib/complex/arithmetic';
import { circle } from '@/lib/complex/find';
import { singularities } from '@/lib/complex/series';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, FormulaInput, LabeledSlider, Legend, LineChart, useFormula } from '../shared/kit';
import { heatImage } from '../shared/heat';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** The average of u round a circle against its value at the centre, and where the extremes are. */

const VIEW = { re: 0, im: 0, half: 2.2 };
const N = 360;
const PRESETS = [
  { label: 'Re z³', value: 'z^3/3' },
  { label: 'Re eᶻ', value: 'exp(z)' },
  { label: 'ln|z|', value: 'log(z)' },
  { label: 'Re 1/z', value: '1/z' },
  { label: '|z|², not harmonic', value: 'z*conj(z)' },
];
const WINDOW = { left: -4.5, right: 4.5, bottom: -4.5, top: 4.5 };

export function MeanOnACircle() {
  const [f, setF] = useFormula('z^3/3');
  const [c, setC] = useState(cx(0.5, 0.4));
  const [r, setR] = useState(0.9);
  const u = (x: number, y: number) => f.at(x, y).re;
  const backdrop = useMemo(() => {
    const s = (x: number, y: number) => f.at(x, y).re;
    const sample = Array.from({ length: 400 }, (_, k) => Math.abs(s(-2.2 + 4.4 * ((k % 20) / 19), -2.2 + (4.4 * Math.floor(k / 20)) / 19))).filter(Number.isFinite).sort((a, b) => a - b);
    const top = sample[Math.floor(0.9 * sample.length)] || 1;
    return heatImage((x, y) => s(x, y) / top, VIEW, 110);
  }, [f]);
  const poles = useMemo(() => singularities(f, WINDOW), [f]);
  const round = Array.from({ length: N + 1 }, (_, k) => {
    const z = add(c, polar(r, (TAU * k) / N));
    return u(z.re, z.im);
  });
  const centre = u(c.re, c.im);
  const finite = round.every(Number.isFinite);
  const mean = round.slice(0, N).reduce((a, b) => a + b, 0) / N;
  const inside = poles.filter((p) => p.kind !== 'removable' && abs(sub(p.z, c)) < r);
  const touching = poles.some((p) => Math.abs(abs(sub(p.z, c)) - r) < 0.02);
  // extremes over the closed disc, on rings
  let hi = { v: -Infinity, at: c, rho: 0 };
  let lo = { v: Infinity, at: c, rho: 0 };
  for (let i = 0; i <= 24; i++) {
    for (let k = 0; k < 96; k++) {
      const z = add(c, polar((r * i) / 24, (TAU * k) / 96));
      const v = u(z.re, z.im);
      if (v > hi.v + 1e-12) hi = { v, at: z, rho: i };
      if (v < lo.v - 1e-12) lo = { v, at: z, rho: i };
    }
  }
  const known = finite && !touching && Number.isFinite(mean);
  const agree = known && Number.isFinite(centre) && Math.abs(mean - centre) < 1e-6 * Math.max(1, Math.abs(centre), hi.v - lo.v);
  const [a, b] = finite ? [Math.min(...round, Number.isFinite(centre) ? centre : Infinity), Math.max(...round, Number.isFinite(centre) ? centre : -Infinity)] : [0, 1];
  const pad = Math.max(1e-3, 0.1 * (b - a), 1e-6 * Math.abs(b));
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <Plane
          view={VIEW}
          backdrop={backdrop}
          label={`The real part of ${f.text} as a temperature, with a circle`}
          handles={[{ id: 'c', label: 'The centre of the circle', z: c, onMove: setC }]}
          overlay={(pen) => {
            pen.line(circle(c, r, 96), INK.path, { closed: true, halo: true });
            if (known && !inside.length) {
              pen.dot(hi.at, '#f97316', 6);
              pen.dot(lo.at, '#60a5fa', 6);
            }
          }}
        />
        <LineChart
          label="The temperature round the circle"
          series={[{ points: finite ? round.map((v, k) => [(360 * k) / N, v] as const) : [], colour: INK.path }]}
          x={[0, 360]}
          y={[a - pad, b + pad]}
          xTicks={[0, 90, 180, 270, 360]}
          yTicks={b - a > 1e-9 * Math.abs(b) ? [a, (a + b) / 2, b] : [a]}
          formatX={(v) => `${v}°`}
          formatY={(v) => (Math.abs(v) >= 1000 ? formatReal(v, 0) : formatReal(v))}
          marks={[...(finite ? [{ y: mean, colour: INK.measured, dash: false }] : []), ...(Number.isFinite(centre) ? [{ y: centre, colour: INK.exact }] : [])]}
          height={250}
          yLabel="u round the circle"
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} />
        <LabeledSlider label="radius" value={r} min={0.1} max={2} step={0.05} displayValue={formatReal(r)} onValueChange={setR} />
        <Legend items={[[INK.measured, 'average round the circle'], [INK.exact, 'value at the centre'], ['#f97316', 'hottest point of the disc'], ['#60a5fa', 'coldest']]} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={known ? formatReal(mean, 6) : '–'} label="average of u round the circle" />
          <DemoStat value={Number.isFinite(centre) ? formatReal(centre, 6) : '–'} label="u at the centre" />
        </div>
        <DemoCallout tone={known && !agree ? 'rose' : undefined}>
          {!known
            ? 'The circle runs through a point where u is not defined. Move it.'
            : agree
              ? `The two numbers agree, for this circle and any other you try${inside.length ? '' : `. The hottest and coldest points are both on the edge${hi.rho === 24 && lo.rho === 24 ? '' : ', or as near as the sampling can tell'}`}.`
              : inside.length
                ? 'They differ, because the circle encloses a point where u is not harmonic. Slide the circle off it and they agree again.'
                : `They differ: this u is not harmonic.${lo.rho < 24 ? ' And its coldest point is inside the disc, not on the edge.' : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
