'use client';

import React, { useMemo, useState } from 'react';
import { abs, cx, formatComplex, formatReal, isFinite2, sub } from '@/lib/complex/arithmetic';
import { singularitiesOf } from '@/lib/complex/bookkeeping';
import { circle } from '@/lib/complex/find';
import { residueAt } from '@/lib/complex/series';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, FormulaInput, LabeledSlider, Legend, LineChart, OptionGroup, PortraitKey, tidyZero, useFormula } from '../shared/kit';
import { onlyAnalytic } from '../shared/loops';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** The integral over a circle about a singularity, for every radius at once: a staircase. */

const PRESETS = [
  { label: '1/(z(z − 1)(z + 2))', value: '1/(z*(z-1)*(z+2))' },
  { label: 'eᶻ/z³', value: 'exp(z)/z^3' },
  { label: 'cot z', value: 'cos(z)/sin(z)' },
  { label: 'e^(1/z)', value: 'exp(1/z)' },
  { label: '1/z²', value: '1/z^2' },
];
const WIDE = 3;
const word = (n: number) => ['', 'simple', 'double', 'triple'][n] ?? `order ${n}`;

export function AnyRadius() {
  const [f, setF] = useFormula('1/(z*(z-1)*(z+2))');
  const [which, setWhich] = useState(0);
  const [r, setR] = useState(0.5);
  const list = singularitiesOf(f, 6.5).filter((s) => s.kind !== 'removable').sort((a, b) => abs(a.z) - abs(b.z));
  const choices = list.slice(0, 5);
  const s = choices[Math.min(which, choices.length - 1)];
  const a = s?.z ?? cx(0);
  const far = useMemo(() => list.map((p) => abs(sub(p.z, a))), [list, a]);
  const steps = useMemo(() => Array.from({ length: 121 }, (_, k) => {
    const x = 0.05 + ((WIDE - 0.05) * k) / 120;
    if (far.some((d) => d > 0.01 && Math.abs(d - x) < 0.05)) return { x, v: cx(NaN, NaN) };
    return { x, v: residueAt(f.at, a, x, 512) };
  }), [f, a, far]);
  const good = steps.filter((p) => isFinite2(p.v));
  const reach = Math.max(1.2, ...good.map((p) => 1.2 * Math.max(Math.abs(p.v.re), Math.abs(p.v.im))));
  const here = residueAt(f.at, a, r, 1024);
  const onOne = far.some((d) => d > 0.01 && Math.abs(d - r) < 0.02);
  const others = far.filter((d) => d > 0.01 && d < r).length;
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <Plane view={{ re: a.re, im: a.im, half: 3.2 }} paint={f} label={`Phase portrait of ${f.text} with a circle round a singularity`} overlay={(pen) => {
          pen.line(circle(a, r, 160), INK.path, { closed: true, halo: true });
          for (const p of list) pen.dot(p.z, INK.background, 5);
          if (s) pen.dot(a, INK.exact, 5.5);
        }} />
        <LineChart
          label="The integral over the circle, divided by 2πi, for every radius"
          series={[{ points: steps.map((p) => [p.x, p.v.re] as const), colour: INK.output }, { points: steps.map((p) => [p.x, p.v.im] as const), colour: INK.other, dash: '5 4' }]}
          x={[0, WIDE]}
          y={[-reach, reach]}
          xTicks={[0, 1, 2, 3]}
          yTicks={[-reach / 1.2, 0, reach / 1.2]}
          formatY={(v) => formatReal(v, Math.abs(v) < 10 ? 1 : 0)}
          marks={[{ x: r, colour: INK.path }]}
          xLabel="radius of the circle"
          yLabel="integral ÷ 2πi"
          height={270}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={(v) => {
          setF(v);
          setWhich(0);
        }} presets={PRESETS} check={onlyAnalytic} />
        {choices.length > 1 && <OptionGroup aria-label="Centre the circle on" className="flex-wrap" options={choices.map((p, k) => ({ value: k, label: formatComplex(tidyZero(p.z, 1e-6)) }))} value={Math.min(which, choices.length - 1)} onValueChange={setWhich} />}
        <LabeledSlider label="radius" value={r} min={0.05} max={WIDE} step={0.05} displayValue={formatReal(r)} onValueChange={setR} />
        <Legend items={[[INK.output, 'real part'], [INK.other, 'imaginary part'], [INK.exact, 'the point the circle is centred on']]} />
        <PortraitKey />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={onOne || !isFinite2(here) ? '–' : formatComplex(tidyZero(here, 1e-6), 5)} label="integral ÷ 2πi on this circle" />
          <DemoStat value={s ? formatComplex(tidyZero(s.residue, 1e-6), 5) : 'none'} label={s ? `residue at ${formatComplex(tidyZero(a, 1e-6))}${s.kind === 'pole' ? `, a ${word(s.order)} pole` : s.kind === 'crowded' ? ', where others crowd in' : s.kind === 'branch' ? ', a branch point' : ', essential'}` : 'no singularity found'} />
        </div>
        <DemoCallout tone={onOne ? 'rose' : undefined}>
          {!s
            ? 'This function has no singularity nearby, and its integral over every circle is 0.'
            : onOne
              ? 'The circle passes through another singularity. Change the radius.'
              : others
                ? `The circle now holds ${others + 1} singularities, and the value is the sum of their residues.`
                : 'The line is flat: a circle of radius a twentieth and one nearly as wide as the gap to the next singularity give the same number. That number is the residue.'}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
