'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

interface DistConfig {
  name: string;
  sample: () => number;
  mean: number;
  variance: number;
}

function boxMullerNormal(mu: number, sigma: number): number {
  const u1 = Math.random();
  const u2 = Math.random();
  return mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

const DIST_CONFIGS: DistConfig[] = [
  {
    name: 'Uniform [0,1]',
    sample: () => Math.random(),
    mean: 0.5,
    variance: 1 / 12,
  },
  {
    name: 'Exponential (\u03BB=1)',
    sample: () => -Math.log(1 - Math.random()),
    mean: 1,
    variance: 1,
  },
  {
    name: 'Bernoulli (p=0.3)',
    sample: () => (Math.random() < 0.3 ? 1 : 0),
    mean: 0.3,
    variance: 0.3 * 0.7,
  },
  {
    name: 'Bimodal',
    sample: () => (Math.random() < 0.5 ? boxMullerNormal(-2, 0.6) : boxMullerNormal(2, 0.6)),
    mean: 0,
    variance: 4.36, // E[X^2] = 0.5*(4+0.36) + 0.5*(4+0.36) = 4.36
  },
];

function normalPDF(x: number, mean: number, std: number): number {
  if (std === 0) return 0;
  const z = (x - mean) / std;
  return Math.exp(-0.5 * z * z) / (std * Math.sqrt(2 * Math.PI));
}

const NUM_SAMPLES = 2000;

export function CLTConvergenceDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sampleSize, setSampleSize] = useState(1);
  const dataRef = useRef<number[][]>([]);

  const W = 700;
  const H = 500;

  // Generate sample means for all 4 distributions
  const generateData = useCallback((n: number) => {
    const allMeans: number[][] = [];
    for (let d = 0; d < 4; d++) {
      const config = DIST_CONFIGS[d];
      const means: number[] = [];
      for (let i = 0; i < NUM_SAMPLES; i++) {
        let sum = 0;
        for (let j = 0; j < n; j++) {
          sum += config.sample();
        }
        means.push(sum / n);
      }
      allMeans.push(means);
    }
    return allMeans;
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
      const config = DIST_CONFIGS[d];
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

      // Plot area within cell
      const plotPad = { top: 22, bottom: 20, left: 8, right: 8 };
      const plotX = cx + plotPad.left;
      const plotY = cy + plotPad.top;
      const plotW = cellW - plotPad.left - plotPad.right;
      const plotH = cellH - plotPad.top - plotPad.bottom;

      // Determine range
      const theoreticalStd = Math.sqrt(config.variance / sampleSize);
      const rangeMin = config.mean - 4 * Math.sqrt(config.variance);
      const rangeMax = config.mean + 4 * Math.sqrt(config.variance);

      // Bin data
      const numBins = 40;
      const binWidth = (rangeMax - rangeMin) / numBins;
      const binCounts = new Array(numBins).fill(0);
      for (const val of means) {
        const idx = Math.min(Math.floor((val - rangeMin) / binWidth), numBins - 1);
        if (idx >= 0 && idx < numBins) binCounts[idx]++;
      }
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
      if (theoreticalStd > 0) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        let started = false;
        for (let px = 0; px <= plotW; px += 2) {
          const val = rangeMin + (px / plotW) * (rangeMax - rangeMin);
          const pdfVal = normalPDF(val, config.mean, theoreticalStd);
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
      for (let i = 0; i <= 4; i++) {
        const val = rangeMin + ((rangeMax - rangeMin) * i) / 4;
        const lx = plotX + (plotW * i) / 4;
        ctx.fillText(val.toFixed(1), lx, plotY + plotH + 12);
      }
    }
  }, [sampleSize]);

  // Regenerate data when sampleSize changes
  useEffect(() => {
    dataRef.current = generateData(sampleSize);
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

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-4 h-0.5 bg-cyan-400 rounded" />
            <span className="text-xs text-muted-foreground">Normal curve</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-3 h-3 rounded-sm bg-amber-500" />
            <span className="text-xs text-muted-foreground">Histogram of sample means</span>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Drag the slider to see how fast each distribution converges to normal. Symmetric
          distributions (uniform) converge quickly, while skewed distributions (exponential)
          and discrete distributions (Bernoulli) take longer. All four converge by n &asymp; 30.
        </p>
      </div>
    </div>
  );
}
