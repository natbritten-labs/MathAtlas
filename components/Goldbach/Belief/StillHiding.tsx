'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { logExpectedFailures } from '@/lib/goldbach/model';
import { Board, Key, Plot, pathThrough, superscript, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const LO = 2;
const HI = 20;
const CHECKED = Math.log10(4e18);
/** log₁₀ of the number of zeros after the decimal point. */
const zeros = (e: number) => Math.log10(Math.max(1, -logExpectedFailures(10 ** e)));

/** If primes were random, how many exceptions should we still expect beyond what has been checked? */
export function StillHiding() {
  const [e10, setE] = useState(40);
  const e = e10 / 10;
  const N = 10 ** e;
  const log = logExpectedFailures(N);
  const curve = Array.from({ length: 181 }, (_, i) => LO + (i * (HI - LO)) / 180);
  const near = Math.abs(e - 18.6) < 0.01;

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={320}
          x={[LO, HI]}
          y={[0, 18]}
          xTicks={[2, 5, 10, 15, 20]}
          yTicks={[0, 3, 6, 9, 12, 15, 18]}
          formatX={(v) => `10${superscript(v)}`}
          formatY={(v) => (v === 0 ? '1' : `10${superscript(v)}`)}
          xLabel="every even number checked up to here"
          yLabel="zeros after the point, expected exceptions"
          label={`If primes were random, checking up to ${N.toExponential(1)} would leave an expected number of exceptions with about ${Math.round(-log)} zeros after the decimal point.`}
        >
          {({ x, y, box }) => (
            <>
              <path d={pathThrough(curve.map((c) => [x(c), y(zeros(c))] as const))} fill="none" stroke={INK.model} strokeWidth={3} />
              <line x1={x(CHECKED)} x2={x(CHECKED)} y1={box.top} y2={box.bottom} stroke={INK.good} strokeWidth={2} strokeDasharray="5 4" />
              <circle cx={x(e)} cy={y(zeros(e))} r={7} fill={INK.picked} />
            </>
          )}
        </Plot>
        <Key items={[[INK.model, 'random model'], [INK.good, <span key="checked">really checked: 4 × 10<sup>18</sup></span>], [INK.picked, 'your choice']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Suppose we had checked every even number up to" value={e10} displayValue={e < 6 ? whole(Math.round(N)) : N.toExponential(1).replace('e+', ' × 10^')} min={LO * 10} max={HI * 10} onValueChange={setE} />
        <ActionButton onClick={() => setE(186)}>What has really been checked</ActionButton>
        <DemoStat value={-log < 6 ? `about ${(10 ** log).toPrecision(2)}` : `below 1 in 10^(${-log < 1e6 ? Math.floor(-log) : `10^${Math.floor(Math.log10(-log))}`})`} label="exceptions expected further out, in the random model" tone="violet" className="[&>div:first-child]:whitespace-normal" />
        <DemoCallout>
          {near
            ? 'With 4 × 10^18 checked, the expected number of exceptions beyond is a decimal point followed by hundreds of trillions of zeros. That explains why people believe the conjecture. It proves nothing, because primes are not random.'
            : log > -2.5
              ? 'After checking so few numbers, a random world could still have an exception ahead. Move the slider and watch how quickly that chance goes away.'
              : 'Raise the limit a little and the number of zeros multiplies. A larger even number has more chances to split, and it needs every one of them to fail.'}
        </DemoCallout>
        <DemoNote>In the model an even number n has about n/(log n)² chances to split, so it fails with probability about e to the power −n/(log n)². The curve adds these up over every even number past your limit.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
