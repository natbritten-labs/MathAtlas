'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const PALETTE = [
  '#fbbf24', '#f59e0b', '#d97706', '#22d3ee', '#f472b6',
  '#a78bfa', '#34d399', '#fb923c', '#818cf8', '#f87171',
  '#2dd4bf', '#e879f9', '#facc15', '#4ade80', '#f97316',
  '#38bdf8', '#c084fc', '#fb7185', '#a3e635', '#fcd34d',
  '#67e8f9', '#c4b5fd', '#6ee7b7', '#fdba74', '#93c5fd',
  '#d8b4fe', '#fca5a5', '#86efac', '#fde68a', '#a5b4fc',
  '#bef264', '#e9d5ff', '#99f6e4', '#fed7aa', '#bfdbfe',
  '#e0e7ff', '#fecdd3', '#bbf7d0', '#fef3c7', '#ddd6fe',
  '#d9f99d', '#f5d0fe', '#a7f3d0', '#ffedd5', '#c7d2fe',
  '#e0e7ff', '#ffe4e6', '#dcfce7', '#fef9c3', '#ede9fe',
];

interface Walker {
  positions: number[];
}

export function RandomWalk1DDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const walkersRef = useRef<Walker[]>([]);

  const [numWalkers, setNumWalkers] = useState(10);
  const [speed, setSpeed] = useState(5);
  const [isRunning, setIsRunning] = useState(false);
  const [stepCount, setStepCount] = useState(0);

  const W = 700;
  const H = 500;
  const pad = { top: 30, bottom: 30, left: 50, right: 120 };
  const maxSteps = 300;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const walkers = walkersRef.current;
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    // Determine y-range from data
    let maxPos = 20;
    for (const w of walkers) {
      for (const p of w.positions) {
        if (Math.abs(p) > maxPos) maxPos = Math.abs(p);
      }
    }
    maxPos = Math.ceil(maxPos / 5) * 5;
    if (maxPos < 20) maxPos = 20;

    const currentSteps = walkers.length > 0 ? walkers[0].positions.length : 0;
    const xMax = Math.max(currentSteps, 50);

    const toX = (step: number) => pad.left + (step / xMax) * plotW;
    const toY = (pos: number) => pad.top + plotH / 2 - (pos / maxPos) * (plotH / 2);

    // Grid lines
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let t = 0; t <= xMax; t += Math.max(1, Math.floor(xMax / 10))) {
      const cx = toX(t);
      ctx.beginPath();
      ctx.moveTo(cx, pad.top);
      ctx.lineTo(cx, H - pad.bottom);
      ctx.stroke();
    }
    for (let p = -maxPos; p <= maxPos; p += Math.max(1, Math.floor(maxPos / 5))) {
      const cy = toY(p);
      ctx.beginPath();
      ctx.moveTo(pad.left, cy);
      ctx.lineTo(W - pad.right, cy);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    // X-axis (y=0)
    const zeroY = toY(0);
    ctx.beginPath();
    ctx.moveTo(pad.left, zeroY);
    ctx.lineTo(W - pad.right, zeroY);
    ctx.stroke();
    // Y-axis
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, H - pad.bottom);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let t = 0; t <= xMax; t += Math.max(1, Math.floor(xMax / 5))) {
      ctx.fillText(String(t), toX(t), H - pad.bottom + 14);
    }
    ctx.textAlign = 'right';
    for (let p = -maxPos; p <= maxPos; p += Math.max(1, Math.floor(maxPos / 5))) {
      if (p === 0) continue;
      ctx.fillText(String(p), pad.left - 6, toY(p) + 3);
    }

    // Draw walker trails
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      const color = PALETTE[i % PALETTE.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      for (let s = 0; s < w.positions.length; s++) {
        const cx = toX(s);
        const cy = toY(w.positions[s]);
        if (s === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    }

    // Histogram of final positions on right side
    if (walkers.length > 0 && currentSteps > 1) {
      const finals = walkers.map((w) => w.positions[w.positions.length - 1]);
      const binSize = Math.max(2, Math.floor(maxPos / 10));
      const bins: Record<number, number> = {};
      let maxCount = 0;
      for (const f of finals) {
        const bin = Math.round(f / binSize) * binSize;
        bins[bin] = (bins[bin] || 0) + 1;
        if (bins[bin] > maxCount) maxCount = bins[bin];
      }

      const histX = W - pad.right + 10;
      const histW = pad.right - 20;

      ctx.fillStyle = '#6b7280';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Final', histX + histW / 2, pad.top - 5);

      for (const key of Object.keys(bins)) {
        const bin = Number(key);
        const count = bins[bin];
        const barW = (count / maxCount) * histW;
        const cy = toY(bin);
        const barH = Math.max(2, (binSize / maxPos) * (plotH / 2) * 0.8);
        ctx.fillStyle = 'rgba(251, 191, 36, 0.6)';
        ctx.fillRect(histX, cy - barH / 2, barW, barH);
      }
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('1D Random Walk', (pad.left + W - pad.right) / 2, 18);

    // Axis titles
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Time Step', (pad.left + W - pad.right) / 2, H - 4);

    ctx.save();
    ctx.translate(12, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Position', 0, 0);
    ctx.restore();
  }, []);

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

  const initWalkers = useCallback((n: number) => {
    const ws: Walker[] = [];
    for (let i = 0; i < n; i++) {
      ws.push({ positions: [0] });
    }
    walkersRef.current = ws;
  }, []);

  useEffect(() => {
    if (isRunning) {
      const stepsPerFrame = speed;
      const animate = () => {
        const walkers = walkersRef.current;
        if (walkers.length === 0 || walkers[0].positions.length >= maxSteps) {
          setIsRunning(false);
          return;
        }
        for (let s = 0; s < stepsPerFrame; s++) {
          if (walkers[0].positions.length >= maxSteps) break;
          for (const w of walkers) {
            const last = w.positions[w.positions.length - 1];
            w.positions.push(last + (Math.random() < 0.5 ? 1 : -1));
          }
          setStepCount((prev) => prev + 1);
        }
        draw();
        animRef.current = requestAnimationFrame(animate);
      };
      animRef.current = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(animRef.current);
    }
  }, [isRunning, speed, draw]);

  const handleStart = useCallback(() => {
    if (walkersRef.current.length === 0 || walkersRef.current[0].positions.length >= maxSteps) {
      initWalkers(numWalkers);
      setStepCount(0);
    }
    setIsRunning(true);
  }, [numWalkers, initWalkers]);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    cancelAnimationFrame(animRef.current);
    walkersRef.current = [];
    setStepCount(0);
    // Redraw empty canvas after clearing
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.scale(dpr, dpr);
      // Draw empty state
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('1D Random Walk', W / 2, 18);
      ctx.fillStyle = '#64748b';
      ctx.font = '11px sans-serif';
      ctx.fillText('Press Start to begin', W / 2, H / 2);
    }, 0);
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
          <ActionButton primary size="default" onClick={handleStart} disabled={isRunning}>
            {stepCount > 0 && !isRunning && walkersRef.current.length > 0 && walkersRef.current[0].positions.length < maxSteps ? 'Resume' : 'Start'}
          </ActionButton>
          <ActionButton onClick={() => setIsRunning(false)} size="default" disabled={!isRunning}>
            Pause
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
          <span className="text-xs text-muted-foreground font-mono">
            Step: {stepCount} / {maxSteps}
          </span>
        </div>

        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Walkers: {numWalkers}
            </label>
            <RangeInput
              min={1}
              max={50}
              value={numWalkers}
              onChange={(e) => setNumWalkers(Number(e.target.value))}
              disabled={isRunning}
              className="w-full"
            />
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Speed: {speed}
            </label>
            <RangeInput
              min={1}
              max={20}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Each walker independently steps +1 or -1 with equal probability at each time step.
          The histogram on the right shows the distribution of final positions.
        </p>
      </div>
    </div>
  );
}
