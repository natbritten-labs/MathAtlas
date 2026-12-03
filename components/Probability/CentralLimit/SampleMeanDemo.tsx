'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type SourceDistribution = 'exponential' | 'uniform' | 'bimodal';

const DISTRIBUTIONS: { label: string; value: SourceDistribution }[] = [
  { label: 'Exponential (\u03BB=1)', value: 'exponential' },
  { label: 'Uniform [0, 1]', value: 'uniform' },
  { label: 'Bimodal', value: 'bimodal' },
];

function sampleFrom(dist: SourceDistribution): number {
  switch (dist) {
    case 'exponential':
      return -Math.log(1 - Math.random());
    case 'uniform':
      return Math.random();
    case 'bimodal': {
      // Mixture of two normals: N(-2, 0.5) and N(2, 0.5)
      const u1 = Math.random();
      const u2 = Math.random();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      return Math.random() < 0.5 ? -2 + 0.5 * z : 2 + 0.5 * z;
    }
  }
}

function getDistParams(dist: SourceDistribution): { mean: number; variance: number } {
  switch (dist) {
    case 'exponential':
      return { mean: 1, variance: 1 };
    case 'uniform':
      return { mean: 0.5, variance: 1 / 12 };
    case 'bimodal':
      return { mean: 0, variance: 4.25 }; // E[X]=0, E[X^2] = 0.5*(4+0.25) + 0.5*(4+0.25) = 4.25
  }
}

function normalPDF(x: number, mean: number, std: number): number {
  if (std === 0) return 0;
  const z = (x - mean) / std;
  return Math.exp(-0.5 * z * z) / (std * Math.sqrt(2 * Math.PI));
}

