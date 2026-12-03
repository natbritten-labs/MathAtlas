'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  betaEnsembleSpectrum,
  makeSeededRandom,
  semicircleDensity,
} from '@/lib/random-matrix/ensembles';
import {
  densityAtOrigin,
  SEMICIRCLE_PEAK,
  semicircleL1,
  spectrumHistogram,
  SPECTRUM_BINS,
  SPECTRUM_MAX,
  SPECTRUM_MIN,
} from './spectrumHistogram';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';

/**
 * The semicircle arriving, as N grows.
 *
 * At N = 10 the histogram is a handful of bars in no particular arrangement.
 * At N = 800 it is the curve, and the reader has not been asked to average
 * anything or squint at anything. The slider does all the work.
 *
 * Sampling is the Dumitriu-Edelman tridiagonal beta-ensemble, which has exactly
 * the eigenvalue law of a dense GOE matrix and costs O(N^2) instead of O(N^3),
 * so N = 800 is about twelve milliseconds rather than several seconds.
 */

const LADDER = [10, 15, 25, 40, 60, 100, 160, 250, 400, 600, 800];
const CANVAS_HEIGHT = 300;
const CHUNK = 4;

export function SemicircleEmergence() {
  const [index, setIndex] = useState(0);
  const [samples, setSamples] = useState(1);
  const [seed, setSeed] = useState(31071);
  const [growing, setGrowing] = useState(false);
  const [pooled, setPooled] = useState<number[]>([]);
  const [done, setDone] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const n = LADDER[index];

  /* ------------------------------------------------------------------ */
  /* Sampling, in chunks, cancellable                                    */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const random = makeSeededRandom(seed);
    const collected: number[] = [];
    let made = 0;

    setPooled([]);
    setDone(0);

    const step = () => {
      if (cancelled) return;
      for (let i = 0; i < CHUNK && made < samples; i++) {
        collected.push(...betaEnsembleSpectrum(n, 1, random));
        made++;
      }
      setPooled([...collected]);
      setDone(made);
      if (made < samples) timer = window.setTimeout(step, 0);
    };
    step();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [n, samples, seed]);

  /* ------------------------------------------------------------------ */
  /* The growth animation                                                */
  /* ------------------------------------------------------------------ */

  useEffect(() => {
    if (!growing) return;
    const timer = window.setInterval(() => {
      setIndex((i) => {
        if (i + 1 >= LADDER.length) {
          setGrowing(false);
          return i;
        }
        return i + 1;
      });
    }, 850);
    return () => window.clearInterval(timer);
  }, [growing]);

  const histogram = useMemo(
    () => spectrumHistogram(pooled, SPECTRUM_MIN, SPECTRUM_MAX, SPECTRUM_BINS),
    [pooled],
  );
  const l1 = useMemo(() => semicircleL1(histogram), [histogram]);
  const origin = useMemo(() => densityAtOrigin(pooled), [pooled]);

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

      const padX = 26;
      const top = 22;
      const bottom = height - 30;
      const peak = 0.42;
      const toX = (v: number) =>
        padX + ((v - SPECTRUM_MIN) / (SPECTRUM_MAX - SPECTRUM_MIN)) * (width - 2 * padX);
      const toY = (d: number) => bottom - Math.min(1, d / peak) * (bottom - top);

      // The 1/pi gridline — the one number the curve is pinned to.
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, toY(SEMICIRCLE_PEAK));
      ctx.lineTo(width - padX, toY(SEMICIRCLE_PEAK));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('1/π', padX + 2, toY(SEMICIRCLE_PEAK) - 4);

      // Bars.
      const barWidth = Math.max(
        2,
        (toX(SPECTRUM_MIN + histogram.binWidth) - toX(SPECTRUM_MIN)) - 1.5,
      );
      for (let i = 0; i < histogram.centres.length; i++) {
        const y = toY(histogram.density[i]);
        if (bottom - y <= 0) continue;
        ctx.fillStyle = 'rgba(34, 211, 238, 0.6)';
        ctx.fillRect(toX(histogram.centres[i]) - barWidth / 2, y, barWidth, bottom - y);
      }

      // The semicircle.
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let px = 0; px <= 400; px++) {
        const v = SPECTRUM_MIN + (px / 400) * (SPECTRUM_MAX - SPECTRUM_MIN);
        const y = toY(semicircleDensity(v));
        if (px === 0) ctx.moveTo(toX(v), y);
        else ctx.lineTo(toX(v), y);
      }
      ctx.stroke();

      // Axis.
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, bottom);
      ctx.lineTo(width - padX, bottom);
      ctx.stroke();

      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      for (const tick of [-2, -1, 0, 1, 2]) {
        const x = toX(tick);
        ctx.strokeStyle =
          Math.abs(tick) === 2 ? 'rgba(251, 191, 36, 0.7)' : 'rgba(148, 163, 184, 0.35)';
        ctx.beginPath();
        ctx.moveTo(x, bottom);
        ctx.lineTo(x, bottom + 5);
        ctx.stroke();
        ctx.fillStyle =
          Math.abs(tick) === 2 ? 'rgba(253, 230, 138, 0.95)' : 'rgba(148, 163, 184, 0.8)';
        ctx.fillText(String(tick), x, bottom + 17);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#67e8f9';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(`N = ${n}`, padX, top - 6);
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(
        samples === 1
          ? 'one matrix'
          : `${done} of ${samples} matrices pooled`,
        width - padX,
        top - 6,
      );
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [histogram, n, samples, done]);

  const verdict =
    l1 > 0.6
      ? 'noise'
      : l1 > 0.25
        ? 'a lump with a hint of an arch'
        : l1 > 0.09
          ? 'unmistakably the curve, still visibly ragged'
          : 'the curve';

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="w-full block"
        style={{ height: CANVAS_HEIGHT }}
      />

      <DemoControls>
        <LabeledSlider
          label="Matrix size N"
          value={index}
          displayValue={<>{n} × {n}</>}
          min={0}
          max={LADDER.length - 1}
          onValueChange={(v) => {
              setGrowing(false);
              setIndex(v);
            }}
          aria-label="Matrix size"
        />

        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setIndex(0);
              setGrowing(true);
            }}
            disabled={growing}
          >
            {growing ? 'Growing…' : 'Grow N from 10 to 800'}
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>
            New sample
          </ActionButton>
          {[1, 5, 25].map((count) => (
            <ToggleButton
              pressed={samples === count}
              onPressedChange={() => setSamples(count)}
              key={count}
            >
              pool {count}
            </ToggleButton>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={l1.toFixed(3)} label="L1 gap to the semicircle" />
          <Stat
            value={origin.toFixed(3)}
            label={`density at 0 vs 1/π = ${SEMICIRCLE_PEAK.toFixed(4)}`}
          />
          <Stat
            value={`${((pooled.filter((v) => Math.abs(v) <= 2).length / Math.max(1, pooled.length)) * 100).toFixed(1)}%`}
            label="inside [−2, 2]"
          />
          <Stat value={verdict} label="what you are looking at" />
        </div>

        <p className="text-xs text-muted-foreground">
          Every bar is a real spectrum: the Dumitriu–Edelman tridiagonal
          β-ensemble at β = 1, which has exactly the eigenvalue law of a dense
          symmetric Gaussian matrix and diagonalises in O(N²), so N = 800 costs
          about twelve milliseconds instead of several seconds. The gold curve is
          √(4 − x²)/2π and nothing is fitted to it — no scaling, no offset. For
          a single matrix the L1 gap between histogram and curve averages 1.33 at
          N = 10, 0.20 at N = 100 and 0.036 at N = 800: a factor of 37 over the
          range of the slider. The measured density at the origin converges on
          1/π ≈ 0.3183, which is the peak height the formula demands.
        </p>
      </DemoControls>
    </DemoFrame>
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
