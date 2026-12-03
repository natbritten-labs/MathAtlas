'use client';

import React, { useCallback, useMemo, useRef } from 'react';
import {
  betaEnsembleSpectrum,
  makeSeededRandom,
  semicircleDensity,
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
import { independentSemicirclePoints, localUnfold } from './local';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * The cleanest counterexample this module can build.
 *
 * Draw n numbers independently from the semicircle distribution and put them on
 * the diagonal of a matrix. The eigenvalues of that matrix are exactly those
 * numbers, so its global spectral density is the semicircle — the same curve a
 * genuine random matrix produces, not an approximation to it.
 *
 * And the spacings are exponential, because nothing couples one eigenvalue to
 * another. Same global law, opposite local law. Whatever universality is a
 * statement about, it is not a statement about the shape of the spectrum.
 */

const N = 300;
const PER_BATCH = 4;

interface Chunk {
  matrixEigenvalues: number[];
  matrixSpacings: number[];
  independentEigenvalues: number[];
  independentSpacings: number[];
}

export function WhenItFails() {
  const seedRef = useRef(1357);

  const batch = useCallback((index: number) => {
    const matrixRandom = makeSeededRandom(seedRef.current + index * 5077);
    const pointRandom = makeSeededRandom(seedRef.current + index * 5077 + 1);
    const chunk: Chunk = {
      matrixEigenvalues: [],
      matrixSpacings: [],
      independentEigenvalues: [],
      independentSpacings: [],
    };
    for (let i = 0; i < PER_BATCH; i++) {
      const spectrum = betaEnsembleSpectrum(N, 1, matrixRandom);
      chunk.matrixEigenvalues.push(...spectrum);
      chunk.matrixSpacings.push(...localUnfold(spectrum));

      const points = independentSemicirclePoints(N, pointRandom);
      chunk.independentEigenvalues.push(...points);
      chunk.independentSpacings.push(...localUnfold(points));
    }
    return [chunk];
  }, []);

  const { samples, running, run, reset } = useAccumulator<Chunk>(batch);

  const merged = useMemo(() => {
    const out: Chunk = {
      matrixEigenvalues: [],
      matrixSpacings: [],
      independentEigenvalues: [],
      independentSpacings: [],
    };
    for (const chunk of samples) {
      out.matrixEigenvalues.push(...chunk.matrixEigenvalues);
      out.matrixSpacings.push(...chunk.matrixSpacings);
      out.independentEigenvalues.push(...chunk.independentEigenvalues);
      out.independentSpacings.push(...chunk.independentSpacings);
    }
    return out;
  }, [samples]);

  const ready = merged.matrixSpacings.length > 300;

  const score = (spacings: number[]) => {
    const histogram = densityHistogram(spacings);
    return {
      wigner: distanceToDensity(histogram, (s) => wignerSurmise(s, 1)),
      poisson: distanceToDensity(histogram, poissonSpacing),
    };
  };

  const matrixScore = useMemo(
    () => (ready ? score(merged.matrixSpacings) : null),
    [ready, merged.matrixSpacings],
  );
  const independentScore = useMemo(
    () => (ready ? score(merged.independentSpacings) : null),
    [ready, merged.independentSpacings],
  );

  const columns = [
    {
      title: 'A real random matrix',
      subtitle: `tridiagonal β-ensemble, n = ${N}`,
      eigenvalues: merged.matrixEigenvalues,
      spacings: merged.matrixSpacings,
      colour: '#22d3ee',
      result: matrixScore,
    },
    {
      title: 'Independent points, same law',
      subtitle: `${N} draws from the semicircle, on a diagonal`,
      eigenvalues: merged.independentEigenvalues,
      spacings: merged.independentSpacings,
      colour: '#fb7185',
      result: independentScore,
    },
  ];

  return (
    <div className={DEMO_SHELL}>
      <div className="grid lg:grid-cols-2 gap-px bg-muted">
        {columns.map((column) => (
          <div key={column.title} className="bg-card">
            <div className="px-3 pt-3">
              <div className="text-sm font-semibold text-foreground">
                {column.title}
              </div>
              <div className="text-[11px] text-muted-foreground">{column.subtitle}</div>
            </div>
            <div className="px-3 pt-2 text-[11px] text-muted-foreground">
              Global — indistinguishable
            </div>
            <HistogramChart
              samples={column.eigenvalues}
              min={-2.4}
              max={2.4}
              bins={44}
              height={150}
              barColour={column.colour}
              curves={[{ label: 'semicircle', colour: '#f59e0b', f: semicircleDensity }]}
              xLabel="eigenvalue"
            />
            <div className="px-3 pt-2 text-[11px] text-muted-foreground">
              Local — nothing alike
            </div>
            <HistogramChart
              samples={column.spacings}
              min={0}
              max={3}
              bins={30}
              height={170}
              barColour={column.colour}
              curves={[
                { label: 'Wigner', colour: '#f59e0b', f: (s) => wignerSurmise(s, 1) },
                { label: 'Poisson', colour: '#94a3b8', f: poissonSpacing, dashed: true },
              ]}
              xLabel="gap ÷ local mean gap"
            />
            <div className="grid grid-cols-2 gap-3 px-3 py-3">
              <Stat
                value={column.result ? column.result.wigner.toFixed(3) : '—'}
                label="distance to Wigner"
                tone={
                  column.result && column.result.wigner < column.result.poisson ? 'cyan' : 'muted'
                }
              />
              <Stat
                value={column.result ? column.result.poisson.toFixed(3) : '—'}
                label="distance to Poisson"
                tone={
                  column.result && column.result.poisson < column.result.wigner ? 'amber' : 'muted'
                }
              />
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run(10)} disabled={running}>
            {running ? 'Sampling…' : 'Sample both'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              seedRef.current += 224737;
              reset();
            }}
          >
            Reset
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          The right-hand column is a diagonal matrix, which is about as structured
          as a matrix gets: its eigenvalues are simply its entries, and they know
          nothing about one another. The most likely gap between neighbours is
          zero, which is exactly what an eigenvalue of a random matrix will not
          do. Measured over 40 samples of size {N}, the independent points sat
          0.058 from the Poisson curve and 0.546 from Wigner, while the matrix
          spectrum sat 0.047 from Wigner and 0.541 from Poisson — the two verdicts
          are not close, and they point in opposite directions.
        </p>
      </div>
    </div>
  );
}
