'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, show } from '@/lib/functions/format';
import { compounded, compoundingSteps, doublingTime } from '@/lib/functions/growth';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot, Polyline } from '../shared/Plot';
import { Key, Stage } from '../shared/ui';

const OFTEN = [
  { n: 1, name: 'once a year' },
  { n: 2, name: 'twice a year' },
  { n: 4, name: 'every quarter' },
  { n: 12, name: 'every month' },
  { n: 52, name: 'every week' },
  { n: 365, name: 'every day' },
  { n: 8760, name: 'every hour' },
  { n: 31_536_000, name: 'every second' },
];

/** Split a year's interest into more and more payments and watch where the total stops. */
export function CompoundingToE() {
  const [rate, setRate] = useState(100);
  const [pick, setPick] = useState(1);
  const r = rate / 100;
  const { n, name } = OFTEN[pick];
  const steps = useMemo(() => compoundingSteps(r, Math.min(n, 365), 1), [r, n]);
  const limit = Math.exp(r);
  const total = compounded(r, n);
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[0, 1.03]} y={[1 - 0.02 * r, 1 + (limit - 1) * 1.12]} xLabel="years" formatY={(v) => `$${fixed(v, 2)}`} left={50} label={`One dollar growing for a year with interest added ${name}`}>
          {(s) => (
            <>
              <Curve f={(t) => Math.exp(r * t)} to={1} s={s} colour={INK.fit} width={2} dash="6 4" />
              <Polyline points={steps} s={s} colour={INK.f} width={2.4} />
              <Dots points={[[1, total]]} s={s} colour={INK.output} r={6} />
            </>
          )}
        </Plot>
        <Key
          items={[
            { colour: INK.f, label: `interest added ${name}` },
            { colour: INK.fit, label: 'added at every instant', dashed: true },
          ]}
        />
        <table className="mt-2 w-full font-mono text-xs tabular-nums sm:text-sm">
          <tbody>
            {OFTEN.map((o, i) => (
              <tr key={o.n} style={{ color: i === pick ? INK.f : undefined, opacity: i <= pick ? 1 : 0.35 }}>
                <td className="py-0.5 pl-1">{o.name}</td>
                <td className="py-0.5 pr-1 text-right">{i <= pick ? `$${fixed(compounded(r, o.n), 6)}` : '·'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Stage>
      <DemoControls>
        <LabeledSlider label="How often interest is added" value={pick} min={0} max={OFTEN.length - 1} displayValue={name} onValueChange={setPick} />
        <LabeledSlider label="Interest for the year" value={rate} min={1} max={100} displayValue={`${rate}%`} onValueChange={setRate} />
        <DemoCallout>
          {n === 1 ? `One payment of ${rate}% turns $1 into $${fixed(total, 2)}.` : `${n.toLocaleString('en-US')} payments of ${show(rate / n, 3)}% each turn $1 into $${fixed(total, 6)}.`}{' '}
          {rate === 100
            ? `However often you pay, the total never passes 2.718281828…, the number called e.`
            : `However often you pay, the total never passes ${fixed(limit, 6)}, which is e to the power ${show(r)}.`}{' '}
          At {rate}% added once a year, money doubles in {rate === 100 ? 'one year' : `${show(doublingTime(r), 3)} years`}.
        </DemoCallout>
        <DemoNote>The steps are drawn one by one up to daily payments; beyond that they are too fine to see.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
