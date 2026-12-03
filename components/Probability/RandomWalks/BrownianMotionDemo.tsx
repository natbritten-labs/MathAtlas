'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const PALETTE = [
  '#fbbf24', '#f59e0b', '#22d3ee', '#f472b6', '#a78bfa',
  '#34d399', '#fb923c', '#818cf8', '#f87171', '#2dd4bf',
];

interface BrownianPath {
  points: { t: number; x: number }[];
}

export function BrownianMotionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const pathsRef = useRef<BrownianPath[]>([]);

  const [stepSize, setStepSize] = useState(1.0);
  const [numPaths, setNumPaths] = useState(5);
  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const W = 700;
  const H = 500;
  const pad = { top: 30, bottom: 40, left: 50, right: 20 };
  const T = 10; // Total time horizon

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const paths = pathsRef.current;
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    // Determine y range
    let maxY = 5;
    for (const p of paths) {
      for (const pt of p.points) {
        if (Math.abs(pt.x) > maxY) maxY = Math.abs(pt.x);
      }
    }
    maxY = Math.ceil(maxY / 2) * 2;
    if (maxY < 5) maxY = 5;

    const toX = (t: number) => pad.left + (t / T) * plotW;
    const toY = (x: number) => pad.top + plotH / 2 - (x / maxY) * (plotH / 2);

    // Grid lines
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let t = 0; t <= T; t += 1) {
      const gx = toX(t);
      ctx.beginPath();
      ctx.moveTo(gx, pad.top);
      ctx.lineTo(gx, H - pad.bottom);
      ctx.stroke();
    }
    const yStep = Math.max(1, Math.floor(maxY / 5));
    for (let y = -maxY; y <= maxY; y += yStep) {
      const gy = toY(y);
      ctx.beginPath();
      ctx.moveTo(pad.left, gy);
      ctx.lineTo(W - pad.right, gy);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    const zeroY = toY(0);
    ctx.beginPath();
    ctx.moveTo(pad.left, zeroY);
    ctx.lineTo(W - pad.right, zeroY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, H - pad.bottom);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let t = 0; t <= T; t += 1) {
      ctx.fillText(String(t), toX(t), H - pad.bottom + 14);
    }
    ctx.textAlign = 'right';
    for (let y = -maxY; y <= maxY; y += yStep) {
      if (y === 0) continue;
      ctx.fillText(String(y), pad.left - 6, toY(y) + 3);
    }

    // Draw standard deviation envelope sqrt(t)
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    // +sqrt(t)
    ctx.beginPath();
    for (let t = 0; t <= T; t += 0.1) {
      const gx = toX(t);
      const gy = toY(Math.sqrt(t));
      if (t === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();
    // -sqrt(t)
    ctx.beginPath();
    for (let t = 0; t <= T; t += 0.1) {
      const gx = toX(t);
      const gy = toY(-Math.sqrt(t));
      if (t === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw paths
    for (let i = 0; i < paths.length; i++) {
      const p = paths[i];
      const color = PALETTE[i % PALETTE.length];
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.8;

      // Glow
      ctx.shadowColor = color;
      ctx.shadowBlur = 2;

      ctx.beginPath();
      for (let j = 0; j < p.points.length; j++) {
        const gx = toX(p.points[j].t);
        const gy = toY(p.points[j].x);
        if (j === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1.0;
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('From Random Walk to Brownian Motion', W / 2, 18);

    // Step size label
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`step size = ${pathsRef.current.length > 0 ? stepSize.toFixed(2) : '---'}`, W - pad.right - 4, 18);

    // Axis titles
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Time (t)', pad.left + plotW / 2, H - 4);

    ctx.save();
    ctx.translate(12, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('X(t)', 0, 0);
    ctx.restore();

    // Annotation
    ctx.fillStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    const envLabelX = toX(T) + 4;
    if (envLabelX < W - 10) {
      ctx.fillText('±√t', W - pad.right - 60, toY(Math.sqrt(T / 2)));
    }
  }, [stepSize]);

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

  const initPaths = useCallback(
    (n: number) => {
      const ps: BrownianPath[] = [];
      for (let i = 0; i < n; i++) {
        ps.push({ points: [{ t: 0, x: 0 }] });
      }
      pathsRef.current = ps;
    },
    [],
  );

  useEffect(() => {
    if (isRunning) {
      // dt = stepSize^2 for proper scaling (so variance at time t = t)
      const dt = stepSize * stepSize;
      // Steps per frame depends on step size -- smaller steps need more per frame
      const stepsPerFrame = Math.max(1, Math.round(5 / (stepSize * stepSize)));

      const animate = () => {
        const paths = pathsRef.current;
        if (paths.length === 0) {
          setIsRunning(false);
          return;
        }

        const lastT = paths[0].points[paths[0].points.length - 1].t;
        if (lastT >= T) {
          setIsRunning(false);
          return;
        }

        for (let s = 0; s < stepsPerFrame; s++) {
          const curT = paths[0].points[paths[0].points.length - 1].t;
          if (curT >= T) break;

          for (const p of paths) {
            const last = p.points[p.points.length - 1];
            const step = (Math.random() < 0.5 ? 1 : -1) * stepSize;
            p.points.push({ t: last.t + dt, x: last.x + step });
          }
          setCurrentStep((prev) => prev + 1);
        }

        draw();
        animRef.current = requestAnimationFrame(animate);
      };
      animRef.current = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(animRef.current);
    }
  }, [isRunning, stepSize, draw]);

  const handleAnimate = useCallback(() => {
    initPaths(numPaths);
    setCurrentStep(0);
    setIsRunning(true);
  }, [numPaths, initPaths]);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    cancelAnimationFrame(animRef.current);
    pathsRef.current = [];
    setCurrentStep(0);
    setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('From Random Walk to Brownian Motion', W / 2, 18);
      ctx.fillStyle = '#64748b';
      ctx.font = '11px sans-serif';
      ctx.fillText('Press Animate to begin', W / 2, H / 2);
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
          <ActionButton primary size="default" onClick={handleAnimate} disabled={isRunning}>
            Animate
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
          <span className="text-xs text-muted-foreground font-mono">
            Steps: {currentStep}
          </span>
        </div>

        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Step Size: {stepSize.toFixed(2)}
            </label>
            <RangeInput
              min={0.05}
              max={1.5}
              step={0.05}
              value={stepSize}
              onChange={(e) => setStepSize(Number(e.target.value))}
              disabled={isRunning}
              className="w-full"
            />
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Paths: {numPaths}
            </label>
            <RangeInput
              min={1}
              max={10}
              value={numPaths}
              onChange={(e) => setNumPaths(Number(e.target.value))}
              disabled={isRunning}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-mono bg-muted px-2 py-0.5 rounded">
            As step size &#8594; 0, random walk &#8594; Brownian motion
          </span>
        </div>

        <p className="text-xs text-muted-foreground">
          With large step sizes, the walk is visibly discrete. Shrink the step size and the path
          becomes smoother, converging to a continuous Brownian motion (Wiener process).
          The dashed lines show the ± √t standard deviation envelope.
        </p>
      </div>
    </div>
  );
}
