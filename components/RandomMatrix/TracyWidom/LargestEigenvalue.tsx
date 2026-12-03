'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import { makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { moments } from '@/lib/random-matrix/statistics';
import {
  DEMO_SHELL,
  HistogramChart,
  Stat,
} from './chart';
import {
  CONVENTION_SCALE,
  TRACY_WIDOM_MOMENTS,
  edgeSample,
  expectedMoments,
} from './edge';
import { useAccumulator } from './useAccumulator';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * The centrepiece: sample the largest eigenvalue thousands of times, centre and
 * scale it, and check the three published Tracy–Widom moments against what the
 * sample actually produced.
 *
 * There is no theoretical curve drawn here. The exact density needs a Painlevé
 * transcendent, and a hand-drawn hump that merely resembled one would be an
 * illustration pretending to be evidence. Moments can be measured honestly, so
 * moments are what the demo compares.
 */

const SIZES = [50, 100, 200, 400];
const BATCH = 60;

export function LargestEigenvalue() {
  const [n, setN] = useState(200);
  const [beta, setBeta] = useState<1 | 2 | 4>(2);
  const seedRef = useRef(20260101);

  const batch = useCallback(
    (index: number) => {
      const random = makeSeededRandom(seedRef.current + index * 7919 + n * 31 + beta);
      return Array.from({ length: BATCH }, () => edgeSample(n, beta, random));
    },
    [n, beta],
  );

  const { samples, running, run, reset } = useAccumulator<number>(batch);

  const measured = useMemo(() => moments(samples), [samples]);
  const target = expectedMoments(beta);
  const published = TRACY_WIDOM_MOMENTS[beta];
  const rescaled = CONVENTION_SCALE[beta] !== 1;

  const range = useMemo(() => {
    const sd = Math.sqrt(target.variance);
    return { min: target.mean - 4.2 * sd, max: target.mean + 5.2 * sd };
  }, [target]);

  const enough = samples.length >= 400;
  const closeness = (measuredValue: number, expected: number, tolerance: number) =>
    Math.abs(measuredValue - expected) <= tolerance;

  const agreeing =
    enough &&
    closeness(measured.mean, target.mean, 0.12) &&
    closeness(measured.variance, target.variance, 0.12 * target.variance);

  return (
    <div className={DEMO_SHELL}>
      <HistogramChart
        samples={samples}
        min={range.min}
        max={range.max}
        bins={44}
        height={280}
        markers={[
          { at: target.mean, label: 'published mean', colour: '#f59e0b' },
          ...(enough ? [{ at: measured.mean, label: 'measured mean', colour: '#22d3ee' }] : []),
        ]}
        note={`${samples.length.toLocaleString()} samples`}
        xLabel="(λmax − 2) · n^(2/3)"
      />

      <div className="space-y-4 border-t p-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Matrix size n</span>
              <span className="font-mono">{n}</span>
            </span>
            <div className="flex gap-1">
              {SIZES.map((size) => (
                <ToggleButton
                  pressed={n === size}
                  onPressedChange={() => {
                    setN(size);
                    reset();
                  }}
                  key={size}
                >
                  {size}
                </ToggleButton>
              ))}
            </div>
          </label>
          <label className="block">
            <span className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Symmetry class β</span>
              <span className="font-mono"><MathText>{published.ensemble}</MathText></span>
            </span>
            <div className="flex gap-1">
              {([1, 2, 4] as const).map((b) => (
                <ToggleButton
                  pressed={beta === b}
                  onPressedChange={() => {
                    setBeta(b);
                    reset();
                  }}
                  key={b}
                >
                  β = {b}
                </ToggleButton>
              ))}
            </div>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run(10)} disabled={running}>
            <MathText>{running ? 'Sampling…' : `Add ${(BATCH * 10).toLocaleString()} samples`}</MathText>
          </ActionButton>
          <ActionButton onClick={() => run(50)} disabled={running}>
            Add {(BATCH * 50).toLocaleString()}
          </ActionButton>
          <ActionButton
            onClick={() => {
              seedRef.current += 104729;
              reset();
            }}
          >
            Reset
          </ActionButton>
        </div>

        {/* The comparison table: three measured numbers against three published ones. */}
        <div className="rounded-lg bg-muted/50 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-muted-foreground">
                <th className="text-left font-medium px-3 py-2">Statistic</th>
                <th className="text-right font-medium px-3 py-2">Measured</th>
                <th className="text-right font-medium px-3 py-2">Tracy–Widom</th>
                <th className="text-right font-medium px-3 py-2">Difference</th>
              </tr>
            </thead>
            <tbody className="font-mono text-foreground">
              {(
                [
                  ['Mean', measured.mean, target.mean],
                  ['Variance', measured.variance, target.variance],
                  ['Skewness', measured.skewness, target.skewness],
                ] as [string, number, number][]
              ).map(([label, got, want]) => (
                <tr key={label} className="border-t border-border">
                  <td className="px-3 py-2 font-sans text-foreground/80"><MathText>{label}</MathText></td>
                  <td className="px-3 py-2 text-right text-module">
                    {enough ? got.toFixed(4) : '—'}
                  </td>
                  <td className="px-3 py-2 text-right">{want.toFixed(4)}</td>
                  <td className="px-3 py-2 text-right text-muted-foreground">
                    <MathText>{enough ? (got - want >= 0 ? '+' : '') + (got - want).toFixed(4) : '—'}</MathText>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={samples.length.toLocaleString()} label="spectra diagonalised" />
          <Stat
            value={enough ? measured.skewness.toFixed(3) : '—'}
            label="skewness — a Gaussian would give 0"
            tone="amber"
          />
          <Stat
            value={enough ? (2 + measured.mean / Math.pow(n, 2 / 3)).toFixed(4) : '—'}
            label={`mean λmax at n = ${n}`}
          />
          <Stat
            value={agreeing ? 'agrees' : enough ? 'not yet' : 'collect more'}
            label={
              agreeing
                ? 'measured mean and variance are within 12% of published'
                : 'keep sampling — the comparison needs the noise down'
            }
            tone={agreeing ? 'cyan' : 'muted'}
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Each sample is one tridiagonal β-ensemble matrix of size {n}, diagonalised
          exactly, with its largest eigenvalue centred at 2 and multiplied by
          n<sup>2/3</sup>. No theoretical density is drawn: there is no elementary
          formula for one. What is being compared is the measured mean, variance and
          skewness against the published Tracy–Widom values — three numbers that can
          be checked without a curve.
          {rescaled && (
            <>
              {' '}
              The β = 4 targets shown are the published GSE constants divided by
              2<sup>1/6</sup>, because the classical GSE normalisation and the
              β-ensemble used here differ by exactly that factor; the skewness, which
              no choice of scale can change, is quoted unadjusted.
            </>
          )}
        </p>
      </div>
    </div>
  );
}
