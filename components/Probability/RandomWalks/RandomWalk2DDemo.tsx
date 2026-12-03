'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const PALETTE = [
  '#fbbf24', '#f59e0b', '#22d3ee', '#f472b6', '#a78bfa',
  '#34d399', '#fb923c', '#818cf8', '#f87171', '#2dd4bf',
  '#e879f9', '#facc15', '#4ade80', '#f97316', '#38bdf8',
  '#c084fc', '#fb7185', '#a3e635', '#fcd34d', '#67e8f9',
];

interface Walker2D {
  path: { x: number; y: number }[];
}

export function RandomWalk2DDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const walkersRef = useRef<Walker2D[]>([]);

  const [numWalkers, setNumWalkers] = useState(5);
  const [totalSteps, setTotalSteps] = useState(500);
  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  const W = 700;
  const H = 500;
  const pad = { top: 30, bottom: 30, left: 40, right: 20 };
  const trailLength = 200;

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
    const cx0 = pad.left + plotW / 2;
    const cy0 = pad.top + plotH / 2;

    // Determine scale from walker positions
    let maxExtent = 30;
    for (const w of walkers) {
      for (const p of w.path) {
        if (Math.abs(p.x) > maxExtent) maxExtent = Math.abs(p.x);
        if (Math.abs(p.y) > maxExtent) maxExtent = Math.abs(p.y);
      }
    }
    maxExtent = Math.ceil(maxExtent / 5) * 5;
    if (maxExtent < 30) maxExtent = 30;
    const scale = Math.min(plotW, plotH) / (2 * maxExtent);

    const toX = (x: number) => cx0 + x * scale;
    const toY = (y: number) => cy0 - y * scale;

    // Grid lines
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    const gridStep = Math.max(1, Math.floor(maxExtent / 6));
    for (let g = -maxExtent; g <= maxExtent; g += gridStep) {
      const gx = toX(g);
      const gy = toY(g);
      if (gx >= pad.left && gx <= W - pad.right) {
        ctx.beginPath();
        ctx.moveTo(gx, pad.top);
        ctx.lineTo(gx, H - pad.bottom);
        ctx.stroke();
      }
      if (gy >= pad.top && gy <= H - pad.bottom) {
        ctx.beginPath();
        ctx.moveTo(pad.left, gy);
        ctx.lineTo(W - pad.right, gy);
        ctx.stroke();
      }
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx0, pad.top);
    ctx.lineTo(cx0, H - pad.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pad.left, cy0);
    ctx.lineTo(W - pad.right, cy0);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let g = -maxExtent; g <= maxExtent; g += gridStep) {
      if (g === 0) continue;
      const gx = toX(g);
      if (gx >= pad.left && gx <= W - pad.right) {
        ctx.fillText(String(g), gx, H - pad.bottom + 14);
      }
    }
    ctx.textAlign = 'right';
    for (let g = -maxExtent; g <= maxExtent; g += gridStep) {
      if (g === 0) continue;
      const gy = toY(g);
      if (gy >= pad.top && gy <= H - pad.bottom) {
        ctx.fillText(String(g), pad.left - 6, gy + 3);
      }
    }

    // Expected sqrt(n) radius circle
    const steps = walkers.length > 0 ? walkers[0].path.length - 1 : 0;
    if (steps > 0) {
      const expectedR = Math.sqrt(steps);
      const circleR = expectedR * scale;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(cx0, cy0, circleR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label the circle
      ctx.fillStyle = 'rgba(251, 191, 36, 0.7)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        `RMS dist = √(${steps}) = ${expectedR.toFixed(1)}`,
        cx0 + circleR + 4,
        cy0 - 4,
      );
    }

    // Draw walker trails with fading
    for (let i = 0; i < walkers.length; i++) {
      const w = walkers[i];
      const color = PALETTE[i % PALETTE.length];
      const pathLen = w.path.length;
      const startIdx = Math.max(0, pathLen - trailLength);

      for (let s = startIdx; s < pathLen - 1; s++) {
        const alpha = (s - startIdx) / (pathLen - startIdx);
        const fadeAlpha = Math.max(0.05, alpha * 0.8);
        ctx.strokeStyle = color;
        ctx.globalAlpha = fadeAlpha;
        ctx.lineWidth = 1.5;

        // Glow effect for recent segments
        if (alpha > 0.8) {
          ctx.shadowColor = color;
          ctx.shadowBlur = 4;
        } else {
          ctx.shadowBlur = 0;
        }

        ctx.beginPath();
        ctx.moveTo(toX(w.path[s].x), toY(w.path[s].y));
        ctx.lineTo(toX(w.path[s + 1].x), toY(w.path[s + 1].y));
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1.0;

      // Draw current position dot
      if (pathLen > 0) {
        const last = w.path[pathLen - 1];
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(toX(last.x), toY(last.y), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Origin marker
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(cx0, cy0, 3, 0, Math.PI * 2);
    ctx.fill();

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('2D Random Walk', W / 2, 18);

    // Step counter
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`Steps: ${steps}`, W - pad.right - 4, 18);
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
    const ws: Walker2D[] = [];
    for (let i = 0; i < n; i++) {
      ws.push({ path: [{ x: 0, y: 0 }] });
    }
    walkersRef.current = ws;
  }, []);

  useEffect(() => {
    if (isRunning) {
      const stepsPerFrame = 3;
      const animate = () => {
        const walkers = walkersRef.current;
        if (walkers.length === 0 || walkers[0].path.length - 1 >= totalSteps) {
          setIsRunning(false);
          return;
        }
        for (let s = 0; s < stepsPerFrame; s++) {
          if (walkers[0].path.length - 1 >= totalSteps) break;
          const directions = [
            { x: 1, y: 0 },
            { x: -1, y: 0 },
            { x: 0, y: 1 },
            { x: 0, y: -1 },
          ];
          for (const w of walkers) {
            const last = w.path[w.path.length - 1];
            const dir = directions[Math.floor(Math.random() * 4)];
            w.path.push({ x: last.x + dir.x, y: last.y + dir.y });
          }
          setCurrentStep((prev) => prev + 1);
        }
        draw();
        animRef.current = requestAnimationFrame(animate);
      };
      animRef.current = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(animRef.current);
    }
  }, [isRunning, totalSteps, draw]);

  const handleAnimate = useCallback(() => {
    if (walkersRef.current.length === 0 || walkersRef.current[0].path.length - 1 >= totalSteps) {
      initWalkers(numWalkers);
      setCurrentStep(0);
    }
    setIsRunning(true);
  }, [numWalkers, totalSteps, initWalkers]);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    cancelAnimationFrame(animRef.current);
    walkersRef.current = [];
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
      ctx.fillText('2D Random Walk', W / 2, 18);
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
          <ActionButton onClick={() => setIsRunning(false)} size="default" disabled={!isRunning}>
            Pause
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
          <span className="text-xs text-muted-foreground font-mono">
            Step: {currentStep} / {totalSteps}
          </span>
        </div>

        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Walkers: {numWalkers}
            </label>
            <RangeInput
              min={1}
              max={20}
              value={numWalkers}
              onChange={(e) => setNumWalkers(Number(e.target.value))}
              disabled={isRunning}
              className="w-full"
            />
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Steps: {totalSteps}
            </label>
            <RangeInput
              min={100}
              max={2000}
              step={100}
              value={totalSteps}
              onChange={(e) => setTotalSteps(Number(e.target.value))}
              disabled={isRunning}
              className="w-full"
            />
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Each walker steps in one of four cardinal directions with equal probability.
          The dashed amber circle shows the root-mean-square distance from the origin,
          √(E[r&sup2;]) = √n. (The mean distance E[r] is slightly smaller, about 0.886&middot;√n.)
        </p>
      </div>
    </div>
  );
}
