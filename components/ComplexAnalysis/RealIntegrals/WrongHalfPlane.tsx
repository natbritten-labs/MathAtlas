'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, cx, formatComplex, formatReal, polar, scale } from '@/lib/complex/arithmetic';
import { singularitiesOf } from '@/lib/complex/bookkeeping';
import { timesTwoPiI } from '@/lib/complex/contour';
import { formula, type Formula } from '@/lib/complex/formula';
import { arcIntegral, lineIntegral } from '@/lib/complex/realIntegrals';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider, Legend, LineChart, OptionGroup, PortraitKey, tidyZero } from '../shared/kit';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** An oscillating integral: e^(iaz) is tiny in one half-plane and huge in the other. */

const CASES = {
  cos: { label: 'cos(ax)/(1 + x²)', g: '1/(1 + z^2)' },
  sin: { label: 'x sin(ax)/(1 + x²)', g: 'z/(1 + z^2)' },
} as const;
type Id = keyof typeof CASES;
const made = new Map<string, Formula>();
const build = (id: Id, a: number): Formula => {
  const key = `exp(i*(${a})*z)*${CASES[id].g}`;
  if (!made.has(key)) made.set(key, formula(key));
  return made.get(key)!;
};

export function WrongHalfPlane() {
  const [id, setId] = useState<Id>('cos');
  const [a, setA] = useState(1);
  const [side, setSide] = useState<'up' | 'down'>('down');
  const [R, setR] = useState(4);
  const f = build(id, a);
  const sign = side === 'up' ? 1 : -1;
  const line = useMemo(() => lineIntegral(f.at, R), [f, R]);
  const arc = useMemo(() => arcIntegral(f.at, R, sign), [f, R, sign]);
  const curves = useMemo(() => [1, -1].map((s) => Array.from({ length: 49 }, (_, k) => {
    const r = 1.3 + (18.7 * k) / 48;
    return [r, Math.log10(Math.max(1e-9, abs(arcIntegral(f.at, r, s).value)))] as const;
  })), [f]);
  // the largest |f| on the arc, which is where the danger lies
  const peaks = useMemo(() => Array.from({ length: 49 }, (_, k) => {
    const r = 1.3 + (18.7 * k) / 48;
    let top = 0;
    for (let j = 0; j <= 60; j++) {
      const z = polar(r, (sign * Math.PI * j) / 60);
      top = Math.max(top, abs(f.at(z.re, z.im)));
    }
    return [r, Math.log10(Math.max(1e-9, top))] as const;
  }), [f, sign]);
  const pole = singularitiesOf(f, 3).filter((s) => s.kind !== 'removable' && s.z.im * sign > 0);
  const residue = pole.reduce((s, p) => add(s, p.residue), cx(0));
  const total = timesTwoPiI(scale(residue, sign));
  const right = a > 0 ? 'up' : 'down';
  // the integral over the whole line, in closed form: πe^(−|a|), and ±i times it for the second
  const exact = id === 'cos' ? cx(Math.PI * Math.exp(-Math.abs(a))) : cx(0, Math.sign(a) * Math.PI * Math.exp(-Math.abs(a)));
  const arcPath = Array.from({ length: 97 }, (_, k) => polar(R, (sign * Math.PI * k) / 96));
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <Plane view={{ re: 0, im: 0, half: 1.15 * Math.max(R, 3) }} paint={f} label="Phase portrait of the integrand with a half-circle contour" overlay={(pen) => {
          pen.line([cx(-R), cx(R)], INK.output, { width: 3.5, halo: true });
          pen.line(arcPath, INK.path, { width: 3, halo: true });
          for (const s of [cx(0, 1), cx(0, -1)]) pen.dot(s, s.im * sign > 0 ? INK.exact : INK.background, 5);
        }} />
        <LineChart
          label="Size of the integral along each arc against R"
          series={[{ points: curves[0], colour: side === 'up' ? INK.path : 'rgba(253,224,71,0.45)', width: side === 'up' ? 3 : 1.5 }, { points: curves[1], colour: side === 'down' ? INK.path : 'rgba(253,224,71,0.45)', width: side === 'down' ? 3 : 1.5, dash: '6 4' }, { points: peaks, colour: INK.bad, width: 1.5 }]}
          x={[1, 20]}
          y={[-3, 6]}
          xTicks={[1, 5, 10, 15, 20]}
          yTicks={[-2, 0, 2, 4, 6]}
          formatY={(v) => ({ '-2': '0.01', 0: '1', 2: '100', 4: '10⁴', 6: '10⁶' })[v] ?? ''}
          marks={[{ x: R, colour: INK.white }]}
          xLabel="radius R"
          yLabel="size, on a log scale"
          height={260}
        />
      </div>
      <DemoControls>
        <OptionGroup aria-label="Integral" options={(Object.keys(CASES) as Id[]).map((k) => ({ value: k, label: CASES[k].label }))} value={id} onValueChange={setId} />
        <OptionGroup aria-label="Close the contour" options={[{ value: 'up', label: 'Close above' }, { value: 'down', label: 'Close below' }]} value={side} onValueChange={setSide} />
        <LabeledSlider label="a" value={a} min={-3} max={3} step={0.25} displayValue={formatReal(a)} onValueChange={(v) => setA(v === 0 ? 0.25 : v)} />
        <LabeledSlider label="radius R" value={R} min={1.5} max={20} step={0.25} displayValue={formatReal(R)} onValueChange={setR} />
        <Legend items={[[INK.path, 'arc above: solid; arc below: dashed'], [INK.bad, 'largest |f| on the chosen arc'], [INK.output, 'the real line'], [INK.exact, 'the pole inside']]} />
        <PortraitKey />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={formatComplex(tidyZero(line.value, 1e-6), 4)} label="line from −R to R" />
          <DemoStat value={formatComplex(tidyZero(arc.value, 1e-6), 4)} label="arc" alarming={side !== right} />
          <DemoStat value={formatComplex(tidyZero(total, 1e-6), 4)} label={`${side === 'up' ? '' : '−'}2πi × residue`} />
        </div>
        <DemoCallout tone={side === right ? undefined : 'rose'}>
          {side === right
            ? `The right side. Here |e^(iaz)| = e^(−a Im z) is small, the arc dies, and the residue gives ${formatComplex(tidyZero(exact, 1e-6), 5)} for the whole line.${id === 'sin' ? ' The rest of the integrand falls only like 1/R, so it is Jordan’s lemma that kills this arc.' : ''} Its ${id === 'cos' ? 'real' : 'imaginary'} part is the integral of ${CASES[id].label}.`
            : `The wrong side. Line and arc still add up to the residue, exactly as the theorem says, but |e^(iaz)| = e^(−a Im z) grows without bound here (the red line). Huge contributions along the arc almost cancel, and what they leave does not tend to 0 however large R is. Taking ${formatComplex(tidyZero(total, 1e-6), 3)} for the integral over the line would be a mistake. ${a > 0 ? 'Close above' : 'Close below'} instead, or change the sign of a.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
