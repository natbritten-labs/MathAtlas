'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { pathThrough } from '@/components/CollatzConjecture/shared/chart';
import { TRUTHS, doubleDescent, randomFeatures, sampleCurve } from '@/lib/machine-learning/regression';
import { dot, leastSquares, pseudoInverseSolve } from '@/lib/machine-learning/linalg';
import { PlaneView, Legend } from '../shared/PlaneView';
import { LineChart } from '../shared/charts';
import { INK } from '../shared/palette';

/**
 * Least squares on p random ReLU features of x, with n training points. As p passes n the fit
 * first interpolates the data (test error explodes), then, choosing the smallest-norm
 * interpolant among infinitely many, gets better again: double descent.
 */

const PS = [2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 19, 20, 21, 22, 24, 27, 30, 35, 40, 50, 65, 80, 100, 130, 170, 220, 300, 400];
const SEEDS = 10;
const DOMAIN = { x0: -1.05, x1: 1.05, y0: -2.2, y1: 2.2 };
const f = TRUTHS.wave.f;

export function DoubleDescentDemo() {
  const [seed, setSeed] = useState(5);
  const [ridge, setRidge] = useState<'none' | 'small'>('none');
  const [pi, setPi] = useState(PS.indexOf(20));
  const n = 20;
  const train = useMemo(() => sampleCurve(f, n, 0.2, seed, true), [seed]);
  const test = useMemo(() => sampleCurve(f, 300, 0.2, seed + 1000), [seed]);
  const lambda = ridge === 'none' ? 0 : 1e-2;
  const curve = useMemo(() => doubleDescent(train, test, PS, lambda, SEEDS, 1), [train, test, lambda]);
  const p = PS[pi];
  const here = curve[pi];
  const phi = randomFeatures(p, 1 + p);
  const X = train.map((d) => phi(d.x));
  const Y = train.map((d) => d.y);
  const w = lambda > 0 ? leastSquares(X, Y, lambda) ?? new Array(p).fill(0) : pseudoInverseSolve(X, Y);
  const xs = Array.from({ length: 211 }, (_, i) => -1.05 + i * 0.01);
  const peak = curve.reduce((b, c) => (c.test > b.test ? c : b), curve[0]);
  const under = curve.filter((c) => c.p < n / 2).reduce((b, c) => (c.test < b.test ? c : b), curve[0]);
  const interpolates = here.train < 1e-8;
  const over = curve.filter((c) => c.p > 2 * n).reduce((b, c) => (c.test < b.test ? c : b), curve[curve.length - 1]);

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background }}>
        <LineChart
          label="Test and training error against the number of random features"
          series={[
            { points: curve.map((c) => [Math.log10(c.p), Math.max(1e-6, c.train)]), colour: INK.train, dots: true },
            { points: curve.map((c) => [Math.log10(c.p), c.test]), colour: INK.test, dots: true },
          ]}
          logY
          yDomain={[1e-4, 100]}
          xLabel="number of features p (log scale)"
          yLabel="mean squared error"
          formatX={(v) => String(Math.round(10 ** v))}
          vLines={[
            { x: Math.log10(n), colour: INK.truth, label: 'p = n' },
            { x: Math.log10(p), colour: INK.pick },
          ]}
          height={(wd) => Math.min(260, wd * 0.6)}
        />
        <Legend
          items={[
            { colour: INK.train, label: 'training error', line: true },
            { colour: INK.test, label: 'test error', line: true },
            { colour: INK.truth, label: 'features = training points (20)', line: true, dashed: true },
          ]}
        />
        <PlaneView domain={DOMAIN} label="The fit with the selected number of features" maxSize={340}>
          {({ sx, sy }) => (
            <g>
              <path d={pathThrough(xs.map((x) => [sx(x), sy(f(x))]))} fill="none" stroke={INK.truth} strokeWidth={2} strokeDasharray="5 4" />
              <path d={pathThrough(xs.map((x) => [sx(x), sy(Math.max(-3, Math.min(3, dot(phi(x), w))))]))} fill="none" stroke={INK.model} strokeWidth={2.5} />
              {train.map((d, i) => (
                <circle key={i} cx={sx(d.x)} cy={sy(d.y)} r={4.5} fill={INK.train} />
              ))}
            </g>
          )}
        </PlaneView>
      </div>
      <DemoControls>
        <LabeledSlider label="Features p in the fit shown" value={pi} displayValue={String(p)} min={0} max={PS.length - 1} onValueChange={(v) => setPi(Math.round(v))} />
        <OptionGroup<'none' | 'small'>
          aria-label="Regularisation"
          value={ridge}
          onValueChange={setRidge}
          options={[
            { value: 'none', label: 'No penalty (minimum norm)' },
            { value: 'small', label: 'Small ridge penalty' },
          ]}
        />
        <ActionButton onClick={() => setSeed((s) => s + 1)}>New data</ActionButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={here.train < 1e-6 ? '≈ 0' : here.train.toFixed(3)} label="training error (average)" />
          <DemoStat value={here.test.toFixed(3)} label="test error (average)" alarming={here.test > 1} />
          <DemoStat value={`${peak.p}`} label="features at the peak" />
        </div>
        <DemoCallout>
          {ridge === 'small' ? (
            <>
              A small ridge penalty removes most of the spike: the peak test error is now {peak.test.toFixed(2)}. The spike comes from fitting noise exactly with a model that has
              just barely enough freedom to do it, and any regularisation stops it doing that.
            </>
          ) : p < n / 2 ? (
            <>
              With p = {p} features and {n} points the fit cannot pass through every point; this is the classical regime, where more features first help (best here: p = {under.p},
              test error {under.test.toFixed(3)}) and then hurt.
            </>
          ) : !interpolates || p <= 1.6 * n ? (
            <>
              Around p = n = {n} the features only just suffice to pass through every point{interpolates ? '' : ' (with this draw, not quite)'}, and the curve that does so is wild:
              average test error {here.test.toFixed(2)}. The classical story ends here, with the warning not to use more parameters than data. The peak sits a little past p = n
              because random features that put their kinks between the same two data points are partly redundant.
            </>
          ) : (
            <>
              With p = {p} features there are infinitely many curves through every training point, and least squares returns the one with the smallest weights. Training error is
              zero, yet the test error has fallen back to {here.test.toFixed(3)}{over.test < under.test ? ', below the best of the classical regime' : ''}. This second descent is
              double descent.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each feature is max(0, ±(x − knot)) with a random knot: a one-hidden-layer network whose first layer is frozen. Errors average {SEEDS} draws of the features; the curve
          shown uses one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
