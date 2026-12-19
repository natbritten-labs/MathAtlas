'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { averageRate, findFeatures } from '@/lib/functions/graphs';
import { show } from '@/lib/functions/format';
import { INK } from '../shared/palette';
import { Curve, Dots, Handle, Plot } from '../shared/Plot';
import { FormulaField, Key, Stage, useFormula } from '../shared/ui';

const [LO, HI] = [-5, 5];
const list = (xs: readonly number[], none: string) => (xs.length === 0 ? none : xs.length > 4 ? `${xs.slice(0, 4).map((v) => show(Number(v.toFixed(4)), 3)).join(', ')} and ${xs.length - 4} more` : xs.map((v) => show(Number(v.toFixed(4)), 3)).join(', '));

/** Zeros, peaks, troughs and average rate of change, found on any formula. */
export function GraphReader() {
  const formula = useFormula('x^3/4 - 3x');
  const [a, setA] = useState(-2);
  const [b, setB] = useState(1);
  const found = useMemo(() => findFeatures(formula.f, LO, HI), [formula.f]);
  const [ya, yb] = [formula.f(a), formula.f(b)];
  const rate = a === b ? NaN : averageRate(formula.f, a, b);
  const trends = found.trends.slice(0, 5);
  const word = { rises: 'rises', falls: 'falls', level: 'stays level' };
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[LO, HI]} y={[-8, 8]} label={`Graph of ${formula.text} with its zeros, peaks and troughs marked`}>
          {(s) => (
            <>
              <Curve f={formula.f} s={s} />
              {Number.isFinite(rate) && (
                <line clipPath={s.clip} x1={s.x(LO)} x2={s.x(HI)} y1={s.y(ya + rate * (LO - a))} y2={s.y(ya + rate * (HI - a))} stroke={INK.input} strokeWidth={1.6} strokeDasharray="6 4" />
              )}
              <Dots points={found.zeros.map((z) => [z, 0] as const)} s={s} colour={INK.g} r={5} />
              <Dots points={found.peaks} s={s} colour={INK.output} r={5} />
              <Dots points={found.troughs} s={s} colour={INK.bad} r={5} />
              <Handle s={s} x={a} y={Number.isFinite(ya) ? Math.max(-8, Math.min(8, ya)) : 0} lock="x" step={0.25} r={6} onMove={(x) => setA(x)} label="First point" />
              <Handle s={s} x={b} y={Number.isFinite(yb) ? Math.max(-8, Math.min(8, yb)) : 0} lock="x" step={0.25} r={6} onMove={(x) => setB(x)} label="Second point" />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.g, label: 'zero', dot: true },
            { colour: INK.output, label: 'peak', dot: true },
            { colour: INK.bad, label: 'trough', dot: true },
            { colour: INK.input, label: 'line through your two points', dashed: true },
          ]}
        />
      </Stage>
      <DemoControls>
        <FormulaField
          formula={formula}
          label="Formula"
          presets={['x^3/4 - 3x', '3 sin(2x)', 'x^2 - 4', '5 - |x|', '8/(x^2 + 1) - 2', '1/x', '2^x - 4']}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={found.flatZero ? 'endless' : found.zeros.length} label={found.flatZero ? 'Zeros: a whole stretch of the axis' : `Zeros: ${list(found.zeros, 'none here')}`} tone="cyan" />
          <DemoStat value={found.peaks.length} label={`Peaks at x = ${list(found.peaks.map((p) => p[0]), 'none')}`} tone="emerald" />
          <DemoStat value={found.troughs.length} label={`Troughs at x = ${list(found.troughs.map((p) => p[0]), 'none')}`} tone="rose" />
          <DemoStat value={show(rate, 3)} label="Average rate between your points" tone="amber" />
        </div>
        <DemoCallout>
          {Number.isFinite(rate)
            ? `From x = ${show(a)} to x = ${show(b)} the height goes from ${show(ya, 3)} to ${show(yb, 3)}: on average it ${rate === 0 ? 'neither gains nor loses' : `${rate > 0 ? 'gains' : 'loses'} ${show(Math.abs(rate), 3)} for each step of 1 to the right`}. `
            : a === b
              ? 'Your two points are in the same place, so there is no change to average. Move one of them. '
              : 'One of your points has fallen where the formula has no value. Move it to see a rate. '}
          {trends.length > 0 &&
            `Reading left to right, the curve ${trends.map((t) => `${word[t.direction]} to x = ${show(Number(t.to.toFixed(3)), 3)}`).join(', then ')}${found.trends.length > 5 ? ', and so on' : ''}.`}
        </DemoCallout>
        <DemoNote>Drag the two yellow points along the curve. Zeros are found where the curve crosses or touches height 0, between x = −5 and 5.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
