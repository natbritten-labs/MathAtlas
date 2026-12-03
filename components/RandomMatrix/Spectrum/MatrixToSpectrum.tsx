'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  denseSymmetric,
  makeSeededRandom,
  semicircleDensity,
} from '@/lib/random-matrix/ensembles';
import { symmetricEigenvalues } from '@/lib/random-matrix/eigen';
import {
  densityAtOrigin,
  SEMICIRCLE_PEAK,
  spectrumHistogram,
} from './spectrumHistogram';
import { ActionButton, DemoFrame } from '@/components/shared/DemoControls';

/**
 * An 8x8 matrix the reader can read off the screen, and its eigenvalues.
 *
 * The whole point of this one is provenance. Every later demo shows a spectrum
 * with the matrix hidden behind it; here the matrix is right there, the entries
 * are legible, and the eigenvalues underneath are that matrix's and no other's.
 * Re-rolling scatters the eigenvalues, but the pile they land in does not move.
 */

const SIZE = 8;
const AXIS_MIN = -3;
const AXIS_MAX = 3;
const CANVAS_HEIGHT = 230;

export function MatrixToSpectrum() {
  const [seed, setSeed] = useState(20260101);
  const [pooledHistory, setPooledHistory] = useState<number[]>([]);
  const [showNumbers, setShowNumbers] = useState(true);
  const [focus, setFocus] = useState<{ i: number; j: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const matrix = useMemo(
    () => denseSymmetric(SIZE, makeSeededRandom(seed)),
    [seed],
  );
  const eigenvalues = useMemo(() => symmetricEigenvalues(matrix), [matrix]);

  const pooled = useMemo(
    () => [...pooledHistory, ...eigenvalues],
    [pooledHistory, eigenvalues],
  );
  const rolls = Math.round(pooled.length / SIZE);

  const largestEntry = useMemo(() => {
    let max = 0;
    for (const row of matrix) for (const v of row) max = Math.max(max, Math.abs(v));
    return max;
  }, [matrix]);

  const reroll = () => {
    setPooledHistory((prev) => [...prev, ...eigenvalues]);
    setSeed((s) => s + 1);
  };

  const reset = () => {
    setPooledHistory([]);
    setSeed(20260101);
  };

  /* ------------------------------------------------------------------ */
  /* The spectrum line and the pile it accumulates into                  */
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

      const padX = 18;
      const toX = (v: number) =>
        padX + ((v - AXIS_MIN) / (AXIS_MAX - AXIS_MIN)) * (width - 2 * padX);

      const axisY = 64;
      const histTop = 106;
      const histBottom = height - 26;

      // The support of the semicircle, drawn behind everything.
      ctx.fillStyle = 'rgba(34, 211, 238, 0.07)';
      ctx.fillRect(toX(-2), 18, toX(2) - toX(-2), histBottom - 18);

      // Axis.
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(toX(AXIS_MIN), axisY);
      ctx.lineTo(toX(AXIS_MAX), axisY);
      ctx.stroke();

      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      for (const tick of [-3, -2, -1, 0, 1, 2, 3]) {
        const x = toX(tick);
        ctx.strokeStyle =
          Math.abs(tick) === 2 ? 'rgba(34, 211, 238, 0.55)' : 'rgba(148, 163, 184, 0.3)';
        ctx.beginPath();
        ctx.moveTo(x, axisY - 4);
        ctx.lineTo(x, axisY + 4);
        ctx.stroke();
        ctx.fillStyle =
          Math.abs(tick) === 2 ? 'rgba(103, 232, 249, 0.9)' : 'rgba(148, 163, 184, 0.75)';
        ctx.fillText(String(tick), x, axisY + 17);
      }

      // Every eigenvalue ever rolled, faintly.
      if (pooledHistory.length > 0) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const v of pooledHistory) {
          const x = toX(v);
          ctx.moveTo(x, axisY - 22);
          ctx.lineTo(x, axisY - 6);
        }
        ctx.stroke();
      }

      // This matrix's eight eigenvalues.
      for (const v of eigenvalues) {
        const x = toX(v);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, axisY - 26);
        ctx.lineTo(x, axisY);
        ctx.stroke();
        ctx.fillStyle = '#a5f3fc';
        ctx.beginPath();
        ctx.arc(x, axisY - 28, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(165, 243, 252, 0.9)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText('this matrix — 8 eigenvalues', padX, 16);

      // The pile. Below a few rolls a histogram of eight numbers is all spikes
      // and says nothing, so it waits until there is something to see.
      const histogram = spectrumHistogram(pooled, -3, 3, 30);
      const baseline = histBottom;
      const enoughToPile = pooled.length >= 24;
      const peak = enoughToPile ? Math.max(0.44, ...histogram.density) : 0.44;
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(
        enoughToPile
          ? `all ${rolls} ${rolls === 1 ? 'roll' : 'rolls'} pooled — ${pooled.length} eigenvalues`
          : `${pooled.length} eigenvalues so far — re-roll a few times and a shape appears`,
        padX,
        histTop - 8,
      );

      if (enoughToPile) {
        const barWidth = (toX(histogram.centres[1]) - toX(histogram.centres[0])) - 1;
        for (let i = 0; i < histogram.centres.length; i++) {
          const h = Math.min(1, histogram.density[i] / peak) * (baseline - histTop);
          if (h <= 0) continue;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
          ctx.fillRect(toX(histogram.centres[i]) - barWidth / 2, baseline - h, barWidth, h);
        }
      }

      // The semicircle, for comparison.
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let px = 0; px <= 260; px++) {
        const v = AXIS_MIN + (px / 260) * (AXIS_MAX - AXIS_MIN);
        const y = baseline - (semicircleDensity(v) / peak) * (baseline - histTop);
        if (px === 0) ctx.moveTo(toX(v), y);
        else ctx.lineTo(toX(v), y);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, baseline);
      ctx.lineTo(width - padX, baseline);
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = '10px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('semicircle', width - padX, histTop + 4);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [eigenvalues, pooled, pooledHistory, rolls]);

  const cellColour = (value: number) => {
    const alpha = Math.min(1, Math.abs(value) / 0.85) * 0.8;
    return value >= 0
      ? `rgba(34, 211, 238, ${alpha})`
      : `rgba(251, 146, 60, ${alpha})`;
  };

  const measuredOrigin = densityAtOrigin(pooled);

  return (
    <DemoFrame>
      <div className="p-4 bg-[#061016]">
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <div className="w-full sm:w-auto">
            <div
              className="grid gap-px rounded-md overflow-hidden select-none"
              style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
              onPointerLeave={() => setFocus(null)}
            >
              {matrix.map((row, i) =>
                row.map((value, j) => {
                  const mirrored =
                    focus !== null &&
                    ((focus.i === i && focus.j === j) ||
                      (focus.i === j && focus.j === i));
                  return (
                    <div
                      key={`${i}-${j}`}
                      onPointerEnter={() => setFocus({ i, j })}
                      onPointerDown={() => setFocus({ i, j })}
                      className={`aspect-square flex items-center justify-center font-mono leading-none transition-shadow ${
                        showNumbers ? 'text-[8px] sm:text-[10px]' : ''
                      } ${
                        mirrored
                          ? 'ring-2 ring-inset ring-cyan-200'
                          : i === j
                            ? 'ring-1 ring-inset ring-white/25'
                            : ''
                      }`}
                      style={{
                        backgroundColor: cellColour(value),
                        width: showNumbers ? 34 : 24,
                        color: Math.abs(value) > 0.5 ? '#04141c' : '#cbd5e1',
                      }}
                    >
                      {showNumbers ? value.toFixed(1) : ''}
                    </div>
                  );
                }),
              )}
            </div>
            <p className="text-[10px] text-gray-400 mt-2 font-mono">
              {focus
                ? `a[${focus.i + 1}][${focus.j + 1}] = ${matrix[focus.i][focus.j].toFixed(4)}  =  a[${focus.j + 1}][${focus.i + 1}]`
                : 'hover or tap a cell — the mirror lights up too'}
            </p>
          </div>

          <div className="flex-1 text-xs text-gray-300 space-y-2 min-w-0">
            <p className="text-gray-400 leading-relaxed">
              Sixty-four numbers, thirty-six of them independent — the other
              twenty-eight are copies, because the matrix has to be symmetric
              for its eigenvalues to be real. Nothing was chosen. Every entry
              is a fresh Gaussian draw, scaled by 1/√8 — with an extra factor
              of √2 on the diagonal.
            </p>
            <div className="grid grid-cols-2 gap-2 font-mono">
              <Readout label="λ smallest" value={eigenvalues[0].toFixed(3)} />
              <Readout
                label="λ largest"
                value={eigenvalues[eigenvalues.length - 1].toFixed(3)}
              />
              <Readout label="largest entry" value={largestEntry.toFixed(3)} />
              <Readout
                label="trace = Σλ"
                value={eigenvalues.reduce((s, x) => s + x, 0).toFixed(3)}
              />
            </div>
          </div>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        className="w-full block"
        style={{ height: CANVAS_HEIGHT }}
      />

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={reroll}>
            Re-roll the matrix
          </ActionButton>
          <ActionButton onClick={() => setShowNumbers((s) => !s)}>
            {showNumbers ? 'Heat map only' : 'Show the numbers'}
          </ActionButton>
          <ActionButton onClick={reset}>
            Clear the pile
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <Stat value={String(rolls)} label="matrices rolled" />
          <Stat
            value={rolls < 3 ? '—' : measuredOrigin.toFixed(3)}
            label={`density at 0, against 1/π = ${SEMICIRCLE_PEAK.toFixed(4)}`}
          />
          <Stat
            value={`${((pooled.filter((v) => Math.abs(v) <= 2).length / pooled.length) * 100).toFixed(0)}%`}
            label="of all eigenvalues inside [−2, 2]"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Dense 8×8 symmetric matrix, entries drawn one at a time, eigenvalues by
          cyclic Jacobi rotations — no shortcut and no ensemble formula. Eight
          eigenvalues are far too few to look like anything, and the ones from a
          single matrix will happily wander past ±2. Pooled over thousands of
          8×8 draws the density at the origin measures 0.308 against the
          semicircle&rsquo;s 1/π ≈ 0.3183, and 97.1% of eigenvalues land inside
          [−2, 2]. The shape is already there at eight; it is just buried under
          the noise of eight samples.
        </p>
      </div>
    </DemoFrame>
  );
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded bg-white/5 px-2 py-1.5">
      <div className="text-cyan-300 text-sm">{value}</div>
      <div className="text-[9px] text-gray-500 leading-tight">{label}</div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="text-lg font-bold font-mono text-module truncate">
        {value}
      </div>
      <div className="text-[10px] text-muted-foreground leading-tight">
        {label}
      </div>
    </div>
  );
}
