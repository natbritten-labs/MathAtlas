'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { FONT } from '@/components/CollatzConjecture/shared/chart';
import { DIGITS } from '@/lib/machine-learning/data/digits';
import { swissRoll, twoNNRatios, uniformCube } from '@/lib/machine-learning/manifold';
import { mulberry32, randn } from '@/lib/rl/random';
import { LineChart } from '../shared/charts';
import { Legend } from '../shared/PlaneView';
import { INK } from '../shared/palette';

/**
 * TwoNN (Facco, d'Errico, Rodriguez and Laio, 2017). For each point, μ = r₂/r₁ is the ratio of the
 * distances to its second and first nearest neighbours. On a d-dimensional manifold, μ follows
 * P(μ > x) = x^−d, so plotting −log(1 − F(μ)) against log μ gives a straight line of slope d.
 */

type Data = 'flat' | 'roll' | 'digits' | 'noise';
const AMBIENT = 10;

function makePoints(kind: Data, d: number, noise: number, n: number): { pts: ArrayLike<number>[]; ambient: number; truth: number | null } {
  if (kind === 'flat') return { pts: uniformCube(n, d, AMBIENT, 5), ambient: AMBIENT, truth: d };
  if (kind === 'roll') return { pts: swissRoll(n, noise, 5).map((r) => r.p), ambient: 3, truth: noise === 0 ? 2 : null };
  if (kind === 'digits') return { pts: DIGITS.slice(0, n).map((g) => g.pixels), ambient: 64, truth: null };
  const rng = mulberry32(9);
  return { pts: Array.from({ length: n }, () => Array.from({ length: 64 }, () => randn(rng))), ambient: 64, truth: 64 };
}

export function IntrinsicDimensionDemo() {
  const [kind, setKind] = useState<Data>('flat');
  const [d, setD] = useState(3);
  const [noise, setNoise] = useState(0);
  const [n, setN] = useState(800);
  const { pts, ambient, truth } = useMemo(() => makePoints(kind, d, noise, n), [kind, d, noise, n]);
  const mu = useMemo(() => twoNNRatios(pts).sort((a, b) => a - b), [pts]);
  const estimate = mu.length / mu.reduce((s, m) => s + Math.log(m), 0);
  // Empirical points (log μ, −log(1 − F)); the top few, where 1 − F → 0, are noisy and left out.
  const plotted = mu.slice(0, Math.floor(0.95 * mu.length)).map((m, i) => [Math.log(m), -Math.log(1 - (i + 1) / mu.length)] as const);
  const xMax = Math.max(0.05, ...plotted.map((p) => p[0])) * 1.05;
  const yMax = Math.max(...plotted.map((p) => p[1]), estimate * xMax) * 1.05;
  const every = Math.max(1, Math.floor(plotted.length / 160));

  let callout: React.ReactNode;
  if (kind === 'flat')
    callout = (
      <>
        These points fill a {d}-dimensional cube sitting inside {AMBIENT}-dimensional space. TwoNN never sees the coordinates, only distances, and estimates {estimate.toFixed(2)}{' '}
        dimensions: the dots fall along a line of slope {d}.
      </>
    );
  else if (kind === 'roll')
    callout =
      noise === 0 ? (
        <>
          The Swiss roll lives in 3D but is a rolled-up sheet, and TwoNN finds {estimate.toFixed(2)} dimensions. Add noise to see the estimate creep upwards: at the scale of
          nearest neighbours, a fuzzy sheet looks three-dimensional.
        </>
      ) : (
        <>
          With noise {noise.toFixed(2)} the estimate is {estimate.toFixed(2)}. Nearest neighbours probe the smallest scales, where the noise is 3-dimensional; the answer depends on
          the scale you ask at, which is why intrinsic dimension of real data is an estimate, not a fact.
        </>
      );
  else if (kind === 'digits')
    callout = (
      <>
        Each digit is 64 pixel values, yet TwoNN puts the {mu.length} digits on something like a {estimate.toFixed(1)}-dimensional surface: most of the 64 directions are not used.
        That is the manifold hypothesis, and it is part of why learning from a few hundred examples is possible at all.
      </>
    );
  else
    callout = (
      <>
        Pure noise in 64 dimensions really is 64-dimensional, but with {mu.length} points TwoNN estimates only {estimate.toFixed(1)}. In high dimensions all distances look alike,
        and far more points are needed. Estimates for real data are lower bounds of this kind as much as measurements.
      </>
    );

  return (
    <DemoFrame>
      <div className="space-y-2 p-3" style={{ background: INK.background, fontSize: FONT.tick, color: INK.dim }}>
        <LineChart
          label={`TwoNN plot: −log(1 − F(μ)) against log μ, with the fitted line of slope ${estimate.toFixed(2)}`}
          xLabel="log μ = log(r₂ / r₁)"
          yLabel="−log(1 − F(μ))"
          xDomain={[0, xMax]}
          yDomain={[0, yMax]}
          height={230}
          series={[
            {
              points: [
                [0, 0],
                [xMax, estimate * xMax],
              ],
              colour: INK.model,
            },
          ]}
        >
          {(sx, sy) => (
            <g>
              {plotted
                .filter((_, i) => i % every === 0)
                .map(([x, y], i) => (
                  <circle key={i} cx={sx(x)} cy={sy(y)} r={2.2} fill={INK.truth} />
                ))}
            </g>
          )}
        </LineChart>
        <Legend
          items={[
            { colour: INK.truth, label: 'one dot per point (sorted by μ)' },
            { colour: INK.model, label: `slope = estimated dimension, ${estimate.toFixed(2)}`, line: true },
          ]}
        />
      </div>
      <DemoControls>
        <OptionGroup<Data>
          aria-label="Dataset"
          value={kind}
          onValueChange={setKind}
          options={[
            { value: 'flat', label: 'Flat cube' },
            { value: 'roll', label: 'Swiss roll' },
            { value: 'digits', label: 'Digits' },
            { value: 'noise', label: '64-D noise' },
          ]}
        />
        {kind === 'flat' && <LabeledSlider label="Dimension of the cube" value={d} displayValue={String(d)} min={1} max={8} step={1} onValueChange={(v) => setD(Math.round(v))} />}
        {kind === 'roll' && <LabeledSlider label="Noise" value={noise} displayValue={noise.toFixed(2)} min={0} max={1} step={0.05} onValueChange={setNoise} />}
        <LabeledSlider label="Number of points" value={n} displayValue={String(n)} min={100} max={800} step={50} onValueChange={(v) => setN(Math.round(v))} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={estimate.toFixed(2)} label="TwoNN estimate" />
          <DemoStat value={truth === null ? '?' : String(truth)} label="true dimension" />
          <DemoStat value={String(ambient)} label="coordinates per point" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          TwoNN (Facco, d&apos;Errico, Rodriguez and Laio, 2017): the estimate is N / Σ log μ, the maximum-likelihood slope. Digits: the first {Math.min(n, DIGITS.length)} of 800
          from the UCI Optical Recognition of Handwritten Digits dataset (CC BY 4.0). Other data generated with fixed seeds.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
