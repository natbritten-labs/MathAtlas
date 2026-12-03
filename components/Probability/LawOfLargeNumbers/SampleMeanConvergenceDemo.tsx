'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

type DistType = 'die' | 'exponential' | 'uniform';

function sampleFrom(dist: DistType): number {
  switch (dist) {
    case 'die': return Math.floor(Math.random() * 6) + 1;
    case 'exponential': return -Math.log(1 - Math.random());
    case 'uniform': return Math.random();
  }
}

function trueMean(dist: DistType): number {
  switch (dist) {
    case 'die': return 3.5;
    case 'exponential': return 1;
    case 'uniform': return 0.5;
  }
}

export function SampleMeanConvergenceDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dist, setDist] = useState<DistType>('die');
  const [numPaths, setNumPaths] = useState(5);
  const [pathLength, setPathLength] = useState(500);

  const W = 700;
  const H = 420;
  const pad = { top: 35, bottom: 40, left: 60, right: 30 };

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
    const mu = trueMean(dist);

    // Generate paths
    const paths: number[][] = [];
    for (let p = 0; p < numPaths; p++) {
      const means: number[] = [];
      let sum = 0;
      for (let i = 0; i < pathLength; i++) {
        sum += sampleFrom(dist);
        means.push(sum / (i + 1));
      }
      paths.push(means);
    }

    // Y range
    let yMin = mu, yMax = mu;
    for (const path of paths) {
      for (const v of path) {
        yMin = Math.min(yMin, v);
        yMax = Math.max(yMax, v);
      }
    }
    const yPad = (yMax - yMin) * 0.15 || 0.5;
    yMin -= yPad;
    yMax += yPad;

    const toX = (i: number) => pad.left + (i / pathLength) * plotW;
    const toY = (y: number) => pad.top + ((yMax - y) / (yMax - yMin)) * plotH;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    const yStep = (yMax - yMin) / 8;
    for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
      const cy = toY(y);
      ctx.beginPath();
      ctx.moveTo(pad.left, cy);
      ctx.lineTo(W - pad.right, cy);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, H - pad.bottom);
    ctx.lineTo(W - pad.right, H - pad.bottom);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
      ctx.fillText(y.toFixed(2), pad.left - 6, toY(y) + 3);
    }
    ctx.textAlign = 'center';
    const xStep = pathLength <= 100 ? 10 : pathLength <= 500 ? 50 : 100;
    for (let x = 0; x <= pathLength; x += xStep) {
      if (x === 0) continue;
      ctx.fillText(String(x), toX(x), H - pad.bottom + 14);
    }

    // True mean line
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, toY(mu));
    ctx.lineTo(W - pad.right, toY(mu));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f59e0b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`\u03BC = ${mu}`, W - pad.right + 4, toY(mu) + 3);

    // Draw paths
    const colors = ['#22d3ee', '#a78bfa', '#f472b6', '#34d399', '#fb923c', '#fbbf24', '#818cf8', '#f87171'];
    for (let p = 0; p < paths.length; p++) {
      ctx.strokeStyle = colors[p % colors.length];
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      for (let i = 0; i < paths[p].length; i++) {
        const x = toX(i + 1);
        const y = toY(paths[p][i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    const labels: Record<DistType, string> = {
      die: 'Die Rolls', exponential: 'Exponential(1)', uniform: 'Uniform(0,1)',
    };
    ctx.fillText(`Sample Mean Convergence: ${labels[dist]}`, W / 2, 22);
  }, [dist, numPaths, pathLength]);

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

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[150px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Distribution
            </label>
            <select
              value={dist}
              onChange={(e) => setDist(e.target.value as DistType)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              <option value="die">Die Rolls (mean = 3.5)</option>
              <option value="exponential">Exponential(1) (mean = 1)</option>
              <option value="uniform">Uniform(0,1) (mean = 0.5)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Paths: {numPaths}
            </label>
            <RangeInput min={1} max={8} value={numPaths} onChange={(e) => setNumPaths(Number(e.target.value))} className="w-24" />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Length: {pathLength}
            </label>
            <RangeInput min={50} max={2000} step={50} value={pathLength} onChange={(e) => setPathLength(Number(e.target.value))} className="w-24" />
          </div>
          <ActionButton primary size="default" onClick={() => draw()} className="mt-4">
            Resample
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Each colored line is an independent sequence of running sample means. All paths start
          volatile but converge to the true mean (dashed line) -- this is the Law of Large Numbers.
        </p>
      </div>
    </div>
  );
}
