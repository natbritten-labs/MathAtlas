'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { DemoCallout, RangeInput } from '@/components/shared/DemoControls';
import { cn } from '@/lib/utils';
import { mulberry32 } from '@/lib/probability/random';
import {
  CLT_DISTRIBUTIONS,
  type CLTViewMode,
  axisLabel,
  empiricalSD,
  panelHistogram,
  sampleMeanSD,
  sampleMeans,
} from '@/lib/probability/clt-convergence';

function normalPDF(x: number, mean: number, std: number): number {
  if (std === 0) return 0;
  const z = (x - mean) / std;
  return Math.exp(-0.5 * z * z) / (std * Math.sqrt(2 * Math.PI));
}

const NUM_SAMPLES = 2000;

const VIEW_OPTIONS: { value: CLTViewMode; label: string }[] = [
  { value: 'raw', label: 'Raw sample means' },
  { value: 'standardized', label: 'Standardized: z = (x̄ − μ)/(σ/√n)' },
];

/**
 * Two-option radiogroup for the view. Arrow keys move the choice and are kept
 * from reaching the lesson's ArrowLeft/ArrowRight page navigation.
 */
function ViewModeToggle({
  value,
  onChange,
}: {
  value: CLTViewMode;
  onChange: (mode: CLTViewMode) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const current = VIEW_OPTIONS.findIndex((o) => o.value === value);
    const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
    const next = (current + step + VIEW_OPTIONS.length) % VIEW_OPTIONS.length;
    onChange(VIEW_OPTIONS[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label="Histogram view"
      data-keyboard-scope
      onKeyDown={onKeyDown}
      className="flex flex-wrap gap-2"
    >
      {VIEW_OPTIONS.map((option, i) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cn(
              'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              checked
                ? 'border-amber-500 bg-amber-500 text-black'
                : 'border-border bg-background text-foreground/80 hover:bg-muted',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

/** What to notice at sample size n: the skewness of the two lopsided sources, which falls like 1/√n. */
function convergenceCallout(n: number, mode: CLTViewMode): string {
  const expSkew = 2 / Math.sqrt(n);
  const bernSkew = (1 - 2 * 0.3) / Math.sqrt(n * 0.3 * 0.7);
  let text =
    n === 1
      ? 'At n = 1 each panel is just the source distribution: flat, skewed, two spikes and two humps.'
      : `At n = ${n} the averages of the exponential still have skewness 2/√n = ${expSkew.toFixed(2)} and those of the Bernoulli ${bernSkew.toFixed(2)}, where a normal curve has 0. The uniform and the two-humped source are symmetric, so only their shape has to change, and they look normal sooner.`;
  text +=
    mode === 'raw'
      ? ' In this view the histograms also narrow, like σ/√n.'
      : ' In the standardized view every panel has mean 0 and standard deviation 1, so what remains is the difference in shape.';
  return text;
}

export function CLTConvergenceDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sampleSize, setSampleSize] = useState(1);
  const [mode, setMode] = useState<CLTViewMode>('raw');
  const dataRef = useRef<number[][]>([]);
  const dataNRef = useRef<number | null>(null);

  const W = 700;
  const H = 500;

  // Generate sample means for all 4 distributions
  const generateData = useCallback((n: number) => {
    // Seeded by n, so a given sample size always shows the same picture.
    const rng = mulberry32(1733 + n);
    return CLT_DISTRIBUTIONS.map((config) => sampleMeans(config, n, NUM_SAMPLES, rng));
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const data = dataRef.current;
    if (data.length === 0) return;

    const cols = 2;
    const rows = 2;
    const gap = 8;
    const topPad = 8;
    const cellW = (W - gap * (cols + 1)) / cols;
    const cellH = (H - topPad - gap * (rows + 1)) / rows;

    for (let d = 0; d < 4; d++) {
      const row = Math.floor(d / cols);
      const col = d % cols;
      const cx = gap + col * (cellW + gap);
      const cy = topPad + gap + row * (cellH + gap);
      const config = CLT_DISTRIBUTIONS[d];
      const means = data[d];

      // Cell background
      ctx.fillStyle = '#0f0f23';
      ctx.fillRect(cx, cy, cellW, cellH);
      ctx.strokeStyle = '#1a1a2e';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(cx, cy, cellW, cellH);

      // Title
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(config.name, cx + cellW / 2, cy + 14);

      // SD of the sample mean: the shrinking spread, legible in both views
      ctx.fillStyle = '#fbbf24';
      ctx.font = '9px monospace';
      ctx.fillText(
        `SD of x̄ = σ/√n = ${sampleMeanSD(config.variance, sampleSize).toFixed(3)}` +
          `  (observed ${empiricalSD(means).toFixed(3)})`,
        cx + cellW / 2,
        cy + 27,
      );

      // Plot area within cell
      const plotPad = { top: 34, bottom: 30, left: 8, right: 8 };
      const plotX = cx + plotPad.left;
      const plotY = cy + plotPad.top;
      const plotW = cellW - plotPad.left - plotPad.right;
      const plotH = cellH - plotPad.top - plotPad.bottom;

      const hist = panelHistogram(means, config, sampleSize, mode);
      const { rangeMin, rangeMax, binWidth, counts: binCounts } = hist;
      const numBins = binCounts.length;
      const maxCount = Math.max(...binCounts, 1);
      const barW = plotW / numBins;

      // Grid
      ctx.strokeStyle = '#1a1a2e';
      ctx.lineWidth = 0.3;
      for (let i = 0; i <= 3; i++) {
        const gy = plotY + (plotH * i) / 3;
        ctx.beginPath();
        ctx.moveTo(plotX, gy);
        ctx.lineTo(plotX + plotW, gy);
        ctx.stroke();
      }

      // Bars
      for (let i = 0; i < numBins; i++) {
        const barH = (binCounts[i] / maxCount) * plotH;
        const bx = plotX + i * barW;
        const by = plotY + plotH - barH;
        const grad = ctx.createLinearGradient(bx, by, bx, plotY + plotH);
        grad.addColorStop(0, '#f59e0b');
        grad.addColorStop(1, '#b45309');
        ctx.fillStyle = grad;
        ctx.fillRect(bx + 0.3, by, barW - 0.6, barH);
      }

      // Normal overlay
      if (hist.curveSD > 0) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        let started = false;
        for (let px = 0; px <= plotW; px += 2) {
          const val = rangeMin + (px / plotW) * (rangeMax - rangeMin);
          const pdfVal = normalPDF(val, hist.curveMean, hist.curveSD);
          const scaledH = (pdfVal * means.length * binWidth / maxCount) * plotH;
          const py = plotY + plotH - scaledH;
          if (py >= plotY && py <= plotY + plotH) {
            if (!started) {
              ctx.moveTo(plotX + px, py);
              started = true;
            } else {
              ctx.lineTo(plotX + px, py);
            }
          }
        }
        ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(plotX, plotY);
      ctx.lineTo(plotX, plotY + plotH);
      ctx.lineTo(plotX + plotW, plotY + plotH);
      ctx.stroke();

      // X-axis labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      hist.ticks.forEach((val, i) => {
        const lx = plotX + (plotW * i) / 4;
        ctx.fillText(val.toFixed(hist.tickDigits), lx, plotY + plotH + 12);
      });
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px sans-serif';
      ctx.fillText(axisLabel(mode), plotX + plotW / 2, plotY + plotH + 24);
    }
  }, [sampleSize, mode]);

  // Regenerate data when sampleSize changes; a view switch only redraws
  useEffect(() => {
    if (dataNRef.current !== sampleSize) {
      dataRef.current = generateData(sampleSize);
      dataNRef.current = sampleSize;
    }
    draw();
  }, [sampleSize, generateData, draw]);

  // DPR scaling
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Histograms of ${NUM_SAMPLES} sample means for four distributions at n = ${sampleSize}; x-axis: ${axisLabel(mode)}`}
        data-view-mode={mode}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[250px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Sample Size n: {sampleSize}
            </label>
            <RangeInput
              min={1}
              max={50}
              value={sampleSize}
              onChange={(e) => setSampleSize(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-mono">
              {NUM_SAMPLES.toLocaleString()} samples each
            </span>
          </div>
        </div>

        <ViewModeToggle value={mode} onChange={setMode} />

        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-4 h-0.5 bg-cyan-400 rounded" />
            <span className="text-xs text-muted-foreground">
              {mode === 'standardized' ? 'Standard normal N(0, 1)' : 'Normal curve'}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm bg-amber-500" />
            <span className="text-xs text-muted-foreground">
              {mode === 'standardized'
                ? 'Histogram of standardized sample means'
                : 'Histogram of sample means'}
            </span>
          </div>
          <span className="text-xs text-muted-foreground" data-testid="clt-axis-label">
            x-axis: {axisLabel(mode)}
          </span>
        </div>

        <p className="text-xs text-muted-foreground font-mono" data-testid="clt-sd-readout">
          SD of x&#772; = &sigma;/&radic;n at n = {sampleSize}:{' '}
          {CLT_DISTRIBUTIONS.map(
            (d) => `${d.name.split(' ')[0]} ${sampleMeanSD(d.variance, sampleSize).toFixed(3)}`,
          ).join(' · ')}
        </p>
        <DemoCallout>{convergenceCallout(sampleSize, mode)}</DemoCallout>

        <p className="text-xs text-muted-foreground">
          The standardized view rescales each panel by its own &sigma;/&radic;n so the shapes
          stay comparable at every n; it does not change the samples, and the shrinking spread
          is still reported as each panel&apos;s SD of x&#772;.
        </p>

        <p className="text-xs text-muted-foreground">
          Drag the slider to see how fast each distribution converges to normal. Symmetric
          distributions (uniform) converge quickly, while skewed distributions (exponential)
          and discrete distributions (Bernoulli) take longer. All four converge by n &asymp; 30.
        </p>
      </div>
    </div>
  );
}
