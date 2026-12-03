'use client';

import React, { useCallback, useMemo, useRef } from 'react';
import { makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { moments } from '@/lib/random-matrix/statistics';
import { DEMO_SHELL, HistogramChart } from './chart';
import { CONVENTION_SCALE, TRACY_WIDOM_MOMENTS, edgeSample, expectedMoments } from './edge';
import { useAccumulator } from './useAccumulator';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Three symmetry classes, three edge laws.
 *
 * The bulk spacings of the three classical ensembles differ by an exponent —
 * s, s^2, s^4 near zero — and the edge distributions differ too. More repulsion
 * means a more tightly held largest eigenvalue: the variance falls from
 * beta = 1 to beta = 2 to beta = 4, and the skewness falls with it.
 *
 * All three are sampled here in the same run, so the widths on screen are
 * directly comparable.
 */

const N = 200;
const BATCH = 40;
const BETAS = [1, 2, 4] as const;
const COLOURS: Record<1 | 2 | 4, string> = {
  1: '#38bdf8',
  2: '#22d3ee',
  4: '#a78bfa',
};

interface Triple {
  1: number[];
  2: number[];
  4: number[];
}

export function ThreeEdges() {
  const seedRef = useRef(60660);

  const batch = useCallback((index: number) => {
    const out: Triple[] = [{ 1: [], 2: [], 4: [] }];
    for (const beta of BETAS) {
      const random = makeSeededRandom(seedRef.current + index * 4001 + beta * 977);
      for (let i = 0; i < BATCH; i++) out[0][beta].push(edgeSample(N, beta, random));
    }
    return out;
  }, []);

  const { samples, running, run, reset } = useAccumulator<Triple>(batch);

  const collected = useMemo(() => {
    const merged: Triple = { 1: [], 2: [], 4: [] };
    for (const chunk of samples) {
      for (const beta of BETAS) merged[beta].push(...chunk[beta]);
    }
    return merged;
  }, [samples]);

  const total = collected[2].length;
  const enough = total >= 400;

  return (
    <div className={DEMO_SHELL}>
      <div className="p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run(10)} disabled={running}>
            {running ? 'Sampling…' : `Add ${(BATCH * 10).toLocaleString()} of each`}
          </ActionButton>
          <ActionButton
            onClick={() => {
              seedRef.current += 32452843;
              reset();
            }}
          >
            Reset
          </ActionButton>
        </div>

        <div className="grid lg:grid-cols-3 gap-4">
          {BETAS.map((beta) => {
            const values = collected[beta];
            const measured = moments(values);
            const target = expectedMoments(beta);
            const published = TRACY_WIDOM_MOMENTS[beta];
            return (
              <div key={beta} className="rounded-lg overflow-hidden bg-muted/50">
                <div className="px-3 py-2 flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-foreground">
                    β = {beta}
                  </span>
                  <span className="text-[11px] text-muted-foreground font-mono">
                    {published.ensemble}
                  </span>
                </div>
                <HistogramChart
                  samples={values}
                  min={-6}
                  max={2.5}
                  bins={34}
                  height={170}
                  barColour={COLOURS[beta]}
                  markers={[{ at: target.mean, label: '', colour: '#f59e0b' }]}
                />
                <table className="w-full text-[11px] font-mono">
                  <thead>
                    <tr className="text-muted-foreground font-sans">
                      <th className="text-left font-medium px-3 pt-2 pb-1"> </th>
                      <th className="text-right font-medium px-2 pt-2 pb-1">measured</th>
                      <th className="text-right font-medium px-3 pt-2 pb-1">expected</th>
                    </tr>
                  </thead>
                  <tbody className="text-foreground">
                    {(
                      [
                        ['mean', measured.mean, target.mean],
                        ['variance', measured.variance, target.variance],
                        ['skewness', measured.skewness, target.skewness],
                      ] as [string, number, number][]
                    ).map(([label, got, want]) => (
                      <tr key={label}>
                        <td className="px-3 py-0.5 font-sans text-foreground/80">
                          {label}
                        </td>
                        <td className="px-2 py-0.5 text-right text-module">
                          {enough ? got.toFixed(3) : '—'}
                        </td>
                        <td className="px-3 py-0.5 text-right text-amber-600 dark:text-amber-400">
                          {want.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="px-3 pt-2 pb-3 text-[10px] text-muted-foreground">
                  <MathText>{CONVENTION_SCALE[beta] === 1
                    ? `Published Tracy–Widom values for β = ${beta}.`
                    : `Published GSE values divided by 2^(1/6): the classical β = 4 normalisation is not the one this sampler uses.`}</MathText>
                </p>
              </div>
            );
          })}
        </div>

        <div className="rounded-lg bg-muted/50 p-3">
          <p className="text-[11px] text-muted-foreground">
            Reading across, the variance falls as β rises — the more strongly the
            eigenvalues repel one another, the less room the top one has to move.
            The skewness falls too, but far more slowly, and it never reaches
            zero: all three laws lean the same way. {total.toLocaleString()}{' '}
            spectra of size {N} sampled per class, all from the tridiagonal
            β-ensemble in a single run.
          </p>
        </div>
      </div>
    </div>
  );
}
