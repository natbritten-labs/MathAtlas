'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { moments } from '@/lib/random-matrix/statistics';
import {
  DEMO_SHELL,
  HistogramChart,
  Stat,
} from '../TracyWidom/chart';
import { TRACY_WIDOM_MOMENTS, logLogSlope } from '../TracyWidom/edge';
import { useAccumulator } from '../TracyWidom/useAccumulator';
import {
  lisScale,
  longestIncreasingLength,
  longestIncreasingSubsequence,
  randomPermutation,
} from './lis';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

/**
 * The hero of the lesson, and the reason the lesson exists.
 *
 * Shuffle a deck of n cards. Pick out the longest run of cards whose values
 * increase, taking them in order but not necessarily next to each other. That
 * length concentrates near 2*sqrt(n), and its fluctuation around 2*sqrt(n),
 * divided by n^(1/6), follows the Tracy-Widom distribution for beta = 2 — the
 * same law as the largest eigenvalue of a random Hermitian matrix.
 *
 * There is no matrix in the setup. There is no symmetry, no spectrum, no
 * eigenvalue. There is a deck of cards.
 *
 * Patience sorting computes the length in O(n log n), which is what makes it
 * possible to average over thousands of shuffles of tens of thousands of cards
 * in a browser tab.
 */

const SIZES = [400, 1600, 6400, 25600];
const SWEEP_SIZES = [400, 1600, 6400, 25600];
const BATCH = 40;
const TW2 = TRACY_WIDOM_MOMENTS[2];