export function SampleMeanDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sourceDist, setSourceDist] = useState<SourceDistribution>('exponential');
  const [sampleSize, setSampleSize] = useState(5);
  const [sourceSamples, setSourceSamples] = useState<number[]>([]);
  const [sampleMeans, setSampleMeans] = useState<number[]>([]);
  const animFrameRef = useRef<number>(0);

  const W = 700;
  const H = 500;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const halfW = W / 2;
    const gapCenter = 15;

    const { mean: distMean, variance: distVar } = getDistParams(sourceDist);

    // Helper to draw a histogram in a given region
    const drawHistogram = (
      data: number[],
      x0: number,
      y0: number,
      w: number,
      h: number,
      title: string,
      bins: number,
      rangeOverride?: [number, number],
      normalOverlay?: { mean: number; std: number },
    ) => {
      // Background
      ctx.fillStyle = '#0f0f23';
      ctx.fillRect(x0, y0, w, h);
      ctx.strokeStyle = '#1a1a2e';
      ctx.lineWidth = 0.5;
      ctx.strokeRect(x0, y0, w, h);

      // Title
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, x0 + w / 2, y0 + 16);

      const plotPad = { top: 28, bottom: 28, left: 35, right: 8 };
      const plotX = x0 + plotPad.left;
      const plotY = y0 + plotPad.top;
      const plotW = w - plotPad.left - plotPad.right;
      const plotH = h - plotPad.top - plotPad.bottom;

      if (data.length === 0) {
        ctx.fillStyle = '#64748b';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('No samples yet', x0 + w / 2, y0 + h / 2);
        return;
      }

      let minVal: number, maxVal: number;
      if (rangeOverride) {
        [minVal, maxVal] = rangeOverride;
      } else {
        minVal = Math.min(...data);
        maxVal = Math.max(...data);
        const margin = (maxVal - minVal) * 0.1 || 0.5;
        minVal -= margin;
        maxVal += margin;
      }

      // Bin data
      const binCounts = new Array(bins).fill(0);
      const binWidth = (maxVal - minVal) / bins;
      for (const val of data) {
        const idx = Math.min(Math.floor((val - minVal) / binWidth), bins - 1);
        if (idx >= 0 && idx < bins) binCounts[idx]++;
      }

      const maxCount = Math.max(...binCounts, 1);
      const barW = plotW / bins;

      // Grid lines
      ctx.strokeStyle = '#1a1a2e';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= 4; i++) {
        const gy = plotY + (plotH * i) / 4;
        ctx.beginPath();
        ctx.moveTo(plotX, gy);
        ctx.lineTo(plotX + plotW, gy);
        ctx.stroke();
      }

      // Bars
      for (let i = 0; i < bins; i++) {
        const barH = (binCounts[i] / maxCount) * plotH;
        const bx = plotX + i * barW;
        const by = plotY + plotH - barH;
        const grad = ctx.createLinearGradient(bx, by, bx, plotY + plotH);
        grad.addColorStop(0, '#f59e0b');
        grad.addColorStop(1, '#b45309');
        ctx.fillStyle = grad;
        ctx.fillRect(bx + 0.5, by, barW - 1, barH);
      }

      // Normal overlay
      if (normalOverlay && normalOverlay.std > 0) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        let started = false;
        for (let px = 0; px <= plotW; px += 2) {
          const val = minVal + (px / plotW) * (maxVal - minVal);
          const pdfVal = normalPDF(val, normalOverlay.mean, normalOverlay.std);
          const scaledH = (pdfVal * data.length * binWidth / maxCount) * plotH;
          const cy = plotY + plotH - scaledH;
          if (cy >= plotY && cy <= plotY + plotH) {
            if (!started) {
              ctx.moveTo(plotX + px, cy);
              started = true;
            } else {
              ctx.lineTo(plotX + px, cy);
            }
          }
        }
        ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotX, plotY);
      ctx.lineTo(plotX, plotY + plotH);
      ctx.lineTo(plotX + plotW, plotY + plotH);
      ctx.stroke();

      // X-axis labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      const numLabels = 5;
      for (let i = 0; i <= numLabels; i++) {
        const val = minVal + ((maxVal - minVal) * i) / numLabels;
        const lx = plotX + (plotW * i) / numLabels;
        ctx.fillText(val.toFixed(1), lx, plotY + plotH + 14);
      }

      // Count label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`n=${data.length}`, plotX + 4, plotY + plotH + 24);
    };

    // Compute range for source distribution
    let sourceRange: [number, number];
    switch (sourceDist) {
      case 'exponential':
        sourceRange = [-0.5, 6];
        break;
      case 'uniform':
        sourceRange = [-0.3, 1.3];
        break;
      case 'bimodal':
        sourceRange = [-5, 5];
        break;
    }

    // Range for sample means (narrower as n grows)
    const meansStd = Math.sqrt(distVar / sampleSize);
    const meansRange: [number, number] = [
      distMean - 4 * Math.sqrt(distVar),
      distMean + 4 * Math.sqrt(distVar),
    ];

    // Left panel: source distribution
    drawHistogram(
      sourceSamples,
      0,
      0,
      halfW - gapCenter,
      H,
      `Source: ${DISTRIBUTIONS.find((d) => d.value === sourceDist)?.label}`,
      40,
      sourceRange,
    );

    // Right panel: sample means
    drawHistogram(
      sampleMeans,
      halfW + gapCenter,
      0,
      halfW - gapCenter,
      H,
      `Distribution of Sample Means (n=${sampleSize})`,
      40,
      meansRange,
      { mean: distMean, std: meansStd },
    );

    // Center divider
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(halfW, 0);
    ctx.lineTo(halfW, H);
    ctx.stroke();
    ctx.setLineDash([]);
  }, [sourceDist, sampleSize, sourceSamples, sampleMeans]);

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

  useEffect(() => {
    draw();
  }, [draw]);

  const sampleBatch = useCallback(
    (count: number) => {
      const batchSize = Math.min(count, 50);
      let remaining = count;
      const newSourceSamples = [...sourceSamples];
      const newMeans = [...sampleMeans];

      const animate = () => {
        const thisChunk = Math.min(batchSize, remaining);
        for (let i = 0; i < thisChunk; i++) {
          // Draw sampleSize values and compute their mean
          let sum = 0;
          for (let j = 0; j < sampleSize; j++) {
            const val = sampleFrom(sourceDist);
            newSourceSamples.push(val);
            sum += val;
          }
          newMeans.push(sum / sampleSize);
        }
        remaining -= thisChunk;
        setSourceSamples([...newSourceSamples]);
        setSampleMeans([...newMeans]);

        if (remaining > 0) {
          animFrameRef.current = requestAnimationFrame(animate);
        }
      };

      animFrameRef.current = requestAnimationFrame(animate);
    },
    [sourceDist, sampleSize, sourceSamples, sampleMeans],
  );

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const handleReset = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    setSourceSamples([]);
    setSampleMeans([]);
  }, []);

  const handleDistChange = useCallback((val: SourceDistribution) => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    setSourceDist(val);
    setSourceSamples([]);
    setSampleMeans([]);
  }, []);

  const handleSampleSizeChange = useCallback((val: number) => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    setSampleSize(val);
    setSourceSamples([]);
    setSampleMeans([]);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="min-w-[160px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Source Distribution
            </label>
            <select
              value={sourceDist}
              onChange={(e) => handleDistChange(e.target.value as SourceDistribution)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              {DISTRIBUTIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-[160px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Sample Size n: {sampleSize}
            </label>
            <RangeInput
              min={1}
              max={100}
              value={sampleSize}
              onChange={(e) => handleSampleSizeChange(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <ActionButton primary size="default" onClick={() => sampleBatch(100)}>
            Sample 100x
          </ActionButton>
          <ActionButton primary size="default" onClick={() => sampleBatch(1000)}>
            Sample 1000x
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          Left panel shows the source distribution (which can be highly non-normal). Right panel
          shows the distribution of sample means. As sample size n increases, the right panel
          converges to a normal distribution regardless of the source shape.
        </p>
      </div>
    </div>
  );
}
