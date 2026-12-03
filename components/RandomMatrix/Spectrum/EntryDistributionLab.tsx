'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  goeSpectrum,
  makeSeededRandom,
  semicircleDensity,
  type EntryDistribution,
} from '@/lib/random-matrix/ensembles';
import {
  densityAtOrigin,
  fractionInSupport,
  SEMICIRCLE_PEAK,
  semicircleL1,
  spectralRadius,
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
 * The first taste of universality — and the first taste of its limits.
 *
 * Three different entry laws, all with variance 1, all giving the same
 * semicircle. Then Cauchy, which has no variance at all, and does not.
 *
 * The matrices here are dense and built entry by entry, because that is the
 * only way the demo can honestly claim to be changing *what goes in*. That
 * caps N at 200 or so; the tridiagonal sampler would be faster but it has no
 * entries to swap.
 */

const SIZES = [40, 80, 120, 160, 200];
const CANVAS_HEIGHT = 300;

interface Option {
  id: EntryDistribution;
  label: string;
  blurb: string;
  finiteVariance: boolean;
}

const OPTIONS: Option[] = [
  {
    id: 'gaussian',
    label: 'Gaussian',
    blurb: 'The textbook case: every entry a standard normal.',
    finiteVariance: true,
  },
  {
    id: 'rademacher',
    label: '±1 coin flips',
    blurb:
      'Every entry is exactly +1 or −1. Two values, nothing continuous anywhere — and the same curve.',
    finiteVariance: true,
  },
  {
    id: 'uniform',
    label: 'Uniform',
    blurb:
      'Flat on [−√3, √3], which is the width that makes the variance 1. Flat in, round out.',
    finiteVariance: true,
  },
  {
    id: 'cauchy',
    label: 'Cauchy',
    blurb:
      'Heavy tails, and no variance for the theorem to normalise by. This one breaks.',
    finiteVariance: false,
  },
];

export function EntryDistributionLab() {
  const [distribution, setDistribution] = useState<EntryDistribution>('gaussian');
  const [sizeIndex, setSizeIndex] = useState(2);
  const [samples, setSamples] = useState(8);
  const [seed, setSeed] = useState(90210);
  const [autoScale, setAutoScale] = useState(false);
  const [pooled, setPooled] = useState<number[]>([]);
  const [radii, setRadii] = useState<number[]>([]);
  const [done, setDone] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const n = SIZES[sizeIndex];
  const option = OPTIONS.find((o) => o.id === distribution)!;

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const random = makeSeededRandom(seed);
    const collected: number[] = [];
    const collectedRadii: number[] = [];
    let made = 0;
    const chunk = n >= 160 ? 1 : n >= 100 ? 2 : 4;

    setPooled([]);
    setRadii([]);
    setDone(0);

    const step = () => {
      if (cancelled) return;
      for (let i = 0; i < chunk && made < samples; i++) {
        const spectrum = goeSpectrum(n, random, distribution);
        collected.push(...spectrum);
        collectedRadii.push(spectralRadius(spectrum));
        made++;
      }
      setPooled([...collected]);
      setRadii([...collectedRadii]);
      setDone(made);
      if (made < samples) timer = window.setTimeout(step, 0);
    };
    step();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [n, samples, seed, distribution]);

  const maxRadius = useMemo(
    () => (radii.length === 0 ? 0 : Math.max(...radii)),
    [radii],
  );
  const medianRadius = useMemo(() => {
    if (radii.length === 0) return 0;
    const sorted = [...radii].sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  }, [radii]);

  const view = useMemo(() => {
    if (!autoScale) return { min: SPECTRUM_MIN, max: SPECTRUM_MAX };
    const edge = Math.max(2.6, maxRadius * 1.05);
    return { min: -edge, max: edge };
  }, [autoScale, maxRadius]);

  const histogram = useMemo(
    () => spectrumHistogram(pooled, view.min, view.max, SPECTRUM_BINS),
    [pooled, view],
  );
  const fixedHistogram = useMemo(
    () => spectrumHistogram(pooled, SPECTRUM_MIN, SPECTRUM_MAX, SPECTRUM_BINS),
    [pooled],
  );
  const l1 = useMemo(() => semicircleL1(fixedHistogram), [fixedHistogram]);
  const inside = fractionInSupport(pooled);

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
      const top = 26;
      const bottom = height - 30;
      const span = view.max - view.min;
      // Keep the vertical scale on the semicircle unless the data towers over it.
      const peak = Math.max(0.42, ...histogram.density) * (autoScale ? 1.05 : 1);
      const toX = (v: number) => padX + ((v - view.min) / span) * (width - 2 * padX);
      const toY = (d: number) => bottom - Math.min(1, d / peak) * (bottom - top);

      const barWidth = Math.max(
        1.5,
        (toX(view.min + histogram.binWidth) - toX(view.min)) - 1.5,
      );
      for (let i = 0; i < histogram.centres.length; i++) {
        const y = toY(histogram.density[i]);
        if (bottom - y <= 0) continue;
        ctx.fillStyle = option.finiteVariance
          ? 'rgba(34, 211, 238, 0.6)'
          : 'rgba(251, 113, 133, 0.6)';
        ctx.fillRect(toX(histogram.centres[i]) - barWidth / 2, y, barWidth, bottom - y);
      }

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let px = 0; px <= 400; px++) {
        const v = view.min + (px / 400) * span;
        const y = toY(semicircleDensity(v));
        if (px === 0) ctx.moveTo(toX(v), y);
        else ctx.lineTo(toX(v), y);
      }
      ctx.stroke();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, bottom);
      ctx.lineTo(width - padX, bottom);
      ctx.stroke();

      const ticks = autoScale
        ? [-view.max, -view.max / 2, 0, view.max / 2, view.max]
        : [-2, -1, 0, 1, 2];
      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      for (const tick of ticks) {
        const x = toX(tick);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.beginPath();
        ctx.moveTo(x, bottom);
        ctx.lineTo(x, bottom + 5);
        ctx.stroke();
        ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
        ctx.fillText(
          Math.abs(tick) >= 100 ? tick.toFixed(0) : tick.toFixed(Math.abs(tick) < 10 ? 1 : 0),
          x,
          bottom + 17,
        );
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = option.finiteVariance ? '#67e8f9' : '#fda4af';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText(`${option.label} entries — N = ${n}`, padX, top - 8);

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(`${done} of ${samples} matrices`, width - padX, top - 8);

      if (!autoScale && histogram.outside > 0) {
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fda4af';
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.fillText(
          `${histogram.outside.toLocaleString()} eigenvalues are off this chart — largest |λ| = ${maxRadius.toFixed(maxRadius > 20 ? 0 : 2)}`,
          width / 2,
          top + 8,
        );
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [histogram, view, autoScale, option, n, samples, done, maxRadius]);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="w-full block"
        style={{ height: CANVAS_HEIGHT }}
      />

      <DemoControls>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {OPTIONS.map((o) => (
            <ToggleButton
              key={o.id}
              pressed={distribution === o.id}
              onPressedChange={() => setDistribution(o.id)}
              tone={o.finiteVariance ? undefined : 'rose'}
              className="w-full"
            >
              {o.label}
            </ToggleButton>
          ))}
        </div>

        <div
          className={`rounded-lg p-3 text-sm ${
            option.finiteVariance
              ? 'bg-primary/10 text-module'
              : 'bg-rose-50 dark:bg-rose-900/25 text-rose-700 dark:text-rose-300'
          }`}
        >
          {option.blurb}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <LabeledSlider
            label="Matrix size N"
            value={sizeIndex}
            displayValue={<>{n} × {n}</>}
            min={0}
            max={SIZES.length - 1}
            onValueChange={setSizeIndex}
            aria-label="Matrix size"
          />
          <div className="flex flex-wrap gap-2 items-end">
            {[1, 8, 40].map((count) => (
              <ToggleButton
                pressed={samples === count}
                onPressedChange={() => setSamples(count)}
                key={count}
              >
                pool {count}
              </ToggleButton>
            ))}
            <ActionButton onClick={() => setSeed((s) => s + 1)}>
              New sample
            </ActionButton>
            <ToggleButton
              pressed={autoScale}
              onPressedChange={() => setAutoScale((s) => !s)}
              tone="amber"
            >
              {autoScale ? 'Fixed axis' : 'Fit axis to data'}
            </ToggleButton>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat
            value={`${(inside * 100).toFixed(1)}%`}
            label="inside [−2, 2]"
            alarming={inside < 0.9}
          />
          <Stat
            value={medianRadius.toFixed(medianRadius > 20 ? 0 : 2)}
            label="median largest |λ| per matrix"
            alarming={medianRadius > 2.6}
          />
          <Stat
            value={densityAtOrigin(pooled).toFixed(3)}
            label={`density at 0 vs 1/π = ${SEMICIRCLE_PEAK.toFixed(4)}`}
          />
          <Stat
            value={l1.toFixed(3)}
            label="L1 gap to the semicircle"
            alarming={l1 > 0.3}
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Dense N×N symmetric matrices, entries drawn one at a time from the
          chosen law and scaled by 1/√N (√2/√N on the diagonal), diagonalised
          by cyclic Jacobi — the
          slow way, because the entries are the whole subject here, and the
          tridiagonal sampler used elsewhere in this lesson has no entries to
          swap. Measured at N = 120: Gaussian, ±1 and uniform entries all put
          over 99.8% of their eigenvalues inside [−2, 2], with a median largest
          eigenvalue of 1.96 in every case. Cauchy entries put about 16% inside,
          and the median largest eigenvalue is ≈ 480 — and both numbers get
          worse as N rises, which is what &ldquo;spreads without limit&rdquo;
          means in practice. The three laws that agree are three genuinely
          different inputs; the one that disagrees is the one with no variance
          to normalise by.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}

function Stat({
  value,
  label,
  alarming = false,
}: {
  value: string;
  label: string;
  alarming?: boolean;
}) {
  return (
    <div>
      <div
        className={`text-lg font-bold font-mono truncate ${
          alarming
            ? 'text-rose-600 dark:text-rose-400'
            : 'text-module'
        }`}
      >
        {value}
      </div>
      <div className="text-[10px] text-muted-foreground leading-tight">
        {label}
      </div>
    </div>
  );
}
