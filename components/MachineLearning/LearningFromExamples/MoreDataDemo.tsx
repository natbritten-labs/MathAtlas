'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { TRUTHS, evalPolynomial, fitPolynomial, meanSquaredError, sampleCurve, type TruthKind } from '@/lib/machine-learning/regression';
import { mulberry32 } from '@/lib/rl/random';
import { LineChart } from '../shared/charts';
import { Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';

/**
 * Learning curves: for a fixed model, the average training and test error as the number of
 * examples grows, each point averaged over fresh samples.
 */

const SIZES = [4, 6, 8, 10, 14, 20, 30, 45, 70, 100, 150, 200];
const NOISE = 0.25;

function learningCurve(truth: TruthKind, degree: number, trials: number) {
  const f = TRUTHS[truth].f;
  const rng = mulberry32(17 + degree);
  const test = sampleCurve(f, 400, NOISE, 999);
  return SIZES.map((n) => {
    let tr = 0;
    let te = 0;
    for (let t = 0; t < trials; t++) {
      const data = sampleCurve(f, n, NOISE, rng);
      const c = fitPolynomial(data, degree);
      tr += meanSquaredError(data, (x) => evalPolynomial(c, x));
      te += Math.min(10, meanSquaredError(test, (x) => evalPolynomial(c, x)));
    }
    return { n, train: tr / trials, test: te / trials };
  });
}

export function MoreDataDemo() {
  const [degree, setDegree] = useState(5);
  const [truth, setTruth] = useState<TruthKind>('wave');
  const curve = useMemo(() => learningCurve(truth, degree, 24), [truth, degree]);
  const [pick, setPick] = useState(4);
  const p = curve[Math.min(curve.length - 1, pick)];
  const floor = NOISE * NOISE;
  const gap = p.test - p.train;

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <LineChart
          label="Average training and test error against the number of training examples"
          series={[
            { points: curve.map((c) => [Math.log10(c.n), c.train]), colour: INK.train, dots: true },
            { points: curve.map((c) => [Math.log10(c.n), c.test]), colour: INK.test, dots: true },
            { points: [[Math.log10(4), floor], [Math.log10(200), floor]], colour: INK.truth, dashed: true },
          ]}
          logY
          yDomain={[0.005, 10]}
          xLabel="training examples"
          yLabel="mean squared error"
          formatX={(v) => String(Math.round(10 ** v))}
          vLines={[{ x: Math.log10(p.n), colour: INK.pick }]}
          height={(w) => Math.min(280, w * 0.65)}
        />
        <Legend
          items={[
            { colour: INK.train, label: 'training error', line: true },
            { colour: INK.test, label: 'test error', line: true },
            { colour: INK.truth, label: 'noise floor σ² = 0.0625', line: true, dashed: true },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup<TruthKind>
          aria-label="Hidden function"
          value={truth}
          onValueChange={setTruth}
          options={(Object.keys(TRUTHS) as TruthKind[]).map((k) => ({ value: k, label: TRUTHS[k].label }))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Degree of the model" value={degree} min={1} max={12} onValueChange={(v) => setDegree(Math.round(v))} />
          <LabeledSlider label="Look at" value={pick} displayValue={`${p.n} examples`} min={0} max={SIZES.length - 1} onValueChange={(v) => setPick(Math.round(v))} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={p.train.toFixed(3)} label="average training error" />
          <DemoStat value={p.test.toFixed(3)} label="average test error" alarming={p.test > 1} />
          <DemoStat value={gap.toFixed(3)} label="gap between them" />
        </div>
        <DemoCallout>
          {p.n <= degree + 1 ? (
            <>
              With {p.n} examples and {degree + 1} adjustable numbers the model can fit the training set almost exactly, so the training error sits far below the noise floor while
              the test error is large. The model has more freedom than the data can pin down.
            </>
          ) : gap < 0.02 ? (
            <>
              With {p.n} examples the two errors have nearly met. More data will not help much now: what remains is the noise floor plus whatever the degree-{degree} model
              cannot represent{p.test > floor * 1.5 ? ', which here is still a lot: try a higher degree' : ''}.
            </>
          ) : (
            <>
              With {p.n} examples the test error is {(p.test / Math.max(p.train, 1e-9)).toFixed(1)} times the training error. Each extra example narrows the gap: the training error
              rises toward the noise floor as memorising gets harder, and the test error falls as the fit stops chasing noise.
            </>
          )}
        </DemoCallout>
        <DemoNote>Each point averages 24 fresh training sets, scored on the same 400 test examples. Test errors are capped at 10 per fit so one wild curve cannot dominate.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