export function LongestIncreasingSubsequence() {
  const [n, setN] = useState(1600);
  const seedRef = useRef(31);

  const batch = useCallback(
    (index: number) => {
      const random = makeSeededRandom(seedRef.current + index * 9973 + n);
      return Array.from({ length: BATCH }, () =>
        lisScale(longestIncreasingLength(randomPermutation(n, random)), n),
      );
    },
    [n],
  );

  const { samples, running, run, reset } = useAccumulator<number>(batch);

  useEffect(() => {
    reset();
  }, [n, reset]);

  const measured = useMemo(() => moments(samples), [samples]);
  const enough = samples.length >= 300;
  const meanLength = enough ? measured.mean * Math.pow(n, 1 / 6) + 2 * Math.sqrt(n) : null;

  return (
    <div className={DEMO_SHELL}>
      <PermutationView n={n} />

      <HistogramChart
        samples={samples}
        min={-6}
        max={2.5}
        bins={42}
        height={250}
        markers={[
          { at: TW2.mean, label: 'Tracy–Widom mean', colour: '#f59e0b' },
          ...(enough ? [{ at: measured.mean, label: 'measured', colour: '#22d3ee' }] : []),
        ]}
        note={`${samples.length.toLocaleString()} shuffles of ${n.toLocaleString()} cards`}
        xLabel="(L − 2√n) ÷ n^(1/6)"
      />

      <div className="space-y-4 border-t p-4">
        <div>
          <span className="block text-xs text-muted-foreground mb-1">
            Cards in the deck
          </span>
          <div className="flex gap-1">
            {SIZES.map((size) => (
              <ToggleButton pressed={n === size} onPressedChange={() => setN(size)} key={size}>
                {size.toLocaleString()}
              </ToggleButton>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => run(10)} disabled={running}>
            <MathText>{running ? 'Shuffling…' : `Shuffle ${(BATCH * 10).toLocaleString()} more`}</MathText>
          </ActionButton>
          <ActionButton onClick={() => run(40)} disabled={running}>
            Shuffle {(BATCH * 40).toLocaleString()}
          </ActionButton>
          <ActionButton
            onClick={() => {
              seedRef.current += 611953;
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
                <th className="text-left font-medium px-3 py-2">Statistic</th>
                <th className="text-right font-medium px-3 py-2">Measured from shuffles</th>
                <th className="text-right font-medium px-3 py-2">Tracy–Widom (β = 2)</th>
              </tr>
            </thead>
            <tbody className="font-mono text-foreground">
              {(
                [
                  ['Mean', measured.mean, TW2.mean],
                  ['Variance', measured.variance, TW2.variance],
                  ['Skewness', measured.skewness, TW2.skewness],
                ] as [string, number, number][]
              ).map(([label, got, want]) => (
                <tr key={label} className="border-t border-border">
                  <td className="px-3 py-2 font-sans text-foreground/80"><MathText>{label}</MathText></td>
                  <td className="px-3 py-2 text-right text-module">
                    {enough ? got.toFixed(4) : '—'}
                  </td>
                  <td className="px-3 py-2 text-right text-amber-600 dark:text-amber-400">
                    {want.toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat
            value={meanLength === null ? '—' : meanLength.toFixed(1)}
            label="mean longest increasing run"
          />
          <Stat value={(2 * Math.sqrt(n)).toFixed(1)} label="2√n" tone="amber" />
          <Stat
            value={meanLength === null ? '—' : (meanLength / (2 * Math.sqrt(n))).toFixed(4)}
            label="ratio — heading for 1, from below"
          />
          <Stat
            value={enough ? Math.sqrt(measured.variance).toFixed(4) : '—'}
            label={`spread ÷ ⁶√n — Tracy–Widom gives ${Math.sqrt(TW2.variance).toFixed(4)}`}
            tone="muted"
          />
        </div>

        <ScalingCheck />

        <p className="text-xs text-muted-foreground">
          Each sample is one uniformly random permutation, shuffled by
          Fisher–Yates and measured by patience sorting — deal each card onto the
          leftmost pile whose top card is at least as large, or start a new pile,
          and the number of piles at the end is exactly the length of a longest
          increasing subsequence. No matrix is constructed anywhere in this demo.
        </p>
      </div>
    </div>
  );
}

/** One shuffle, drawn as points, with a longest increasing run picked out. */
function PermutationView({ n }: { n: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [seed, setSeed] = useState(1);
  const display = Math.min(n, 400);

  const sample = useMemo(() => {
    const permutation = randomPermutation(display, makeSeededRandom(seed * 7919 + display));
    return { permutation, run: longestIncreasingSubsequence(permutation) };
  }, [display, seed]);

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

      const pad = 14;
      const { permutation, run } = sample;
      const size = permutation.length;
      const toX = (i: number) => pad + (i / Math.max(1, size - 1)) * (width - 2 * pad);
      const toY = (v: number) => height - pad - (v / Math.max(1, size - 1)) * (height - 2 * pad);

      ctx.fillStyle = 'rgba(148,163,184,0.45)';
      for (let i = 0; i < size; i++) {
        ctx.fillRect(toX(i) - 1, toY(permutation[i]) - 1, 2, 2);
      }

      ctx.strokeStyle = 'rgba(34,211,238,0.75)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      run.forEach((index, k) => {
        const x = toX(index);
        const y = toY(permutation[index]);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      ctx.fillStyle = '#22d3ee';
      for (const index of run) {
        ctx.beginPath();
        ctx.arc(toX(index), toY(permutation[index]), 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(226,232,240,0.9)';
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      fillMathText(ctx, `one shuffle of ${size} cards · longest increasing run ${run.length} · 2√n = ${(2 * Math.sqrt(size)).toFixed(1)}`,
        10,
        16,
      );
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [sample]);

  return (
    <div className="relative">
      <canvas ref={canvasRef} className="w-full block" style={{ height: 190 }} />
      <button
        onClick={() => setSeed((s) => s + 1)}
        className="absolute right-3 bottom-3 px-2 py-1 rounded text-[11px] font-medium bg-white/10 text-cyan-200 hover:bg-white/20 transition-colors"
      >
        Reshuffle
      </button>
    </div>
  );
}

/**
 * The scaling claim, measured rather than asserted: does the spread really grow
 * like n^(1/6)?
 */
function ScalingCheck() {
  const [rows, setRows] = useState<{ n: number; mean: number; sd: number }[]>([]);
  const [running, setRunning] = useState(false);
  const cancelled = useRef(false);
  const TRIALS = 500;

  useEffect(
    () => () => {
      cancelled.current = true;
    },
    [],
  );

  const sweep = () => {
    cancelled.current = false;
    setRunning(true);
    setRows([]);
    let i = 0;
    const step = () => {
      if (cancelled.current) {
        setRunning(false);
        return;
      }
      const size = SWEEP_SIZES[i];
      const random = makeSeededRandom(555 + size);
      const lengths: number[] = [];
      for (let t = 0; t < TRIALS; t++) {
        lengths.push(longestIncreasingLength(randomPermutation(size, random)));
      }
      const m = moments(lengths);
      setRows((prev) => [...prev, { n: size, mean: m.mean, sd: Math.sqrt(m.variance) }]);
      i++;
      if (i >= SWEEP_SIZES.length) {
        setRunning(false);
        return;
      }
      window.setTimeout(step, 0);
    };
    window.setTimeout(step, 0);
  };

  const exponent =
    rows.length >= 3 ? logLogSlope(rows.map((r) => ({ x: r.n, y: r.sd }))) : NaN;

  return (
    <div className="rounded-lg bg-muted/50 p-3 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton onClick={sweep} disabled={running}>
          <MathText>{running ? `Measuring n = ${SWEEP_SIZES[rows.length] ?? ''}…` : 'Check the n^(1/6) scaling'}</MathText>
        </ActionButton>
        {rows.length >= 3 && (
          <span className="text-xs text-foreground/80 font-mono">
            fitted exponent {exponent.toFixed(4)} — 1/6 = 0.1667
          </span>
        )}
      </div>

      {rows.length > 0 && (
        <table className="w-full text-xs font-mono">
          <thead>
            <tr className="text-muted-foreground font-sans">
              <th className="text-left font-medium pb-1">n</th>
              <th className="text-right font-medium pb-1">mean L ÷ 2√n</th>
              <th className="text-right font-medium pb-1">sd of L</th>
              <th className="text-right font-medium pb-1">sd ÷ n<sup>1/6</sup></th>
            </tr>
          </thead>
          <tbody className="text-foreground">
            {rows.map((row) => (
              <tr key={row.n} className="border-t border-border">
                <td className="py-1">{row.n.toLocaleString()}</td>
                <td className="py-1 text-right">{(row.mean / (2 * Math.sqrt(row.n))).toFixed(4)}</td>
                <td className="py-1 text-right">{row.sd.toFixed(4)}</td>
                <td className="py-1 text-right text-module">
                  {(row.sd / Math.pow(row.n, 1 / 6)).toFixed(4)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <p className="text-[11px] text-muted-foreground">
        {TRIALS} shuffles at each size. The convergence is slow and it is worth
        being honest about it: over n = 2,500 to 160,000 with far more samples
        than this button uses, the fitted exponent measured{' '}
        <span className="font-mono">0.183</span> rather than 0.167, and the
        segment-by-segment fits fell steadily — 0.197, then 0.180, then 0.173 —
        as n grew. The cleaner signal is the last column: sd ÷ n<sup>1/6</sup>{' '}
        measured 0.843, 0.879, 0.895 and 0.903 across those sizes, against the
        Tracy–Widom value of 0.9018. The constant arrives; the crude exponent fit
        lags behind it.
      </p>
    </div>
  );
}
