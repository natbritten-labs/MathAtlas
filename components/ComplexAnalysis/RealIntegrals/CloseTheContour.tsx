'use client';

import React, { useMemo, useState } from 'react';
import { abs, add, cx, formatComplex, formatReal, formatTiny, polar, scale } from '@/lib/complex/arithmetic';
import { singularitiesOf } from '@/lib/complex/bookkeeping';
import { integrateReal, timesTwoPiI } from '@/lib/complex/contour';
import { arcIntegral, lineIntegral } from '@/lib/complex/realIntegrals';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, FormulaInput, LabeledSlider, Legend, LineChart, OptionGroup, PortraitKey, tidyZero, TwoSides, useFormula } from '../shared/kit';
import { onlyAnalytic } from '../shared/loops';
import { INK } from '../shared/palette';
import { Plane } from '../shared/Plane';

/** ∫ f(x) dx over the whole line: close with a half circle, above or below, and see what the arc is worth. */

const PRESETS = [
  { label: '1/(1 + z²)', value: '1/(1 + z^2)' },
  { label: '1/(1 + z⁴)', value: '1/(1 + z^4)' },
  { label: 'z²/(z² + 1)²', value: 'z^2/(z^2 + 1)^2' },
  { label: '1/((z² + 1)(z − 2i))', value: '1/((z^2 + 1)*(z - 2i))' },
  { label: 'z/(1 + z²)', value: 'z/(1 + z^2)' },
];

export function CloseTheContour() {
  const [f, setF] = useFormula('1/(1 + z^4)');
  const [side, setSide] = useState<'up' | 'down'>('up');
  const [logR, setLogR] = useState(0.5);
  const R = 10 ** logR;
  const list = singularitiesOf(f, 7).filter((s) => s.kind !== 'removable');
  const onLine = list.some((s) => Math.abs(s.z.im) < 1e-6);
  const within = list.filter((s) => abs(s.z) < R && (side === 'up' ? s.z.im > 0 : s.z.im < 0));
  const onArc = list.some((s) => Math.abs(abs(s.z) - R) < 0.02 * R && (side === 'up' ? s.z.im > 0 : s.z.im < 0));
  const sign = side === 'up' ? 1 : -1;
  const line = useMemo(() => lineIntegral(f.at, R), [f, R]);
  const arc = useMemo(() => arcIntegral(f.at, R, sign), [f, R, sign]);
  // over the whole line, with x = t/(1 − t²)
  const direct = useMemo(() => integrateReal((t) => {
    const u = 1 - t * t;
    if (u < 1e-9) return cx(0);
    return scale(f.at(t / u, 0), (1 + t * t) / (u * u));
  }, -1, 1, 1e-9), [f]);
  const curve = useMemo(() => Array.from({ length: 41 }, (_, k) => {
    const l = k / 20;
    return [l, Math.log10(Math.max(1e-9, abs(arcIntegral(f.at, 10 ** l, sign).value)))] as const;
  }), [f, sign]);
  const total = timesTwoPiI(scale(within.reduce((s, p) => add(s, p.residue), cx(0)), sign));
  const ok = !onLine && !onArc && line.ok && arc.ok;
  const dies = curve[40][1] < curve[20][1] - 0.7;
  const half = 1.25 * R;
  const arcPath = Array.from({ length: 97 }, (_, k) => polar(R, (sign * Math.PI * k) / 96));
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <Plane view={{ re: 0, im: 0, half }} paint={f} label={`Phase portrait of ${f.text} with a half-circle contour`} overlay={(pen) => {
          pen.line([cx(-R), cx(R)], INK.output, { width: 3.5, halo: true });
          pen.line(arcPath, INK.path, { width: 3, halo: true });
          pen.arrow(cx(-0.1 * R), cx(0.1 * R), INK.output, 2);
          pen.arrow(arcPath[45], arcPath[50], INK.path, 2);
          for (const s of list) pen.dot(s.z, within.includes(s) ? INK.exact : INK.background, 5);
        }} />
        <LineChart
          label="Size of the arc’s share against R"
          series={[{ points: curve, colour: INK.path }]}
          x={[0, 2]}
          y={[-5, 2]}
          xTicks={[0, 1, 2]}
          yTicks={[-4, -2, 0, 2]}
          formatX={(v) => ['1', '10', '100'][v] ?? ''}
          formatY={(v) => ({ '-4': '10⁻⁴', '-2': '0.01', 0: '1', 2: '100' })[v] ?? ''}
          marks={[{ x: logR, colour: INK.white }]}
          xLabel="radius R"
          yLabel="|integral along the arc|"
          height={260}
        />
      </div>
      <DemoControls>
        <FormulaInput formula={f} onChange={setF} presets={PRESETS} check={onlyAnalytic} />
        <OptionGroup aria-label="Close the contour" options={[{ value: 'up', label: 'Close above' }, { value: 'down', label: 'Close below' }]} value={side} onValueChange={setSide} />
        <LabeledSlider label="radius R" value={logR} min={0} max={2} step={0.02} displayValue={formatReal(R, R < 10 ? 2 : 1)} onValueChange={setLogR} />
        <Legend items={[[INK.output, 'along the real line'], [INK.path, 'back along the arc'], [INK.exact, 'poles inside']]} />
        <PortraitKey />
        <div className="space-y-1 rounded-lg p-3 font-mono text-xs leading-relaxed sm:text-sm" style={{ background: INK.background }}>
          <div style={{ color: INK.output }}>line&nbsp; {ok ? formatComplex(tidyZero(line.value, 1e-6), 5) : '–'}</div>
          <div style={{ color: INK.path }}>arc&nbsp;&nbsp; {ok ? formatComplex(tidyZero(arc.value, 1e-6), 5) : '–'}</div>
        </div>
        <TwoSides left={ok ? add(line.value, arc.value) : null} right={ok ? total : null} leftLabel="line + arc" rightLabel={`${side === 'up' ? '' : '−'}2πi × residues inside`} />
        <DemoCallout tone={onLine || !dies ? 'rose' : undefined}>
          {onLine
            ? 'There is a pole on the real line itself, so the real integral does not converge. Choose another function.'
            : onArc
              ? 'The arc runs through a pole. Change R.'
              : !dies
                ? 'This arc does not die. Its share does not tend to 0, because f falls too slowly: like 1/R, while the arc grows like R. The line alone is then not equal to the residues.'
                : abs(arc.value) > 0.02
                  ? 'Line and arc together match the residues already. Now widen the half circle: the arc’s share melts away, and the line is left holding the whole answer.'
                  : `The arc is worth only ${formatTiny(abs(arc.value))}. So the integral over the whole line is ${formatComplex(tidyZero(total, 1e-6), 5)}. Adding up the real line directly gives ${direct.ok ? formatComplex(tidyZero(direct.value, 1e-6), 5) : 'no reliable value'}.`}
        </DemoCallout>
        <DemoNote>Closing below runs the loop clockwise, which gives the minus sign. Both choices must agree whenever both arcs die.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
