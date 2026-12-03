'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { betaEnsembleSpectrum, makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { unfoldSemicircle } from '@/lib/random-matrix/statistics';
import { gapsOf, matchedPair, summariseGaps } from './gaps';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';

/**
 * The demo the whole lesson exists for.
 *
 * Two rows of points, the same number of them, spanning the same interval, so
 * the same average spacing. One row is the eigenvalues of a matrix; the other
 * is that many independent random numbers. Nobody needs the difference
 * explained. The eigenvalues look combed; the random points come in knots with
 * bald patches between them.
 *
 * The guess mode is here because being told is weaker than noticing. Hide the
 * labels, shuffle the rows, and a reader who has never heard of level repulsion
 * will still get it right nearly every time.
 */

const MATRIX_SIZE = 600;
const CANVAS_HEIGHT = 320;
const AUTO_MS = 1600;

export function RepulsionVsPoisson() {
  const [count, setCount] = useState(40);
  const [beta, setBeta] = useState<1 | 2>(1);
  const [seed, setSeed] = useState(1848);
  const [auto, setAuto] = useState(false);
  const [showGaps, setShowGaps] = useState(true);
  const [guessing, setGuessing] = useState(false);
  const [answer, setAnswer] = useState<'top' | 'bottom' | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const canvasRef = useRef<HTMLCanvasElement>(null);

  /** Which strip the eigenvalues are drawn in — randomised while guessing. */
  const matrixOnTop = useMemo(() => {
    if (!guessing) return true;
    return makeSeededRandom(seed * 7919 + 13)() < 0.5;
  }, [guessing, seed]);

  const pair = useMemo(() => {
    const random = makeSeededRandom(seed);
    const spacings = unfoldSemicircle(
      betaEnsembleSpectrum(MATRIX_SIZE, beta, random),
    );
    return matchedPair(spacings, count, random);
  }, [seed, count, beta]);

  const eigenGaps = useMemo(() => gapsOf(pair.eigenvalues), [pair]);
  const uniformGaps = useMemo(() => gapsOf(pair.uniform), [pair]);
  const eigenSummary = useMemo(() => summariseGaps(eigenGaps), [eigenGaps]);
  const uniformSummary = useMemo(() => summariseGaps(uniformGaps), [uniformGaps]);

  const reroll = useCallback(() => {
    setSeed((s) => s + 1);
    setAnswer(null);
  }, []);

  useEffect(() => {
    if (!auto) return;
    const timer = window.setInterval(reroll, AUTO_MS);
    return () => window.clearInterval(timer);
  }, [auto, reroll]);

  const respond = (choice: 'top' | 'bottom') => {
    if (answer !== null) return;
    setAnswer(choice);
    const correct = (choice === 'top') === matrixOnTop;
    setScore((s) => ({ right: s.right + (correct ? 1 : 0), total: s.total + 1 }));
  };

  const revealed = !guessing || answer !== null;

  /* ------------------------------------------------------------------ */
  /* Drawing                                                             */
  /* ------------------------------------------------------------------ */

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

      const padX = 22;
      const usable = width - 2 * padX;
      const toX = (v: number) => padX + (v / pair.window) * usable;

      const stripHeight = 78;
      const topY = 62;
      const bottomY = height - 92;

      const strips: {
        y: number;
        positions: number[];
        summary: ReturnType<typeof summariseGaps>;
        isMatrix: boolean;
        tag: string;
      }[] = [
        {
          y: topY,
          positions: matrixOnTop ? pair.eigenvalues : pair.uniform,
          summary: matrixOnTop ? eigenSummary : uniformSummary,
          isMatrix: matrixOnTop,
          tag: guessing ? 'A' : 'eigenvalues of a random matrix',
        },
        {
          y: bottomY,
          positions: matrixOnTop ? pair.uniform : pair.eigenvalues,
          summary: matrixOnTop ? uniformSummary : eigenSummary,
          isMatrix: !matrixOnTop,
          tag: guessing ? 'B' : 'the same many independent random numbers',
        },
      ];

      for (const strip of strips) {
        const colour =
          revealed && strip.isMatrix
            ? { line: '#22d3ee', glow: 'rgba(34, 211, 238, 0.30)', text: '#67e8f9' }
            : revealed
              ? { line: '#fb7185', glow: 'rgba(251, 113, 133, 0.30)', text: '#fda4af' }
              : { line: '#e2e8f0', glow: 'rgba(226, 232, 240, 0.22)', text: '#e2e8f0' };

        // Band.
        ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
        ctx.fillRect(padX, strip.y - stripHeight / 2, usable, stripHeight);

        // The biggest gap, shaded.
        if (showGaps && strip.summary.largestIndex >= 0) {
          const a = strip.positions[strip.summary.largestIndex];
          const b = strip.positions[strip.summary.largestIndex + 1];
          ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
          ctx.fillRect(toX(a), strip.y - stripHeight / 2, toX(b) - toX(a), stripHeight);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
          ctx.lineWidth = 1;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(toX(a), strip.y - stripHeight / 2);
          ctx.lineTo(toX(a), strip.y + stripHeight / 2);
          ctx.moveTo(toX(b), strip.y - stripHeight / 2);
          ctx.lineTo(toX(b), strip.y + stripHeight / 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#fcd34d';
          ctx.font = '600 11px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(
            `widest gap ${strip.summary.largest.toFixed(2)}`,
            Math.max(60, Math.min(width - 60, (toX(a) + toX(b)) / 2)),
            strip.y - stripHeight / 2 - 5,
          );
        }

        // The points.
        ctx.strokeStyle = colour.glow;
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (const p of strip.positions) {
          ctx.moveTo(toX(p), strip.y - stripHeight / 2 + 8);
          ctx.lineTo(toX(p), strip.y + stripHeight / 2 - 8);
        }
        ctx.stroke();

        ctx.strokeStyle = colour.line;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (const p of strip.positions) {
          ctx.moveTo(toX(p), strip.y - stripHeight / 2 + 8);
          ctx.lineTo(toX(p), strip.y + stripHeight / 2 - 8);
        }
        ctx.stroke();

        ctx.fillStyle = colour.text;
        ctx.font = guessing && !revealed ? '600 15px system-ui, sans-serif' : '600 12px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(strip.tag, padX, strip.y - stripHeight / 2 - 22);
      }

      ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
      ctx.font = '10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `${pair.gapCount} gaps across the same span — average spacing 1 in both rows`,
        width / 2,
        height - 12,
      );
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [
    pair,
    eigenSummary,
    uniformSummary,
    matrixOnTop,
    guessing,
    revealed,
    showGaps,
  ]);

  const tightEigen = eigenGaps.filter((g) => g < 0.3).length;
  const tightUniform = uniformGaps.filter((g) => g < 0.3).length;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="w-full block"
        style={{ height: CANVAS_HEIGHT }}
      />

      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={reroll}>
            Re-roll both rows
          </ActionButton>
          <ToggleButton pressed={auto} onPressedChange={() => setAuto((a) => !a)}>
            {auto ? 'Stop' : 'Roll continuously'}
          </ToggleButton>
          <ToggleButton
            pressed={guessing}
            onPressedChange={() => {
              setGuessing((g) => !g);
              setAnswer(null);
              setScore({ right: 0, total: 0 });
            }}
            tone="amber"
          >
            {guessing ? 'Show the labels' : 'Hide the labels and guess'}
          </ToggleButton>
          <ActionButton onClick={() => setShowGaps((s) => !s)}>
            {showGaps ? 'Hide widest gaps' : 'Mark widest gaps'}
          </ActionButton>
          <ActionButton onClick={() => setBeta((b) => (b === 1 ? 2 : 1))}>
            β = {beta} ({beta === 1 ? 'real symmetric' : 'complex Hermitian'})
          </ActionButton>
        </div>

        {guessing && (
          <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-3 space-y-2">
            <p className="text-sm text-amber-800 dark:text-amber-200">
              {answer === null
                ? 'Which row came out of a matrix?'
                : (answer === 'top') === matrixOnTop
                  ? `Right — it was ${matrixOnTop ? 'A' : 'B'}.`
                  : `No: it was ${matrixOnTop ? 'A' : 'B'}.`}
            </p>
            <div className="flex flex-wrap gap-2 items-center">
              <ActionButton
                primary
                tone="amber"
                onClick={() => respond('top')}
                disabled={answer !== null}
              >
                A is the matrix
              </ActionButton>
              <ActionButton
                primary
                tone="amber"
                onClick={() => respond('bottom')}
                disabled={answer !== null}
              >
                B is the matrix
              </ActionButton>
              <ActionButton onClick={reroll}>
                Next pair
              </ActionButton>
              <span className="text-xs font-mono text-amber-700 dark:text-amber-300">
                {score.right} / {score.total} correct
              </span>
            </div>
          </div>
        )}

        <LabeledSlider
          label="Points per row"
          value={count}
          displayValue={count + 1}
          min={15}
          max={90}
          onValueChange={setCount}
        />

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg bg-primary/10 p-3">
            <div className="text-xs font-semibold text-module mb-1">
              Eigenvalues
            </div>
            <Row label="widest gap" value={eigenSummary.largest.toFixed(2)} />
            <Row label="tightest gap" value={eigenSummary.smallest.toFixed(3)} />
            <Row label="gaps under 0.3" value={String(tightEigen)} />
          </div>
          <div className="rounded-lg bg-rose-50 dark:bg-rose-900/20 p-3">
            <div className="text-xs font-semibold text-rose-700 dark:text-rose-300 mb-1">
              Independent points
            </div>
            <Row label="widest gap" value={uniformSummary.largest.toFixed(2)} />
            <Row label="tightest gap" value={uniformSummary.smallest.toFixed(3)} />
            <Row label="gaps under 0.3" value={String(tightUniform)} />
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          The eigenvalue row is a β = {beta} tridiagonal ensemble at N ={' '}
          {MATRIX_SIZE}, unfolded to mean spacing 1 and cropped to a run in the
          bulk; the other row pins its two ends to the same interval and
          scatters the rest uniformly, so both rows have {pair.gapCount} gaps
          with the same total length. Nothing is stretched to fit. Over long
          runs at β = 1, about 7% of eigenvalue gaps come in under 0.3 against
          about 26% of the random ones — 6.8% and 25.9% are the closed-form
          values — and the widest gap in a run of 40 averages 2.4 for
          eigenvalues against 4.2 for random points.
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
