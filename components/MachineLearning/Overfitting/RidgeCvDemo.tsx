'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { pathThrough } from '@/components/CollatzConjecture/shared/chart';
import { TRUTHS, evalPolynomial, fitPolynomial, kFoldError, meanSquaredError, sampleCurve } from '@/lib/machine-learning/regression';
import { shuffleInPlace } from '@/lib/machine-learning/datasets';
import { mulberry32 } from '@/lib/rl/random';
import { PlaneView, Legend } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * A degree-12 polynomial tamed by a ridge penalty λ Σ cₖ². The penalty strength is chosen by
 * 5-fold cross-validation using only the training data; the test error, which the procedure
 * never sees, shows whether the choice was good.
 */

const DEGREE = 12;
const LOGS = Array.from({ length: 33 }, (_, i) => -8 + i * 0.25);
const DOMAIN = { x0: -1.05, x1: 1.05, y0: -2, y1: 2 };
const f = TRUTHS.wave.f;

export function RidgeCvDemo() {
  const [seed, setSeed] = useState(4);
  const [li, setLi] = useState(0);
  const train = useMemo(() => shuffleInPlace(sampleCurve(f, 25, 0.3, seed), mulberry32(seed)), [seed]);
  const test = useMemo(() => sampleCurve(f, 400, 0.3, seed + 500), [seed]);
  const curve = useMemo(
    () =>
      LOGS.map((lg) => {
        const lambda = 10 ** lg;
        const c = fitPolynomial(train, DEGREE, lambda);
        return {
          lg,
          cv: kFoldError(train, 5, (tr) => {
            const cc = fitPolynomial(tr, DEGREE, lambda);
            return (x) => evalPolynomial(cc, x);
          }),
          test: meanSquaredError(test, (x) => evalPolynomial(c, x)),
          train: meanSquaredError(train, (x) => evalPolynomial(c, x)),
        };
      }),
    [train, test],
  );
  const chosen = curve.reduce((b, c) => (c.cv < b.cv ? c : b), curve[0]);
  const bestTest = curve.reduce((b, c) => (c.test < b.test ? c : b), curve[0]);
  const here = curve[li];
  const coef = fitPolynomial(train, DEGREE, 10 ** here.lg);
  const size = Math.hypot(...coef.slice(1));
  const xs = Array.from({ length: 211 }, (_, i) => -1.05 + i * 0.01);

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView domain={DOMAIN} label="Training points, test points and the ridge-regularised fit">
          {({ sx, sy }) => (
            <g>
              {test.slice(0, 60).map((p, i) => (
                <circle key={`t${i}`} cx={sx(p.x)} cy={sy(p.y)} r={3} fill={INK.background} stroke={INK.test} strokeWidth={1.5} />
              ))}
              <path d={pathThrough(xs.map((x) => [sx(x), sy(Math.max(-3, Math.min(3, evalPolynomial(coef, x))))]))} fill="none" stroke={INK.model} strokeWidth={2.5} />
              {train.map((p, i) => (
                <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={4.5} fill={INK.train} />
              ))}
            </g>
          )}
        </PlaneView>
        <LineChart
          label="Cross-validation, test and training error against the penalty strength"
          series={[
            { points: curve.map((c) => [c.lg, c.train]), colour: INK.train },
            { points: curve.map((c) => [c.lg, c.cv]), colour: INK.model, width: 2.5 },
            { points: curve.map((c) => [c.lg, c.test]), colour: INK.test },
          ]}
          logY
          yDomain={[0.01, 10]}
          xLabel="log₁₀ λ"
          yLabel="mean squared error"
          formatX={(v) => String(v)}
          vLines={[
            { x: here.lg, colour: INK.pick },
            { x: chosen.lg, colour: INK.model, label: 'CV pick' },
          ]}
          height={200}
        />
        <Legend
          items={[
            { colour: INK.train, label: 'training error', line: true },
            { colour: INK.model, label: '5-fold cross-validation', line: true },
            { colour: INK.test, label: 'test error (never used)', line: true },
          ]}
        />
      </div>
      <DemoControls>
        <LabeledSlider label="Penalty λ" value={li} displayValue={`10^${here.lg}`} min={0} max={LOGS.length - 1} onValueChange={(v) => setLi(Math.round(v))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setLi(LOGS.indexOf(chosen.lg))}>
            Use the cross-validated λ
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New data</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={here.cv.toFixed(3)} label="cross-validation error" />
          <DemoStat value={here.test.toFixed(3)} label="test error" alarming={here.test > 0.5} />
          <DemoStat value={size.toFixed(1)} label="size of the coefficients" />
        </div>
        <DemoCallout>
          {here.lg <= -7 ? (
            <>
              Almost no penalty: the degree-{DEGREE} curve threads the 25 training points with coefficients of size {size.toFixed(0)}, and swings wildly between them. Test error{' '}
              {here.test.toFixed(2)}.
            </>
          ) : here.lg >= 1 ? (
            <>A heavy penalty squashes every coefficient toward zero and the curve flattens toward a constant: underfitting, from the other side.</>
          ) : here === chosen ? (
            <>
              This is cross-validation&apos;s choice, made from the training points alone. Its test error {here.test.toFixed(3)} is{' '}
              {here.test <= bestTest.test * 1.15 ? 'within a whisker of' : 'not far from'} the best achievable on this test set, {bestTest.test.toFixed(3)}.
            </>
          ) : (
            <>
              λ = 10<sup>{here.lg}</sup>: the penalty trades a little training error ({here.train.toFixed(3)}) for a calmer curve. Cross-validation would pick 10
              <sup>{chosen.lg}</sup>.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Cross-validation splits the 25 training points into 5 groups, fits on 4 and scores on the fifth, in turn. The intercept is not penalised.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
