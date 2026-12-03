'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  goeSpectrum,
  makeSeededRandom,
  type EntryDistribution,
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
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Change what goes into the matrix; watch what comes out of it stay put.
 *
 * Every matrix here is built entry by entry and diagonalised in full, so the
 * spectrum on screen really is that matrix's. The four entry laws have the same
 * variance (except Cauchy, which has none), so nothing but the *shape* of the
 * entry distribution is being varied.
 *
 * Spacings are unfolded by the locally measured density rather than by an
 * assumed semicircle. That matters for the Cauchy case: assuming a semicircle
 * there would manufacture a disagreement that says nothing about local
 * statistics.
 */

const N = 140;
const PER_BATCH = 3;

const OPTIONS: { value: EntryDistribution; label: string; blurb: string }[] = [
  { value: 'gaussian', label: 'Gaussian', blurb: 'a bell curve, variance 1' },
  { value: 'rademacher', label: '±1 coin flips', blurb: 'two values only, variance 1' },
  { value: 'uniform', label: 'Uniform', blurb: 'flat on [−√3, √3], variance 1' },
  { value: 'cauchy', label: 'Cauchy', blurb: 'heavy tails, variance infinite' },
];

export function UniversalityLab() {
  const [distribution, setDistribution] = useState<EntryDistribution>('gaussian');
  const [lastSpectrum, setLastSpectrum] = useState<number[]>([]);
  const seedRef = useRef(505);

  const batch = useCallback(
    (index: number) => {
      const random = makeSeededRandom(seedRef.current + index * 2287 + distribution.length * 13);
      const spacings: number[] = [];
      let latest: number[] = [];
      for (let i = 0; i < PER_BATCH; i++) {
        latest = goeSpectrum(N, random, distribution);
        spacings.push(...localUnfold(latest));
      }
      setLastSpectrum(latest);
      return spacings;
    },
    [distribution],
  );

  const { samples, running, run, reset } = useAccumulator<number>(batch);

  useEffect(() => {
    reset();
    setLastSpectrum([]);
  }, [distribution, reset]);

  const verdict = useMemo(() => {
    if (samples.length < 300) return null;
    const histogram = densityHistogram(samples);
    return {
      wigner: distanceToDensity(histogram, (s) => wignerSurmise(s, 1)),
      poisson: distanceToDensity(histogram, poissonSpacing),
    };
  }, [samples]);

  const spectralWidth =
    lastSpectrum.length > 1 ? lastSpectrum[lastSpectrum.length - 1] - lastSpectrum[0] : 0;
  const heavyTailed = distribution === 'cauchy';

  return (
    <div className={DEMO_SHELL}>
      <SpectrumStrip spectrum={lastSpectrum} />

      <HistogramChart
        samples={samples}
        min={0}
        max={3}
        bins={30}
        height={230}
        curves={[
          {
            label: 'Wigner (β = 1)',
            colour: '#f59e0b',
            f: (s) => wignerSurmise(s, 1),
          },
          {
            label: 'Poisson (no repulsion)',
            colour: '#94a3b8',
            f: poissonSpacing,
            dashed: true,
          },
        ]}
        note={`${samples.length.toLocaleString()} spacings`}
        xLabel="gap ÷ local mean gap"
      />

      <div className="space-y-4 border-t p-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {OPTIONS.map((option) => (
            <ToggleButton
              pressed={distribution === option.value}
              onPressedChange={() => setDistribution(option.value)}
              key={option.value}
            >
              <div className="text-xs font-medium">{option.label}</div>
              <div
                className={`text-[10px] leading-tight ${
                  distribution === option.value
                    ? 'text-cyan-100'
                    : 'text-muted-foreground'
                }`}
              >
                {option.blurb}
              </div>
            </ToggleButton>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run(12)} disabled={running}>
            {running ? 'Diagonalising…' : `Add ${PER_BATCH * 12} matrices`}
          </ActionButton>
          <ActionButton
            onClick={() => {
              seedRef.current += 7919;
              reset();
            }}
          >
            Reset
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat
            value={verdict ? verdict.wigner.toFixed(3) : '—'}
            label="distance to Wigner — smaller is better"
          />
          <Stat
            value={verdict ? verdict.poisson.toFixed(3) : '—'}
            label="distance to Poisson"
            tone="muted"
          />
          <Stat
            value={spectralWidth > 0 ? spectralWidth.toFixed(spectralWidth > 100 ? 0 : 2) : '—'}
            label="width of the last spectrum — the semicircle gives about 4"
            tone={heavyTailed ? 'amber' : 'cyan'}
          />
          <Stat
            value={verdict ? (verdict.wigner < verdict.poisson / 3 ? 'Wigner' : 'unclear') : '—'}
            label={
              verdict
                ? verdict.wigner < verdict.poisson / 3
                  ? 'the spacings repel, whatever the entries were'
                  : 'collect more spacings before reading this'
                : 'collect at least 300 spacings'
            }
          />
        </div>

        {heavyTailed && (
          <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-3">
            <p className="text-xs text-foreground/80">
              <strong>Cauchy is the interesting case, and not for the reason
              you would expect.</strong>{' '}
              The global law dies instantly: the spectrum above spans hundreds or
              thousands instead of [−2, 2], because a few enormous entries drag a
              few enormous eigenvalues out with them, and it gets worse as n
              grows, not better. But the local spacings in the bulk hold up.
              Measured over dense matrices, the distance to Wigner was 0.53 at
              n = 80, 0.14 at n = 160 and 0.09 at n = 320 — moving toward the
              Gaussian answer of about 0.08, not away from it. Infinite variance
              breaks the semicircle. It does not, at these sizes and under an
              honest local unfolding, break the repulsion.
            </p>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Dense {N} × {N} symmetric matrices, built entry by entry and
          diagonalised by Jacobi rotations — not the tridiagonal shortcut, because
          the whole claim here is about what the entries are. Gaps are divided by
          the mean gap among their immediate neighbours, so no global shape is
          assumed anywhere.
        </p>
      </div>
    </div>
  );
}

/** The eigenvalues of the most recent sample, as ticks on a line. */
function SpectrumStrip({ spectrum }: { spectrum: number[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#061016';
      ctx.fillRect(0, 0, width, height);

      if (spectrum.length === 0) {
        ctx.fillStyle = 'rgba(148,163,184,0.6)';
        ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
        ctx.fillText('Sample some matrices to see a spectrum', 12, height / 2 + 4);
        return;
      }

      const lo = spectrum[0];
      const hi = spectrum[spectrum.length - 1];
      const span = Math.max(hi - lo, 1e-9);
      const pad = 14;
      const toX = (x: number) => pad + ((x - lo) / span) * (width - 2 * pad);

      // The [-2, 2] reference band the semicircle would occupy.
      ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
      const bandLeft = Math.max(pad, toX(-2));
      const bandRight = Math.min(width - pad, toX(2));
      if (bandRight > bandLeft) ctx.fillRect(bandLeft, 12, Math.max(1, bandRight - bandLeft), 34);

      ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.lineWidth = 1;
      for (const value of spectrum) {
        const x = toX(value);
        ctx.beginPath();
        ctx.moveTo(x, 14);
        ctx.lineTo(x, 44);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(148,163,184,0.9)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillText(lo.toFixed(Math.abs(lo) > 100 ? 0 : 2), 4, height - 6);
      const rightLabel = hi.toFixed(Math.abs(hi) > 100 ? 0 : 2);
      ctx.fillText(rightLabel, width - 4 - ctx.measureText(rightLabel).width, height - 6);
      ctx.fillStyle = 'rgba(148,163,184,0.7)';
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      const caption = 'one sample spectrum · shaded band is [−2, 2]';
      ctx.fillText(caption, (width - ctx.measureText(caption).width) / 2, height - 6);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [spectrum]);

  return <canvas ref={canvasRef} className="w-full block" style={{ height: 70 }} />;
}
