'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { pathThrough } from '@/components/CollatzConjecture/shared/chart';
import { TRUTHS, biasVariance, evalPolynomial } from '@/lib/machine-learning/regression';
import { PlaneView, Legend } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * Refit the same model on many fresh training sets. The spread of the fits is the variance; how
 * far their average sits from the truth is the bias. Expected test error = bias² + variance + noise.
 */

const NOISE = 0.3;
const TRIALS = 40;
const DOMAIN = { x0: -1, x1: 1, y0: -2, y1: 2 };
const f = TRUTHS.wave.f;

export function BiasVarianceDemo() {
  const [degree, setDegree] = useState(3);
  const [n, setN] = useState(20);
  const [seed, setSeed] = useState(1);
  const bv = useMemo(() => biasVariance(f, degree, n, NOISE, TRIALS, seed), [degree, n, seed]);
  const sweep = useMemo(() => Array.from({ length: 13 }, (_, d) => ({ d, ...biasVariance(f, d, n, NOISE, TRIALS, seed + 100) })), [n, seed]);
  const xs = Array.from({ length: 81 }, (_, i) => -0.9 + i * 0.0225);
  const mean = xs.map((x) => bv.fits.reduce((a, c) => a + evalPolynomial(c, x), 0) / bv.fits.length);
  const clip = (v: number) => Math.max(-2.5, Math.min(2.5, v));
  const best = sweep.reduce((b, s) => (s.bias2 + s.variance < b.bias2 + b.variance ? s : b), sweep[0]);
  const total = bv.bias2 + bv.variance + bv.noise;

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <PlaneView domain={DOMAIN} label="Twenty fits from fresh training sets, their average, and the truth">
          {({ sx, sy }) => (
            <g>
              {bv.fits.slice(0, 20).map((c, i) => (
                <path key={i} d={pathThrough(xs.map((x) => [sx(x), sy(clip(evalPolynomial(c, x)))]))} fill="none" stroke={INK.modelDim} strokeWidth={1} />
              ))}
              <path d={pathThrough(xs.map((x) => [sx(x), sy(f(x))]))} fill="none" stroke={INK.truth} strokeWidth={2.5} strokeDasharray="6 4" />
              <path d={pathThrough(xs.map((x, i) => [sx(x), sy(clip(mean[i]))]))} fill="none" stroke={INK.model} strokeWidth={3} />
            </g>
          )}
        </PlaneView>
        <Legend
          items={[
            { colour: INK.modelDim, label: 'fits to 20 different training sets', line: true },
            { colour: INK.model, label: 'their average', line: true },
            { colour: INK.truth, label: 'the truth', line: true, dashed: true },
          ]}
        />
        <LineChart
          label="Bias squared, variance and their sum against the degree"
          series={[
            { points: sweep.map((s) => [s.d, s.bias2]), colour: INK.truth, dots: true },
            { points: sweep.map((s) => [s.d, s.variance]), colour: INK.train, dots: true },
            { points: sweep.map((s) => [s.d, s.bias2 + s.variance + s.noise]), colour: INK.test, dots: true },
          ]}
          logY
          yDomain={[0.001, 10]}
          xLabel="degree"
          yLabel="error"
          vLines={[{ x: degree, colour: INK.pick }]}
          height={190}
        />
        <Legend
          items={[
            { colour: INK.truth, label: 'bias²', line: true },
            { colour: INK.train, label: 'variance', line: true },
            { colour: INK.test, label: 'expected test error', line: true },
          ]}
        />
      </div>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Degree" value={degree} min={0} max={12} onValueChange={(v) => setDegree(Math.round(v))} />
          <LabeledSlider label="Examples per training set" value={n} min={10} max={60} onValueChange={(v) => setN(Math.round(v))} />
        </div>
        <ActionButton onClick={() => setSeed((s) => s + 1)}>Draw new training sets</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={bv.bias2.toFixed(3)} label="bias²" />
          <DemoStat value={bv.variance.toFixed(3)} label="variance" alarming={bv.variance > 0.5} />
          <DemoStat value={total.toFixed(3)} label="expected test error" />
        </div>
        <DemoCallout>
          {bv.bias2 > 2 * bv.variance ? (
            <>
              Degree {degree} is too stiff: the fits agree with one another (variance {bv.variance.toFixed(3)}) but their average misses the wave (bias² {bv.bias2.toFixed(3)}). More
              data will not fix bias; a more flexible model will.
            </>
          ) : bv.variance > 2 * bv.bias2 ? (
            <>
              Degree {degree} is flexible enough that the average fit tracks the wave closely (bias² {bv.bias2.toFixed(3)}), but each fit wobbles with its sample (variance{' '}
              {bv.variance.toFixed(3)}). {n < 40 ? 'More examples per set would calm the wobble.' : ''} The best degree for {n} examples is {best.d}.
            </>
          ) : (
            <>
              Near the sweet spot: bias² {bv.bias2.toFixed(3)} and variance {bv.variance.toFixed(3)} are comparable. The best degree for {n} examples is {best.d}. Change the number of
              examples and see the best degree move.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Averaged over {TRIALS} training sets and x in [−0.9, 0.9]; the noise has variance {(NOISE * NOISE).toFixed(2)}, which no model can remove. Each training set spreads its x
          values across the whole interval.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
