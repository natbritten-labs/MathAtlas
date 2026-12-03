'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  goeSpectrum,
  makeSeededRandom,
  marchenkoPasturDensity,
  semicircleDensity,
  wishartSpectrum,
} from '@/lib/random-matrix/ensembles';
import {
  densityHistogram,
  distanceToDensity,
  poissonSpacing,
  wignerSurmise,
} from '@/lib/random-matrix/statistics';
import {
  DEMO_SHELL,
  HistogramChart,
  Stat,
} from '../TracyWidom/chart';
import { useAccumulator } from '../TracyWidom/useAccumulator';
import { localUnfold } from './local';
import { ActionButton, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Global shape and local statistics are two different things, and confusing
 * them is the commonest way to misread this subject.
 *
 * Two controls, both of which change the picture on the left and neither of
 * which changes the picture on the right. Multiplying every entry by a constant
 * stretches the spectrum and is pure bookkeeping. Switching from a Wigner
 * matrix to a sample covariance matrix replaces the semicircle with the
 * Marchenko–Pastur density — a completely different curve, lopsided, with
 * edges at (1 ∓ √λ)² — and the spacings still do not move.
 */

const N = 140;
const WISHART_P = 120;
const WISHART_ASPECT = 0.5;
const PER_BATCH = 3;

type Ensemble = 'wigner' | 'covariance';

interface Chunk {
  eigenvalues: number[];
  spacings: number[];
}

export function GlobalVsLocal() {
  const [ensemble, setEnsemble] = useState<Ensemble>('wigner');
  const [scale, setScale] = useState(1);
  const seedRef = useRef(8080);

  const batch = useCallback(
    (index: number) => {
      const random = makeSeededRandom(seedRef.current + index * 3571 + ensemble.length);
      const eigenvalues: number[] = [];
      const spacings: number[] = [];
      for (let i = 0; i < PER_BATCH; i++) {
        const spectrum =
          ensemble === 'wigner'
            ? goeSpectrum(N, random, 'gaussian')
            : wishartSpectrum(WISHART_P, Math.round(WISHART_P / WISHART_ASPECT), random);
        eigenvalues.push(...spectrum);
        spacings.push(...localUnfold(spectrum));
      }
      return [{ eigenvalues, spacings }] as Chunk[];
    },
    [ensemble],
  );

  const { samples, running, run, reset } = useAccumulator<Chunk>(batch);

  useEffect(() => {
    reset();
  }, [ensemble, reset]);

  const merged = useMemo(() => {
    const eigenvalues: number[] = [];
    const spacings: number[] = [];
    for (const chunk of samples) {
      eigenvalues.push(...chunk.eigenvalues);
      spacings.push(...chunk.spacings);
    }
    return { eigenvalues, spacings };
  }, [samples]);

  // Rescaling the matrix rescales every eigenvalue by the same factor. The
  // spacings are untouched, so there is nothing to recompute on the right.
  const scaled = useMemo(
    () => merged.eigenvalues.map((x) => x * scale),
    [merged.eigenvalues, scale],
  );

  const verdict = useMemo(() => {
    if (merged.spacings.length < 300) return null;
    const histogram = densityHistogram(merged.spacings);
    return {
      wigner: distanceToDensity(histogram, (s) => wignerSurmise(s, 1)),
      poisson: distanceToDensity(histogram, poissonSpacing),
    };
  }, [merged.spacings]);

  const globalRange =
    ensemble === 'wigner'
      ? { min: -2.6 * scale, max: 2.6 * scale }
      : { min: 0, max: 3.4 * scale };

  const globalCurve =
    ensemble === 'wigner'
      ? {
          label: 'semicircle',
          colour: '#f59e0b',
          f: (x: number) => semicircleDensity(x / scale) / scale,
        }
      : {
          label: 'Marchenko–Pastur',
          colour: '#f59e0b',
          f: (x: number) => marchenkoPasturDensity(x / scale, WISHART_ASPECT) / scale,
        };

  return (
    <div className={DEMO_SHELL}>
      <div className="grid lg:grid-cols-2 gap-px bg-muted">
        <div className="bg-card">
          <div className="px-3 pt-3 pb-1 text-xs font-medium text-foreground">
            Global: where the eigenvalues are
          </div>
          <HistogramChart
            samples={scaled}
            min={globalRange.min}
            max={globalRange.max}
            bins={46}
            height={220}
            curves={[globalCurve]}
            barColour="#38bdf8"
            xLabel="eigenvalue"
          />
        </div>
        <div className="bg-card">
          <div className="px-3 pt-3 pb-1 text-xs font-medium text-foreground">
            Local: how far apart neighbours are
          </div>
          <HistogramChart
            samples={merged.spacings}
            min={0}
            max={3}
            bins={30}
            height={220}
            curves={[
              { label: 'Wigner (β = 1)', colour: '#f59e0b', f: (s) => wignerSurmise(s, 1) },
              { label: 'Poisson', colour: '#94a3b8', f: poissonSpacing, dashed: true },
            ]}
            xLabel="gap ÷ local mean gap"
          />
        </div>
      </div>

      <div className="space-y-4 border-t p-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <span className="block text-xs text-muted-foreground mb-1">Ensemble</span>
            <div className="flex gap-1">
              <ToggleButton
                pressed={ensemble === 'wigner'}
                onPressedChange={() => setEnsemble('wigner')}
              >
                Wigner — semicircle
              </ToggleButton>
              <ToggleButton
                pressed={ensemble === 'covariance'}
                onPressedChange={() => setEnsemble('covariance')}
              >
                Covariance — Marchenko–Pastur
              </ToggleButton>
            </div>
          </div>
          <LabeledSlider
            label="Multiply every entry by"
            value={scale}
            displayValue={<>{scale.toFixed(2)}×</>}
            min={0.4}
            max={3}
            step={0.05}
            onValueChange={setScale}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run(10)} disabled={running}>
            {running ? 'Diagonalising…' : `Add ${PER_BATCH * 10} matrices`}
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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat
            value={
              scaled.length > 0
                ? `${Math.min(...scaled).toFixed(2)} … ${Math.max(...scaled).toFixed(2)}`
                : '—'
            }
            label="spectrum span — moves with everything on the left"
            tone="amber"
          />
          <Stat
            value={verdict ? verdict.wigner.toFixed(3) : '—'}
            label="distance to Wigner — moves with nothing"
          />
          <Stat
            value={verdict ? verdict.poisson.toFixed(3) : '—'}
            label="distance to Poisson"
            tone="muted"
          />
          <Stat value={merged.spacings.length.toLocaleString()} label="spacings collected" />
        </div>

        <p className="text-xs text-muted-foreground">
          The slider is exact rather than statistical: multiplying a matrix by a
          constant multiplies every eigenvalue by that constant, and the local
          unfolding divides gaps by neighbouring gaps, so the right-hand
          histogram cannot move even in principle. The ensemble switch is the
          real test — sample covariance matrices (
          {WISHART_P} variables, {Math.round(WISHART_P / WISHART_ASPECT)}{' '}
          observations) have a lopsided global density supported between
          (1 − √λ)² ≈ 0.09 and (1 + √λ)² ≈ 2.91, nothing like a semicircle, and
          their spacings land on the same Wigner curve anyway.
        </p>
      </div>
    </div>
  );
}
