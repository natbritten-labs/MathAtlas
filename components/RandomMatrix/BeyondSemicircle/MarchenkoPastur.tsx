'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  makeSeededRandom,
  marchenkoPasturDensity,
  marchenkoPasturUpperEdge,
  wishartSpectrum,
} from '@/lib/random-matrix/ensembles';
import {
  DEMO_SHELL,
  HistogramChart,
  Stat,
} from '../TracyWidom/chart';
import { useAccumulator } from '../TracyWidom/useAccumulator';
import { ActionButton, LabeledSlider } from '@/components/shared/DemoControls';

/**
 * The other law.
 *
 * A Wigner matrix is symmetric noise. A sample covariance matrix is something
 * you actually build from data: take n observations of p variables, and compute
 * how each pair of variables covaries. If the variables are in truth
 * independent, the true covariance matrix is the identity — every eigenvalue
 * exactly 1 — and yet the *sample* covariance matrix has a whole spread of
 * eigenvalues, because you only had finitely much data.
 *
 * That spread is the Marchenko–Pastur law, and its width is governed by the
 * aspect ratio lambda = p / n. The support runs from (1 - sqrt(lambda))^2 to
 * (1 + sqrt(lambda))^2, so more variables per observation means a wider spread
 * of eigenvalues around a truth that has no spread at all.
 */

const P = 80;
const PER_BATCH = 2;

export function MarchenkoPastur() {
  const [lambda, setLambda] = useState(0.5);
  const seedRef = useRef(1000);
  const nSamples = Math.round(P / lambda);

  const batch = useCallback(
    (index: number) => {
      const random = makeSeededRandom(seedRef.current + index * 4271 + Math.round(lambda * 1000));
      const values: number[] = [];
      for (let i = 0; i < PER_BATCH; i++) values.push(...wishartSpectrum(P, nSamples, random));
      return values;
    },
    [lambda, nSamples],
  );

  const { samples, running, run, reset } = useAccumulator<number>(batch);

  useEffect(() => {
    reset();
  }, [lambda, reset]);

  const lower = (1 - Math.sqrt(lambda)) ** 2;
  const upper = marchenkoPasturUpperEdge(lambda);

  const observed = useMemo(() => {
    if (samples.length === 0) return null;
    let min = Infinity;
    let max = -Infinity;
    let total = 0;
    for (const x of samples) {
      if (x < min) min = x;
      if (x > max) max = x;
      total += x;
    }
    return { min, max, mean: total / samples.length };
  }, [samples]);

  return (
    <div className={DEMO_SHELL}>
      <HistogramChart
        samples={samples}
        min={0}
        max={upper * 1.2}
        bins={54}
        height={270}
        curves={[
          {
            label: 'Marchenko–Pastur',
            colour: '#f59e0b',
            f: (x) => marchenkoPasturDensity(x, lambda),
          },
        ]}
        markers={[
          { at: lower, label: `(1−√λ)² = ${lower.toFixed(3)}`, colour: '#94a3b8' },
          { at: upper, label: `(1+√λ)² = ${upper.toFixed(3)}`, colour: '#22d3ee' },
        ]}
        note={`${samples.length.toLocaleString()} eigenvalues`}
        xLabel="eigenvalue of the sample covariance matrix"
      />

      <div className="space-y-4 border-t p-4">
        <LabeledSlider
          label="Aspect ratio λ = p / n"
          value={lambda}
          displayValue={<>{lambda.toFixed(2)} — {P} variables, {nSamples} observations</>}
          min={0.1}
          max={1.5}
          step={0.05}
          onValueChange={setLambda}
        />

        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run(10)} disabled={running}>
            {running ? 'Sampling…' : `Add ${PER_BATCH * 10} covariance matrices`}
          </ActionButton>
          <ActionButton
            onClick={() => {
              seedRef.current += 15485867;
              reset();
            }}
          >
            Reset
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={upper.toFixed(4)} label="upper edge (1 + √λ)²" />
          <Stat
            value={observed ? observed.max.toFixed(4) : '—'}
            label="largest eigenvalue actually seen"
            tone="amber"
          />
          <Stat value={lambda < 1 ? lower.toFixed(4) : '0'} label="lower edge (1 − √λ)²" tone="muted" />
          <Stat
            value={observed ? observed.mean.toFixed(4) : '—'}
            label="mean eigenvalue — the truth is 1"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Every matrix here is built from data with <em>no</em> correlation
          structure whatsoever: {P} independent standard normal variables,
          observed {nSamples} times, with the sample covariance formed and
          diagonalised in full. The population covariance is the identity, so all
          {' '}{P} population eigenvalues are exactly 1. The spread you are looking
          at is entirely an artefact of finite data — and it does not shrink
          unless the number of observations grows faster than the number of
          variables. At λ = 1 the lower edge reaches zero and the density
          diverges there, which is the sample covariance matrix becoming
          singular.
        </p>
      </div>
    </div>
  );
}
