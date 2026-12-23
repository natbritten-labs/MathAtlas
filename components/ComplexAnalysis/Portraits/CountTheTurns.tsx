'use client';

import React, { useState } from 'react';
import { abs, arg, cx, formatReal, isFinite2, polar, TAU, add } from '@/lib/complex/arithmetic';
import { circle, turnsAlong } from '@/lib/complex/find';
import { phaseCss } from '@/lib/complex/portrait';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, FormulaInput, LabeledSlider, LineChart, PortraitKey, useFormula } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';
import { usePalette } from '../shared/usePalette';

/** Walk a circle round a point and count how often the colours go by. */

const VIEW = { re: 0, im: 0, half: 2.5 };
const PRESETS = [
  { label: 'z²(z − 1)/(z + 1)³', value: 'z^2*(z-1)/(z+1)^3' },
  { label: 'z⁵ − 1', value: 'z^5 - 1' },
  { label: '1/(z² + 1)', value: '1/(z^2+1)' },
  { label: 'cos z', value: 'cos(z)' },
];
const N = 240;

export function CountTheTurns() {
  const [f, setF] = useFormula('z^2*(z-1)/(z+1)^3');
  const [c, setC] = useState(cx(0, 0));
  const [r, setR] = useState(0.5);
  const [step, setStep] = useState(0);
  const palette = usePalette();
  const ring = circle(c, r, 64);
  const turns = turnsAlong(f.at, [...ring, ring[0]]);
  // the running angle, unrolled
  const angles: number[] = [];
  let ok = true;
  for (let k = 0; k <= N; k++) {
    const z = add(c, polar(r, (TAU * k) / N));
    const w = f.at(z.re, z.im);
    if (!isFinite2(w) || abs(w) === 0) {
      ok = false;
      break;
    }
    const a = arg(w);
    angles.push(k === 0 ? a : angles[k - 1] + ((((a - angles[k - 1]) % TAU) + 3 * Math.PI) % TAU) - Math.PI);
  }
  const at = Math.round((step / 100) * N);
  const here = add(c, polar(r, (TAU * at) / N));
  const w = f.at(here.re, here.im);
  const known = turns !== null && ok;
  const reach = Math.max(1, Math.abs(turns ?? 0) + 0.6);
  const colour = isFinite2(w) ? phaseCss(arg(w), palette) : '#fff';
  const chart = known ? angles.map((a, k) => [k / N, (a - angles[0]) / TAU] as const) : [];
  const ticks = Array.from({ length: 2 * Math.floor(reach) + 1 }, (_, k) => k - Math.floor(reach)).filter((v) => reach < 6 || v % 2 === 0);
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <Plane
          view={VIEW}
          paint={f}
          label={`Phase portrait of ${f.text} with a circle on it`}
          handles={[{ id: 'c', label: 'The centre of the circle', z: c, onMove: setC, colour: INK.path }]}
          overlay={(pen) => {
            pen.line(circle(c, r, 96), INK.white, { width: 2.5, closed: true, halo: true });
            pen.dot(here, colour, 8);
          }}
        />
        <LineChart
          label="How far f(z) has turned as z goes round the circle"
          series={[{ points: chart, colour: INK.output }, { points: known ? [[at / N, (angles[at] - angles[0]) / TAU]] : [], colour, dots: true, width: 0 }]}
          x={[0, 1]}
          y={[-reach, reach]}
          xTicks={[0, 0.25, 0.5, 0.75, 1]}
          yTicks={ticks}
          marks={[{ y: 0, colour: INK.axis, dash: false }]}
          height={260}
          yLabel="turns made by f(z)"
          xLabel="part of the circle walked"
          formatX={(v) => ({ 0: '0', 0.25: '¼', 0.5: '½', 0.75: '¾', 1: '1' })[v] ?? ''}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} />
        <PortraitKey />
        <LabeledSlider label="walk round" value={step} min={0} max={100} displayValue={`${step}%`} onValueChange={setStep} />
        <LabeledSlider label="radius" value={r} min={0.05} max={2.4} step={0.01} displayValue={formatReal(r)} onValueChange={setR} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={known ? String(turns).replace('-', '−') : '–'} label="whole turns of f(z), zeros inside minus poles inside" />
          <DemoStat value={known ? formatReal((angles[at] - angles[0]) / TAU) : '–'} label="turns so far" />
        </div>
        <DemoCallout>
          {!known
            ? 'The circle runs through a zero, a pole or a jump, so the turns cannot be counted. Move it slightly.'
            : turns === 0
              ? 'The colour wanders and comes back without going right round. Either there is nothing inside, or the zeros and poles inside balance exactly.'
              : turns! > 0
                ? `The colours go by ${turns === 1 ? 'once' : turns === 2 ? 'twice' : `${turns} times`} in the order of the colour wheel. Shrink the circle on to a single point and the count is the order of the zero there.`
                : `The colours go by ${turns === -1 ? 'once' : turns === -2 ? 'twice' : `${-turns!} times`} in the reverse order. That is the mark of a pole.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
