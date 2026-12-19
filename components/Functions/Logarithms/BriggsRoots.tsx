'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/lib/functions/format';
import { briggs } from '@/lib/functions/logs';
import { INK } from '../shared/palette';
import { Dots, Plot, Polyline, Rule } from '../shared/Plot';
import { Stage } from '../shared/ui';

const MOST = 54;

/** Find a logarithm with nothing but square roots, the way Henry Briggs did. */
export function BriggsRoots() {
  const [x, setX] = useState(2);
  const [k, setK] = useState(3);
  const steps = useMemo(() => briggs(x, MOST), [x]);
  const truth = Math.log10(x);
  const now = steps[k];
  const places = (estimate: number) => {
    const miss = Math.abs(estimate - truth);
    return miss < 1e-15 ? 15 : Math.min(15, Math.max(0, -Math.log10(miss)));
  };
  return (
    <DemoFrame>
      <Stage>
        <div className="overflow-x-auto px-1 font-mono text-xs leading-relaxed sm:text-sm">
          <p>
            {x}, after {k} square {k === 1 ? 'root' : 'roots'}: <span style={{ color: INK.f }}>{now.x.toFixed(15)}</span>
          </p>
          <p>
            10, after {k} square {k === 1 ? 'root' : 'roots'}: <span style={{ color: INK.g }}>{now.ten.toFixed(15)}</span>
          </p>
          <p className="mt-1">
            ratio of what is left above 1: <span style={{ color: INK.output }}>{fixed(now.estimate, 14)}</span>
          </p>
          <p>
            log of {x}: <span className="opacity-80">{fixed(truth, 14)}</span>
          </p>
        </div>
        <Plot x={[0, MOST]} y={[0, 16]} height={190} xLabel="square roots taken" yLabel="correct decimal places" label="Correct decimal places against square roots taken">
          {(s) => (
            <>
              <Polyline points={steps.map((t) => [t.k, places(t.estimate)] as const)} s={s} colour={INK.output} width={2.2} />
              <Rule s={s} x={k} colour={INK.input} />
              <Dots points={[[k, places(now.estimate)]]} s={s} colour={INK.output} r={6} />
            </>
          )}
        </Plot>
      </Stage>
      <DemoControls>
        <LabeledSlider label="Square roots taken" value={k} min={0} max={MOST} displayValue={k} onValueChange={setK} tone="amber" />
        <LabeledSlider label="Find the logarithm of" value={x} min={2} max={99} displayValue={x} onValueChange={setX} />
        <DemoCallout>
          {x === 10
            ? 'The logarithm of 10 is 1 by definition, so the two numbers stay equal all the way down and their ratio is always 1. Try another number.'
            : k === 0
            ? `Before any roots, the ratio is just ${x - 1} ÷ 9, a poor guess at the logarithm.`
            : `The logarithm of a square root is half the logarithm. After ${k} ${k === 1 ? 'halving' : 'halvings'} both numbers are ${k < 6 ? 'nearer to 1' : 'very close to 1'}, where logarithms are in proportion to the distance from 1. Comparing the two distances gives ${fixed(now.estimate, 6)}, right to about ${Math.floor(places(now.estimate))} decimal ${Math.floor(places(now.estimate)) === 1 ? 'place' : 'places'}.`}
        </DemoCallout>
        <DemoNote>
          Briggs took 54 square roots of 10, one after another, by hand. The sums here are done in 40-digit whole numbers, because ordinary computer arithmetic keeps 16 digits and would lose the tiny distances. The check stops at 15 places.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
