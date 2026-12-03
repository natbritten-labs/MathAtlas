'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { findZetaZeros, meanZeroSpacing } from '@/lib/random-matrix/zeta-zeros';
import {
  unfoldZetaZeros,
  unfoldSemicircle,
  densityHistogram,
  distanceToDensity,
  wignerSurmise,
  poissonSpacing,
} from '@/lib/random-matrix/statistics';
import { betaEnsembleSpectrum, makeSeededRandom } from '@/lib/random-matrix/ensembles';
import { DemoControls, DemoFrame, ToggleButton } from '@/components/shared/DemoControls';

/**
 * The claim the whole module is built around, run twice in front of the reader.
 *
 * On the left, the zeros of the zeta function, found by hunting for sign
 * changes in the Hardy Z function. On the right, the eigenvalues of random
 * Hermitian matrices. Both are unfolded to mean spacing 1 and histogrammed
 * against the same curve.
 *
 * Neither side is tabulated. The zeros are computed when the reader presses the
 * button, and the eigenvalues come from matrices generated at the same moment.
 */

interface Sample {
  spacings: number[];
  zeroCount: number;
  elapsedMs: number;
  from: number;
  to: number;
}

const HEIGHT_RANGES: Array<{ label: string; from: number; to: number }> = [
  { label: 'the first zeros', from: 13, to: 500 },
  { label: 'height 2,000', from: 13, to: 2000 },
  { label: 'height 5,000', from: 3000, to: 5000 },
  { label: 'height 12,000', from: 9000, to: 12000 },
];

