'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  makeSeededRandom,
  marchenkoPasturDensity,
  marchenkoPasturUpperEdge,
} from '@/lib/random-matrix/ensembles';
import {
  DEMO_SHELL,
  HistogramChart,
  Stat,
} from '../TracyWidom/chart';
import { useAccumulator } from '../TracyWidom/useAccumulator';
import { spikeLocation, spikeThreshold, spikedWishartSpectrum } from './spiked';
import { ActionButton, LabeledSlider } from '@/components/shared/DemoControls';

/**
 * The practical one.
 *
 * Principal component analysis hands you a list of eigenvalues in decreasing
 * order and invites you to keep the big ones. The Marchenko–Pastur law says how
 * big an eigenvalue pure noise will produce anyway: the bulk stops at
 * (1 + sqrt(lambda))^2, and anything below that line is consistent with there
 * being no signal at all.
 *
 * Worse, a real signal can hide below the line. Adding a rank-one bump of size h
 * to the population covariance moves nothing at all until h passes
 * sqrt(lambda) — below that threshold the signal is swallowed by the bulk no
 * matter how many observations you have at this aspect ratio. Above it, an
 * eigenvalue detaches and sits at (1 + h)(1 + lambda / h), which is strictly
 * larger than the population value 1 + h: the sample overstates the signal it
 * has finally managed to see.
 *
 * Both the threshold and the location are checked against simulation in
 * `__tests__/random-matrix/beyond-semicircle.test.ts`.
 */

const P = 80;
const PER_BATCH = 2;

export function PCANoiseFloor() {
  const [lambda, setLambda] = useState(0.5);
  const [h, setH] = useState(0);
  const seedRef = useRef(2222);
  const nSamples = Math.round(P / lambda);

  const batch = useCallback(
    (index: number) => {
      const random = makeSeededRandom(
        seedRef.current + index * 8191 + Math.round(h * 1000) + Math.round(lambda * 97),
      );
      const chunks: { all: number[]; top: number }[] = [];
      for (let i = 0; i < PER_BATCH; i++) {
        const spectrum = spikedWishartSpectrum(P, nSamples, h, random);
        chunks.push({ all: spectrum, top: spectrum[spectrum.length - 1] });
      }
      return chunks;
    },
    [h, lambda, nSamples],
  );

  const { samples, running, run, reset } = useAccumulator<{ all: number[]; top: number }>(batch);

  useEffect(() => {
    reset();
  }, [h, lambda, reset]);

  const edge = marchenkoPasturUpperEdge(lambda);
  const threshold = spikeThreshold(lambda);
  const detached = h > threshold;
  const predicted = spikeLocation(h, lambda);

  const merged = useMemo(() => {
    const all: number[] = [];
    const tops: number[] = [];
    for (const chunk of samples) {
      all.push(...chunk.all);
      tops.push(chunk.top);
    }
    return { all, tops };
  }, [samples]);

  const meanTop =
    merged.tops.length > 0
      ? merged.tops.reduce((s, x) => s + x, 0) / merged.tops.length
      : null;
  const aboveEdge =
    merged.tops.length > 0
      ? merged.tops.filter((x) => x > edge).length / merged.tops.length
      : null;

  return (
    <div className={DEMO_SHELL}>
      <HistogramChart
        samples={merged.all}
        min={0}
        max={Math.max(edge * 1.25, predicted * 1.2)}
        bins={60}
        height={270}
        curves={[
          {
            label: 'noise floor: Marchenko–Pastur',
            colour: '#f59e0b',
            f: (x) => marchenkoPasturDensity(x, lambda),
          },
        ]}
        markers={[
          { at: edge, label: `noise edge ${edge.toFixed(2)}`, colour: '#22d3ee' },
          ...(detached
            ? [{ at: predicted, label: `predicted spike ${predicted.toFixed(2)}`, colour: '#fb7185' }]
            : []),
        ]}
        note={`${merged.tops.length.toLocaleString()} matrices`}
        xLabel="eigenvalue of the sample covariance matrix"
      />

      <div className="space-y-4 border-t p-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <LabeledSlider
            label="Signal strength h"
            value={h}
            displayValue={<>{h.toFixed(2)} — population spike {(1 + h).toFixed(2)}</>}
            min={0}
            max={3}
            step={0.05}
            onValueChange={setH}
          />
          <LabeledSlider
            label="Aspect ratio λ = p / n"
            value={lambda}
            displayValue={<>{lambda.toFixed(2)} — {P} variables, {nSamples} observations</>}
            min={0.1}
            max={1.2}
            step={0.05}
            onValueChange={setLambda}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run(12)} disabled={running}>
            {running ? 'Sampling…' : `Add ${PER_BATCH * 12} matrices`}
          </ActionButton>
          <ActionButton onClick={() => setH(0)}>
            No signal
          </ActionButton>
          <ActionButton onClick={() => setH(Math.round(threshold * 100) / 100 - 0.1)}>
            Just below threshold
          </ActionButton>
          <ActionButton onClick={() => setH(Math.round(threshold * 100) / 100 + 0.4)}>
            Just above threshold
          </ActionButton>
        </div>

        <div
          className={`rounded-lg p-3 ${
            detached ? 'bg-primary/10' : 'bg-amber-50 dark:bg-amber-900/25'
          }`}
        >
          <p
            className={`text-sm font-medium ${
              detached ? 'text-module' : 'text-amber-700 dark:text-amber-300'
            }`}
          >
            {h === 0
              ? `There is no signal here at all, and the largest eigenvalue still sits near ${edge.toFixed(2)}.`
              : detached
                ? `h = ${h.toFixed(2)} is above the threshold √λ = ${threshold.toFixed(3)}: an eigenvalue detaches, and should sit near ${predicted.toFixed(3)}.`
                : `h = ${h.toFixed(2)} is below the threshold √λ = ${threshold.toFixed(3)}: the population spike is ${(1 + h).toFixed(2)}, a real ${Math.round(h * 100)}% excess of variance, and it is invisible.`}
          </p>
          {detached && (
            <p className="text-xs text-muted-foreground mt-1">
              Note that the detached eigenvalue lands above the population value
              of {(1 + h).toFixed(2)}. The sample does not merely find the signal,
              it overstates it, by a factor that the same formula predicts.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={edge.toFixed(4)} label="noise floor (1 + √λ)²" />
          <Stat
            value={meanTop === null ? '—' : meanTop.toFixed(4)}
            label="mean largest eigenvalue measured"
            tone="amber"
          />
          <Stat
            value={detached ? predicted.toFixed(4) : '—'}
            label="predicted (1 + h)(1 + λ/h)"
          />
          <Stat
            value={aboveEdge === null ? '—' : `${(aboveEdge * 100).toFixed(0)}%`}
            label="of runs whose top eigenvalue cleared the noise floor"
            tone="muted"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Sample covariance matrices of {P} variables from {nSamples} observations,
          diagonalised in full, with population covariance equal to the identity
          plus a rank-one bump of size h. Verified offline at λ = 0.5, where the
          threshold is √0.5 ≈ 0.707: signal strengths of 0.2, 0.4 and 0.6 all
          produced mean top eigenvalues of 2.88, 2.86 and 2.87, sitting on the
          noise edge of 2.914 and indistinguishable from h = 0&rsquo;s 2.83. At
          h = 1.5 the measured top was 3.325 against a predicted 3.333, and at
          h = 3 it was 4.700 against 4.667.
        </p>
      </div>
    </div>
  );
}
