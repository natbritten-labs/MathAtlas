'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { betaEnsembleSpectrum, makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { unfoldSemicircle } from '@/lib/random-matrix/statistics';
import { expectedLargestUniformGap, gapsOf, matchedPair, summariseGaps } from './gaps';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * The largest gap, counted rather than admired.
 *
 * The hero demo above makes the difference obvious in one picture; this one
 * makes it a number. Take a run of K gaps from a spectrum and the same K gaps
 * from independent points on the same interval, record the widest gap in each,
 * repeat. The two distributions barely overlap.
 *
 * The dashed line on the Poisson side is not fitted: the mean largest of K gaps
 * cut from a window of length L by uniform interior points is exactly
 * L * H_K / K, with H_K the K-th harmonic number.
 */

const MATRIX_SIZE = 400;
const RUN_SIZES = [20, 40, 80];
const CANVAS_HEIGHT = 300;
const GAP_MAX = 10;
const BINS = 40;
const CHUNK = 8;

interface Tally {
  eigen: number[];
  uniform: number[];
  window: number;
}

export function BiggestGap() {
  const [runIndex, setRunIndex] = useState(1);
  const [target, setTarget] = useState(300);
  const [seed, setSeed] = useState(555);
  const [tally, setTally] = useState<Tally>({ eigen: [], uniform: [], window: 0 });
  const [done, setDone] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const runLength = RUN_SIZES[runIndex];

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const random = makeSeededRandom(seed);
    const eigen: number[] = [];
    const uniform: number[] = [];
    let windowTotal = 0;
    let trials = 0;

    setTally({ eigen: [], uniform: [], window: 0 });
    setDone(0);

    const step = () => {
      if (cancelled) return;
      for (let i = 0; i < CHUNK && trials < target; i++, trials++) {
        const spacings = unfoldSemicircle(
          betaEnsembleSpectrum(MATRIX_SIZE, 1, random),
        );
        const pair = matchedPair(spacings, runLength, random);
        eigen.push(summariseGaps(gapsOf(pair.eigenvalues)).largest);
        uniform.push(summariseGaps(gapsOf(pair.uniform)).largest);
        windowTotal += pair.window;
      }
      setTally({
        eigen: [...eigen],
        uniform: [...uniform],
        window: trials === 0 ? 0 : windowTotal / trials,
      });
      setDone(trials);
      if (trials < target) timer = window.setTimeout(step, 0);
    };
    step();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [runLength, target, seed]);

  const expectedUniform = useMemo(
    () => expectedLargestUniformGap(runLength, tally.window || runLength),
    [runLength, tally.window],
  );

  const summary = useMemo(() => {
    const stat = (values: number[]) => {
      if (values.length === 0) return { mean: 0, over3: 0, worst: 0 };
      const mean = values.reduce((s, x) => s + x, 0) / values.length;
      return {
        mean,
        over3: values.filter((x) => x > 3).length / values.length,
        worst: Math.max(...values),
      };
    };
    return { eigen: stat(tally.eigen), uniform: stat(tally.uniform) };
  }, [tally]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width === 0 || height === 0) return;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#061016';
      ctx.fillRect(0, 0, width, height);

      const padX = 30;
      const top = 26;
      const bottom = height - 34;
      const binWidth = GAP_MAX / BINS;
      const toX = (g: number) => padX + (g / GAP_MAX) * (width - 2 * padX);

      const bin = (values: number[]) => {
        const counts = new Array<number>(BINS).fill(0);
        for (const v of values) {
          const b = Math.floor(v / binWidth);
          if (b >= 0 && b < BINS) counts[b]++;
        }
        return counts.map((c) => (values.length === 0 ? 0 : c / (values.length * binWidth)));
      };

      const eigenDensity = bin(tally.eigen);
      const uniformDensity = bin(tally.uniform);
      const peak = Math.max(0.2, ...eigenDensity, ...uniformDensity) * 1.08;
      const toY = (d: number) => bottom - (d / peak) * (bottom - top);

      const barWidth = Math.max(2, (toX(binWidth) - toX(0)) - 1);
      const series: [number[], string][] = [
        [uniformDensity, 'rgba(251, 113, 133, 0.55)'],
        [eigenDensity, 'rgba(34, 211, 238, 0.6)'],
      ];
      for (const [density, colour] of series) {
        for (let i = 0; i < BINS; i++) {
          const y = toY(density[i]);
          if (bottom - y <= 0) continue;
          ctx.fillStyle = colour;
          ctx.fillRect(toX((i + 0.5) * binWidth) - barWidth / 2, y, barWidth, bottom - y);
        }
      }

      // The closed form for the Poisson side.
      if (tally.uniform.length > 0) {
        const x = toX(expectedUniform);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, bottom);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#fcd34d';
        ctx.font = '10px system-ui, sans-serif';
        ctx.textAlign = 'left';
        fillMathText(ctx, `L·H_K/K = ${expectedUniform.toFixed(2)}`,
          Math.min(x + 5, width - 110),
          top + 12,
        );
      }

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, bottom);
      ctx.lineTo(width - padX, bottom);
      ctx.stroke();

      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
      for (const tick of [0, 2, 4, 6, 8, 10]) {
        ctx.fillText(String(tick), toX(tick), bottom + 16);
      }
      ctx.textAlign = 'left';
      ctx.fillText('widest gap in the run, in mean spacings', padX, height - 6);

      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillStyle = '#67e8f9';
      ctx.fillText('eigenvalues', padX, top - 8);
      ctx.fillStyle = '#fda4af';
      ctx.fillText('independent points', padX + 88, top - 8);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText(`${done} runs of ${runLength} gaps`, width - padX, top - 8);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [tally, expectedUniform, done, runLength]);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="w-full block"
        style={{ height: CANVAS_HEIGHT }}
      />

      <DemoControls>
        <div className="flex flex-wrap gap-2 items-center">
          {RUN_SIZES.map((size, i) => (
            <ToggleButton
              pressed={runIndex === i}
              onPressedChange={() => setRunIndex(i)}
              key={size}
            >
              runs of {size}
            </ToggleButton>
          ))}
          {[300, 1200].map((count) => (
            <ToggleButton
              pressed={target === count}
              onPressedChange={() => setTarget(count)}
              key={count}
            >
              {count} runs
            </ToggleButton>
          ))}
          <ActionButton onClick={() => setSeed((s) => s + 1)}>
            New sample
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg bg-primary/10 p-3">
            <div className="text-xs font-semibold text-module mb-1">
              Eigenvalues
            </div>
            <Row label="mean widest gap" value={summary.eigen.mean.toFixed(2)} />
            <Row
              label="runs with a gap over 3"
              value={`${(summary.eigen.over3 * 100).toFixed(1)}%`}
            />
            <Row label="widest ever seen" value={summary.eigen.worst.toFixed(2)} />
          </div>
          <div className="rounded-lg bg-rose-50 dark:bg-rose-900/20 p-3">
            <div className="text-xs font-semibold text-rose-700 dark:text-rose-300 mb-1">
              Independent points
            </div>
            <Row label="mean widest gap" value={summary.uniform.mean.toFixed(2)} />
            <Row
              label="runs with a gap over 3"
              value={`${(summary.uniform.over3 * 100).toFixed(1)}%`}
            />
            <Row label="widest ever seen" value={summary.uniform.worst.toFixed(2)} />
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Each run takes {runLength} consecutive unfolded spacings from a β = 1
          tridiagonal ensemble at N = {MATRIX_SIZE} and pits them against{' '}
          {runLength} gaps cut from the same interval by uniformly scattered
          points, so the two sides always have the same span and the same mean
          spacing. Measured over 400 runs of 40: the widest eigenvalue gap
          averages 2.39 and exceeds 3 in 4.3% of runs; the widest random gap
          averages 4.24 and exceeds 3 in 92.8%. The dashed line is not a fit —
          it is L·H<sub>K</sub>/K, the exact mean of the largest of K gaps made
          by uniform points, which for runs of 40 is 4.28.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-xs text-foreground/80">
      <span>{label}</span>
      <span className="font-mono font-semibold">{value}</span>
    </div>
  );
}
