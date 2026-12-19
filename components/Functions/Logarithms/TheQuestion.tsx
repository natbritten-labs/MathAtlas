'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { show } from '@/lib/functions/format';
import { logBase } from '@/lib/functions/logs';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot, Rule } from '../shared/Plot';
import { Stage } from '../shared/ui';

const BASES = [
  { value: 10, label: 'base 10' },
  { value: 2, label: 'base 2' },
  { value: 3, label: 'base 3' },
  { value: 5, label: 'base 5' },
];

/** log of x: how many times must 1 be multiplied by the base to get x? */
export function TheQuestion() {
  const [base, setBase] = useState(10);
  const [power, setPower] = useState(3);
  // The slider moves in tenths of a power of ten; whole numbers are easier to talk about.
  const raw = 10 ** power;
  const x = raw >= 1 ? Math.round(raw) : Number(raw.toPrecision(2));
  const y = logBase(base, x);
  const whole = Math.floor(y + 1e-12);
  const f = useMemo(() => (v: number) => (v > 0 ? logBase(base, v) : NaN), [base]);
  const reach = Math.max(x * 1.4, 2);
  const chain = Array.from({ length: Math.min(Math.max(whole, 0), 20) }, (_, i) => base ** (i + 1));
  const exact = Math.abs(y - Math.round(y)) < 1e-12;
  return (
    <DemoFrame>
      <Stage>
        <p className="mb-2 px-1 text-center font-mono text-base sm:text-lg">
          {base}
          <sup style={{ color: INK.output }}>?</sup> = <span style={{ color: INK.input }}>{show(x, 6)}</span>
          <span className="mx-3 opacity-50">so</span>? = <span style={{ color: INK.output }}>{show(y, 5)}</span>
        </p>
        <Plot x={[0, reach]} y={[Math.min(-1, y * 1.2), Math.max(2, logBase(base, reach) * 1.12)]} left={42} xLabel="x" label={`The logarithm of x to base ${base}`}>
          {(s) => (
            <>
              <Curve f={f} s={s} width={2.8} />
              <Dots points={chain.map((v, i) => [v, i + 1] as const)} s={s} colour={INK.g} r={4} />
              <Rule s={s} x={x} colour={INK.input} />
              <Rule s={s} y={y} colour={INK.output} />
              <Dots points={[[x, y]]} s={s} colour={INK.output} r={6} />
            </>
          )}
        </Plot>
        <p className="mt-2 px-1 font-mono text-xs leading-relaxed" style={{ color: INK.g }}>
          1{chain.slice(0, 20).map((v) => ` → ${show(v, 7)}`).join('')}
        </p>
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="Base" options={BASES} value={base} onValueChange={setBase} />
        <LabeledSlider label="x" value={power} min={-2} max={6} step={0.05} displayValue={show(x, 7)} onValueChange={setPower} tone="amber" />
        <DemoCallout>
          {x === 1
            ? `No multiplications are needed to get from 1 to 1, so the logarithm of 1 is 0 in every base.`
            : x < 1
              ? `${show(x)} is below 1, so you have to divide by ${base} instead of multiplying, and the logarithm is negative: ${show(y, 4)}.`
              : exact
                ? `Start at 1 and multiply by ${base}, ${Math.round(y) === 1 ? 'once' : `${Math.round(y)} times`}, and you land exactly on ${show(x, 7)}.`
                : `Multiplying 1 by ${base} ${whole === 0 ? 'not even once' : whole === 1 ? 'once' : `${whole} times`} gets to ${show(base ** whole, 7)}; ${whole === 0 ? 'once' : 'one more'} would overshoot to ${show(base ** (whole + 1), 7)}. So the answer lies between ${whole} and ${whole + 1}: it is ${show(y, 5)}.`}
          {base === 10 && x >= 1 && ` The whole part, ${whole}, is one less than the number of digits in ${show(x, 7)}.`}
        </DemoCallout>
        <DemoNote>The cyan dots are whole numbers of multiplications. Move the slider right and the curve hardly climbs, however far it goes.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
