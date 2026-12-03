'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

type DistributionType = 'normal' | 'exponential' | 'uniform' | 'bimodal';

function sampleFrom(type: DistributionType): number {
  switch (type) {
    case 'normal': {
      // Box-Muller
      const u1 = Math.random();
      const u2 = Math.random();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }
    case 'exponential':
      return -Math.log(1 - Math.random());
    case 'uniform':
      return Math.random() * 6 - 3;
    case 'bimodal': {
      const u1 = Math.random();
      const u2 = Math.random();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
      return Math.random() < 0.5 ? z * 0.5 - 2 : z * 0.5 + 2;
    }
  }
}

export function SamplerDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [distType, setDistType] = useState<DistributionType>('normal');
  const [samples, setSamples] = useState<number[]>([]);
  const [bins] = useState(50);

  const W = 700;
  const H = 400;
  const pad = { top: 30, bottom: 35, left: 50, right: 20 };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    // Determine range
    let xMin = -5, xMax = 5;
    if (distType === 'exponential') { xMin = -0.5; xMax = 8; }
    if (distType === 'bimodal') { xMin = -5; xMax = 5; }

    const toX = (x: number) => pad.left + ((x - xMin) / (xMax - xMin)) * plotW;

    // Build histogram
    const binWidth = (xMax - xMin) / bins;
    const histogram = new Array(bins).fill(0);
    for (const s of samples) {
      const idx = Math.floor((s - xMin) / binWidth);
      if (idx >= 0 && idx < bins) histogram[idx]++;
    }
    const maxCount = Math.max(...histogram, 1);

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let x = Math.ceil(xMin); x <= xMax; x++) {
      const cx = toX(x);
      ctx.beginPath();
      ctx.moveTo(cx, pad.top);
      ctx.lineTo(cx, H - pad.bottom);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, H - pad.bottom);
    ctx.lineTo(W - pad.right, H - pad.bottom);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let x = Math.ceil(xMin); x <= xMax; x++) {
      ctx.fillText(String(x), toX(x), H - pad.bottom + 14);
    }

    // Histogram bars
    for (let i = 0; i < bins; i++) {
      if (histogram[i] === 0) continue;
      const barX = toX(xMin + i * binWidth);
      const barW = (plotW / bins) - 1;
      const barH = (histogram[i] / maxCount) * plotH * 0.9;
      const barY = H - pad.bottom - barH;

      const intensity = histogram[i] / maxCount;
      const r = Math.floor(245 * 0.4 + 245 * 0.6 * intensity);
      const g = Math.floor(158 * 0.4 + 158 * 0.6 * intensity);
      const b = Math.floor(11 * 0.4 + 11 * 0.6 * intensity);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.8)`;
      ctx.fillRect(barX, barY, barW, barH);
    }

    // Stats
    if (samples.length > 0) {
      const mean = samples.reduce((a, b) => a + b, 0) / samples.length;
      const variance = samples.reduce((a, b) => a + (b - mean) ** 2, 0) / samples.length;
      const std = Math.sqrt(variance);

      // Mean line
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(toX(mean), pad.top);
      ctx.lineTo(toX(mean), H - pad.bottom);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`n = ${samples.length}`, pad.left + 8, pad.top + 16);
      ctx.fillText(`mean = ${mean.toFixed(3)}`, pad.left + 8, pad.top + 32);
      ctx.fillText(`std = ${std.toFixed(3)}`, pad.left + 8, pad.top + 48);
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    const labels: Record<DistributionType, string> = {
      normal: 'Normal(0, 1)', exponential: 'Exponential(1)',
      uniform: 'Uniform(-3, 3)', bimodal: 'Bimodal',
    };
    ctx.fillText(`Sampling from ${labels[distType]}`, W / 2, 18);
  }, [samples, distType, bins]);

  useEffect(() => { draw(); }, [draw]);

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

  const addSamples = useCallback((n: number) => {
    const newSamples: number[] = [];
    for (let i = 0; i < n; i++) newSamples.push(sampleFrom(distType));
    setSamples((prev) => [...prev, ...newSamples]);
  }, [distType]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex-1 min-w-[150px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Distribution
            </label>
            <select
              value={distType}
              onChange={(e) => {
                setDistType(e.target.value as DistributionType);
                setSamples([]);
              }}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              <option value="normal">Normal(0, 1)</option>
              <option value="exponential">Exponential(1)</option>
              <option value="uniform">Uniform(-3, 3)</option>
              <option value="bimodal">Bimodal</option>
            </select>
          </div>
          <ActionButton primary size="default" onClick={() => addSamples(1)}>
            +1
          </ActionButton>
          <ActionButton primary size="default" onClick={() => addSamples(100)}>
            +100
          </ActionButton>
          <ActionButton primary size="default" onClick={() => addSamples(1000)}>
            +1000
          </ActionButton>
          <ActionButton onClick={() => setSamples([])} size="default">
            Reset
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Draw samples from any distribution and watch the histogram build up. The dashed
          line shows the sample mean. Compare the empirical shape to the theoretical PDF.
        </p>
      </div>
    </div>
  );
}