export function ZeroSpacingsVsGUE() {
  const [rangeIndex, setRangeIndex] = useState(1);
  const [sample, setSample] = useState<Sample | null>(null);
  const [computing, setComputing] = useState(false);
  const cancelled = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => () => { cancelled.current = true; }, []);

  // The matrix side: fixed and generated once, since it is not what the reader
  // is varying.
  const eigenSpacings = useMemo(() => {
    const random = makeSeededRandom(20260808);
    const out: number[] = [];
    for (let i = 0; i < 20; i++) {
      out.push(...unfoldSemicircle(betaEnsembleSpectrum(300, 2, random)));
    }
    return out;
  }, []);

  const compute = (index: number) => {
    const { from, to } = HEIGHT_RANGES[index];
    setComputing(true);
    window.setTimeout(() => {
      if (cancelled.current) return;
      const started = performance.now();
      const zeros = findZetaZeros(from, to);
      const spacings = unfoldZetaZeros(zeros);
      setSample({
        spacings,
        zeroCount: zeros.length,
        elapsedMs: performance.now() - started,
        from,
        to,
      });
      setComputing(false);
    }, 30);
  };

  useEffect(() => {
    compute(rangeIndex);
  }, [rangeIndex]);

  const zetaHistogram = useMemo(
    () => (sample ? densityHistogram(sample.spacings) : null),
    [sample],
  );
  const eigenHistogram = useMemo(
    () => densityHistogram(eigenSpacings),
    [eigenSpacings],
  );

  const zetaToGUE = zetaHistogram
    ? distanceToDensity(zetaHistogram, (s) => wignerSurmise(s, 2))
    : null;
  const zetaToGOE = zetaHistogram
    ? distanceToDensity(zetaHistogram, (s) => wignerSurmise(s, 1))
    : null;
  const zetaToPoisson = zetaHistogram
    ? distanceToDensity(zetaHistogram, poissonSpacing)
    : null;
  const eigenToGUE = distanceToDensity(eigenHistogram, (s) => wignerSurmise(s, 2));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#061016';
      ctx.fillRect(0, 0, width, height);

      const padding = { left: 44, right: 12, top: 14, bottom: 30 };
      const plotWidth = width - padding.left - padding.right;
      const plotHeight = height - padding.top - padding.bottom;
      const maxS = 3;
      const maxY = 1.15;
      const toX = (s: number) => padding.left + (s / maxS) * plotWidth;
      const toY = (y: number) => padding.top + plotHeight - (y / maxY) * plotHeight;

      // Axes
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding.left, padding.top);
      ctx.lineTo(padding.left, padding.top + plotHeight);
      ctx.lineTo(padding.left + plotWidth, padding.top + plotHeight);
      ctx.stroke();

      ctx.fillStyle = 'rgba(148,163,184,0.8)';
      ctx.font = '10px ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      for (let s = 0; s <= 3; s++) ctx.fillText(String(s), toX(s), height - 12);
      ctx.textAlign = 'right';
      for (const y of [0, 0.5, 1]) ctx.fillText(y.toFixed(1), padding.left - 6, toY(y) + 3);

      // Poisson reference
      ctx.strokeStyle = 'rgba(100,116,139,0.7)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 0; i <= 200; i++) {
        const s = (i / 200) * maxS;
        const p = toY(poissonSpacing(s));
        if (i === 0) ctx.moveTo(toX(s), p);
        else ctx.lineTo(toX(s), p);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Histograms as bars: zeta in amber, eigenvalues in cyan, drawn as
      // outlines so both stay readable where they overlap.
      const drawBars = (
        histogram: ReturnType<typeof densityHistogram>,
        colour: string,
        offset: number,
      ) => {
        ctx.strokeStyle = colour;
        ctx.lineWidth = 1.6;
        for (let i = 0; i < histogram.centres.length; i++) {
          const s = histogram.centres[i];
          if (s > maxS) break;
          const barWidth = (histogram.binWidth / maxS) * plotWidth;
          const x = toX(s) - barWidth / 2 + offset;
          const y = toY(histogram.density[i]);
          ctx.strokeRect(x, y, barWidth * 0.44, toY(0) - y);
        }
      };

      if (zetaHistogram) drawBars(zetaHistogram, '#fbbf24', -6);
      drawBars(eigenHistogram, '#22d3ee', 4);

      // The GUE curve on top of both.
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 300; i++) {
        const s = (i / 300) * maxS;
        const p = toY(wignerSurmise(s, 2));
        if (i === 0) ctx.moveTo(toX(s), p);
        else ctx.lineTo(toX(s), p);
      }
      ctx.stroke();
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [zetaHistogram, eigenHistogram]);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="w-full block" style={{ height: 340 }} />

      <DemoControls>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 border-2 border-amber-400" /> zeta zeros
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 border-2 border-cyan-400" /> matrix eigenvalues
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 border-t-2 border-white" /> GUE prediction
          </span>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="w-4 border-t border-dashed border-slate-400" /> random points
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {HEIGHT_RANGES.map((r, i) => (
            <ToggleButton
              pressed={i === rangeIndex}
              onPressedChange={() => setRangeIndex(i)}
              key={r.label}
              disabled={computing}
            >
              {r.label}
            </ToggleButton>
          ))}
          {computing && (
            <span className="text-xs text-muted-foreground self-center">
              finding zeros…
            </span>
          )}
        </div>

        {sample && zetaToGUE !== null && zetaToGOE !== null && zetaToPoisson !== null && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <div className="text-lg font-bold font-mono text-amber-500">
                  {sample.zeroCount.toLocaleString()}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  zeros found in {sample.elapsedMs.toFixed(0)} ms
                </div>
              </div>
              <div>
                <div className="text-lg font-bold font-mono text-cyan-500">
                  {zetaToGUE.toFixed(3)}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  zeros vs GUE
                </div>
              </div>
              <div>
                <div className="text-lg font-bold font-mono text-muted-foreground">
                  {zetaToGOE.toFixed(3)}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  zeros vs GOE
                </div>
              </div>
              <div>
                <div className="text-lg font-bold font-mono text-muted-foreground">
                  {zetaToPoisson.toFixed(3)}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  zeros vs random points
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-muted/50 p-3 space-y-1.5">
              <p className="text-xs text-foreground/80">
                Between heights{' '}
                <span className="font-mono">{sample.from.toLocaleString()}</span> and{' '}
                <span className="font-mono">{sample.to.toLocaleString()}</span> the
                mean gap between zeros is about{' '}
                <span className="font-mono">
                  {meanZeroSpacing((sample.from + sample.to) / 2).toFixed(2)}
                </span>
                , and dividing it out leaves a distribution{' '}
                {zetaToGUE < zetaToPoisson / 3 ? 'far closer to' : 'closer to'} the
                GUE curve than to what independent random points would give — by a
                factor of {(zetaToPoisson / zetaToGUE).toFixed(1)}.
              </p>
              <p className="text-xs text-muted-foreground">
                The eigenvalue histogram sits at {eigenToGUE.toFixed(3)} from the
                same curve, which is roughly what sampling noise alone costs. The
                two calculations share no inputs.
              </p>
            </div>
          </>
        )}

        <p className="text-xs text-muted-foreground">
          Move up in height and the amber bars settle onto the curve more
          closely. That is expected and it matters: the agreement is a statement
          about the limit, not an identity. Odlyzko had to compute zeros near the
          10²⁰-th before the fit became visually perfect.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
