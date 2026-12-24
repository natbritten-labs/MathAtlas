'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { sieveTheSum } from '@/lib/goldbach/sieve';
import { Board, Key, Plot, superscript, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

/** Strike out every pair with a small prime factor on either side, one prime at a time. */
export function SieveThePairs() {
  const [e, setE] = useState(40);
  const [k, setK] = useState(4);
  const n = 2 * Math.round(10 ** (e / 10) / 2);
  const { steps } = useMemo(() => sieveTheSum(n), [n]);
  const i = Math.min(k, steps.length - 1);
  const s = steps[i];
  const end = steps[steps.length - 1];
  const done = i === steps.length - 1;
  const lx = (z: number) => Math.log10(Math.max(1, z));
  const xMax = lx(end.z) * 1.04;
  const yMin = Math.floor(Math.log10(Math.max(1, Math.min(end.left, end.predicted))));
  const yMax = Math.log10(n) + 0.1;
  const step = (key: 'left' | 'predicted') => (x: (v: number) => number, y: (v: number) => number) =>
    steps.map((t, j) => `${j ? `H${x(lx(t.z))}V` : `M${x(lx(t.z))},`}${y(Math.log10(Math.max(1, t[key])))}`).join('');

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={320}
          x={[0, xMax]}
          y={[yMin, yMax]}
          xTicks={[1, 2, 5, 10, 20, 50, 100, 200, 400].map(lx).filter((v) => v <= xMax)}
          yTicks={[1, 2, 3, 4, 5].filter((v) => v >= yMin && v <= yMax)}
          formatX={(v) => String(Math.round(10 ** v))}
          formatY={(v) => `10${superscript(v)}`}
          xLabel="sieved by every prime up to z"
          yLabel="pairs left"
          label={`Sieving pairs that add to ${n}. After the primes up to ${s.z}, ${s.left} are left; the product formula gives ${s.predicted.toFixed(0)}.`}
        >
          {({ x, y }) => (
            <>
              <path d={step('predicted')(x, y)} fill="none" stroke={INK.model} strokeWidth={2} strokeDasharray="6 4" />
              <path d={step('left')(x, y)} fill="none" stroke={INK.sum} strokeWidth={2.5} />
              <circle cx={x(lx(s.z))} cy={y(Math.log10(Math.max(1, s.left)))} r={6} fill={INK.picked} />
            </>
          )}
        </Plot>
        <Key items={[[INK.sum, 'pairs really left'], [INK.model, 'product formula: what the sieve expects'], [INK.picked, 'where you are']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Even number n" value={e} displayValue={whole(n)} min={20} max={52} onValueChange={setE} />
        <LabeledSlider label="Sieve by the first primes" value={i} displayValue={i ? `${i}, up to ${s.z}` : 'none yet'} min={0} max={steps.length - 1} onValueChange={setK} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={whole(s.left)} label="ordered pairs left" />
          <DemoStat value={s.predicted.toFixed(s.predicted < 100 ? 1 : 0)} label="expected by the formula" tone="violet" />
          <DemoStat value={`${s.left ? (s.predicted / s.left).toFixed(2) : '–'}×`} label="formula against truth" />
        </div>
        <DemoCallout>
          {done
            ? `The sieve is finished: every number left is prime, apart from 1. The formula gives ${end.left ? `${(end.predicted / end.left).toFixed(2)} times` : 'more than'} the true count. That may look fine at this size, but as n grows the ratio creeps up towards 1.26. The primes near √n do not strike independently, so the formula is wrong in the long run.`
            : i === 0
              ? 'Every way to write n as a sum of two whole numbers is still here. Start sieving.'
              : s.z ** 3 < n
                ? `With small primes the formula and the truth agree closely. This part can be proved for every n. But numbers with factors just above ${s.z} are still in the pile.`
                : `Now the steps are small and the errors add up. A proof loses control about here, well before the sieve reaches √n ≈ ${Math.round(Math.sqrt(n))}.`}
        </DemoCallout>
        <DemoNote>For a prime q the sieve removes one remainder class when q divides n and two when it does not.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
