'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { moments } from '@/lib/random-matrix/statistics';
import { DEMO_SHELL, HistogramChart, Stat } from './chart';
import { edgeSample, gaussianDensity, normalTail } from './edge';
import { useAccumulator } from './useAccumulator';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * The one thing about the edge distribution that can be shown without any
 * special functions at all: it is not symmetric.
 *
 * Fit a Gaussian to the sample — same mean, same variance, the best bell curve
 * there is — and overlay it. The two agree in the middle and separate in the
 * tails, and they separate in opposite directions on the two sides. The
 * eigenvalue is easier to push out than to pull in, because the eigenvalues
 * behind it are holding it up.
 *
 * The tail percentages under the chart are computed from the sample, not
 * assumed. The Gaussian comparison numbers are the exact normal tail
 * probabilities.
 */

const BATCH = 80;
const N = 200;
const BETA = 2 as const;

export function SkewNotBell() {
  const seedRef = useRef(770077);
  const [showGaussian, setShowGaussian] = useState(true);

  const batch = useCallback((index: number) => {
    const random = makeSeededRandom(seedRef.current + index * 6151);
    return Array.from({ length: BATCH }, () => edgeSample(N, BETA, random));
  }, []);

  const { samples, running, run, reset } = useAccumulator<number>(batch);

  const stats = useMemo(() => {
    const m = moments(samples);
    const sd = Math.sqrt(m.variance);
    const fraction = (predicate: (x: number) => boolean) =>
      samples.length === 0 ? 0 : samples.filter(predicate).length / samples.length;
    return {
      ...m,
      sd,
      left2: fraction((x) => x < m.mean - 2 * sd),
      right2: fraction((x) => x > m.mean + 2 * sd),
      left3: fraction((x) => x < m.mean - 3 * sd),
      right3: fraction((x) => x > m.mean + 3 * sd),
    };
  }, [samples]);

  const enough = samples.length >= 800;

  const curves = useMemo(
    () =>
      showGaussian && enough
        ? [
            {
              label: 'Gaussian, same mean and variance',
              colour: '#f59e0b',
              f: (x: number) => gaussianDensity(x, stats.mean, stats.variance),
              dashed: true,
            },
          ]
        : [],
    [showGaussian, enough, stats.mean, stats.variance],
  );

  return (
    <div className={DEMO_SHELL}>
      <HistogramChart
        samples={samples}
        min={-6}
        max={3}
        bins={48}
        height={280}
        curves={curves}
        markers={enough ? [{ at: stats.mean, label: 'mean', colour: '#22d3ee' }] : []}
        note={`${samples.length.toLocaleString()} samples, n = ${N}, β = ${BETA}`}
        xLabel="(λmax − 2) · n^(2/3)"
      />

      <div className="space-y-4 border-t p-4">
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run(12)} disabled={running}>
            <MathText>{running ? 'Sampling…' : `Add ${(BATCH * 12).toLocaleString()} samples`}</MathText>
          </ActionButton>
          <ActionButton onClick={() => setShowGaussian((s) => !s)} disabled={!enough}>
            {showGaussian ? 'Hide the bell curve' : 'Show the bell curve'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              seedRef.current += 15485863;
              reset();
            }}
          >
            Reset
          </ActionButton>
        </div>

        <div className="rounded-lg bg-muted/50 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-muted-foreground">
                <th className="text-left font-medium px-3 py-2">Tail</th>
                <th className="text-right font-medium px-3 py-2">Measured</th>
                <th className="text-right font-medium px-3 py-2">A Gaussian would give</th>
              </tr>
            </thead>
            <tbody className="font-mono text-foreground">
              {(
                [
                  ['below mean − 2 sd', stats.left2, normalTail(2)],
                  ['above mean + 2 sd', stats.right2, normalTail(2)],
                  ['below mean − 3 sd', stats.left3, normalTail(3)],
                  ['above mean + 3 sd', stats.right3, normalTail(3)],
                ] as [string, number, number][]
              ).map(([label, got, want]) => (
                <tr key={label} className="border-t border-border">
                  <td className="px-3 py-2 font-sans text-foreground/80"><MathText>{label}</MathText></td>
                  <td
                    className={`px-3 py-2 text-right ${
                      got > want
                        ? 'text-module'
                        : 'text-muted-foreground'
                    }`}
                  >
                    <MathText>{enough ? `${(got * 100).toFixed(2)}%` : '—'}</MathText>
                  </td>
                  <td className="px-3 py-2 text-right text-amber-600 dark:text-amber-400">
                    {(want * 100).toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={enough ? stats.skewness.toFixed(3) : '—'} label="measured skewness" />
          <Stat value="0" label="skewness of any Gaussian" tone="amber" />
          <Stat
            value={enough && stats.left3 > 0 ? `${(stats.right3 / stats.left3).toFixed(1)}×` : '—'}
            label="right three-sigma tail relative to the left"
          />
          <Stat
            value={enough ? ((stats.mean - median(samples)) / stats.sd).toFixed(3) : '—'}
            label="(mean − median) / sd — zero for a symmetric law"
            tone="muted"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          The dashed curve is not a fitted guess at the Tracy–Widom density — it
          is a Gaussian, given the sample&rsquo;s own mean and variance so that it
          is the most flattering bell curve available. It still fails: the sample
          leans right, with a long thin tail above the mean and an abrupt wall
          below it. That wall is the pressure from the eigenvalues underneath,
          which makes an unusually small largest eigenvalue much harder to arrange
          than an unusually large one. Samples come from the tridiagonal
          β-ensemble at n = {N}.
        </p>
      </div>
    </div>
  );
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
