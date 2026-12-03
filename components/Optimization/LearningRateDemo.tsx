'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const f = (x: number, y: number) => x * x + 10 * y * y;
const gx = (x: number) => 2 * x;
const gy = (_x: number, y: number) => 20 * y;

interface RunState {
  label: string;
  lr: number;
  color: string;
  trail: { x: number; y: number; fVal: number }[];
}

const START = { x: 2.5, y: 2.0 };

function initRuns(): RunState[] {
  const fVal = f(START.x, START.y);
  return [
    { label: 'lr=0.01 (small)', lr: 0.01, color: '#3b82f6', trail: [{ ...START, fVal }] },
    { label: 'lr=0.08 (good)', lr: 0.08, color: '#818cf8', trail: [{ ...START, fVal }] },
    { label: 'lr=0.4 (large)', lr: 0.4, color: '#ef4444', trail: [{ ...START, fVal }] },
  ];
}

export function LearningRateDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const runsRef = useRef<RunState[]>(initRuns());
  const [runs, setRuns] = useState<RunState[]>(initRuns());
  const [iterCount, setIterCount] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);

  const W = 700;
  const H = 500;
  const pad = { top: 30, bottom: 30, left: 40, right: 20 };
  const range = 3.5;
  const maxIter = 200;

  const toX = useCallback((x: number) => pad.left + ((x + range) / (2 * range)) * (W - pad.left - pad.right), []);
  const toY = useCallback((y: number) => pad.top + ((range - y) / (2 * range)) * (H * 0.6 - pad.top - 10), []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== W * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.scale(dpr, dpr);
    }

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Contour plot top portion
    const pw = W - pad.left - pad.right;
    const ph = H * 0.6 - pad.top - 10;
    const step = 5;
    const maxF = 150;
    for (let px = 0; px < pw; px += step) {
      for (let py = 0; py < ph; py += step) {
        const x = -range + (px / pw) * 2 * range;
        const y = range - (py / ph) * 2 * range;
        const v = Math.min(f(x, y), maxF);
        const t = Math.pow(v / maxF, 0.45);
        const r = Math.floor(10 + t * 40);
        const g = Math.floor(10 + t * 20);
        const b = Math.floor(26 + t * 70);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(pad.left + px, pad.top + py, step, step);
      }
    }

    // Contour lines
    for (let l = 1; l <= 10; l++) {
      const threshold = (l / 10) * maxF;
      ctx.strokeStyle = `rgba(99, 102, 241, ${0.15 + l * 0.03})`;
      ctx.lineWidth = 0.6;
      for (let px = 0; px < pw - step; px += step) {
        for (let py = 0; py < ph - step; py += step) {
          const x0 = -range + (px / pw) * 2 * range;
          const y0 = range - (py / ph) * 2 * range;
          const x1 = -range + ((px + step) / pw) * 2 * range;
          const y1 = range - ((py + step) / ph) * 2 * range;
          const v00 = f(x0, y0);
          const v10 = f(x1, y0);
          const v01 = f(x0, y1);
          if ((v00 < threshold) !== (v10 < threshold) || (v00 < threshold) !== (v01 < threshold)) {
            ctx.beginPath();
            ctx.arc(pad.left + px + step / 2, pad.top + py + step / 2, 0.6, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    }

    // Draw trails
    const currentRuns = runsRef.current;
    for (const run of currentRuns) {
      if (run.trail.length < 2) continue;
      ctx.strokeStyle = run.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(toX(run.trail[0].x), toY(run.trail[0].y));
      for (let i = 1; i < run.trail.length; i++) {
        ctx.lineTo(toX(run.trail[i].x), toY(run.trail[i].y));
      }
      ctx.stroke();
      const last = run.trail[run.trail.length - 1];
      ctx.fillStyle = run.color;
      ctx.beginPath();
      ctx.arc(toX(last.x), toY(last.y), 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Convergence plot bottom portion
    const chartTop = H * 0.65;
    const chartH = H - chartTop - pad.bottom;
    const chartW = W - pad.left - pad.right;

    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, chartTop);
    ctx.lineTo(pad.left + chartW, chartTop);
    ctx.lineTo(pad.left + chartW, chartTop + chartH);
    ctx.lineTo(pad.left, chartTop + chartH);
    ctx.closePath();
    ctx.stroke();

    // f(x,y) vs iteration
    const allMaxF = Math.max(
      ...currentRuns.flatMap((r) => r.trail.map((p) => p.fVal)).filter((v) => isFinite(v) && v < 1000),
      1,
    );
    const logMax = Math.log10(allMaxF + 1);

    ctx.fillStyle = '#6b7280';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Iteration', pad.left + chartW / 2, chartTop + chartH + 14);
    ctx.textAlign = 'right';
    ctx.fillText('log f', pad.left - 6, chartTop + chartH / 2);

    for (const run of currentRuns) {
      if (run.trail.length < 2) continue;
      ctx.strokeStyle = run.color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < run.trail.length; i++) {
        const px = pad.left + (i / maxIter) * chartW;
        const logV = Math.log10(run.trail[i].fVal + 1);
        const py = chartTop + chartH - (logV / logMax) * chartH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // Legend
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    let ly = chartTop + 14;
    for (const run of currentRuns) {
      ctx.fillStyle = run.color;
      ctx.fillRect(pad.left + 8, ly - 6, 12, 3);
      ctx.fillText(run.label, pad.left + 24, ly);
      ly += 14;
    }

    // Title
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Learning Rate Comparison: f(x,y) = x\u00B2 + 10y\u00B2', W / 2, 18);
  }, [toX, toY]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    if (!playing) return;
    const stepsPerFrame = speed;
    const multiStep = () => {
      for (let s = 0; s < stepsPerFrame; s++) {
        const current = runsRef.current;
        const maxLen = Math.max(...current.map((r) => r.trail.length));
        if (maxLen >= maxIter) {
          setPlaying(false);
          return;
        }
        const updated = current.map((run) => {
          const last = run.trail[run.trail.length - 1];
          const nx = last.x - run.lr * gx(last.x);
          const ny = last.y - run.lr * gy(last.x, last.y);
          if (!isFinite(nx) || !isFinite(ny) || Math.abs(nx) > 50 || Math.abs(ny) > 50) return run;
          return { ...run, trail: [...run.trail, { x: nx, y: ny, fVal: f(nx, ny) }] };
        });
        runsRef.current = updated;
        setRuns(updated);
        setIterCount(Math.max(...updated.map((r) => r.trail.length)) - 1);
      }
      draw();
      animRef.current = requestAnimationFrame(multiStep);
    };
    animRef.current = requestAnimationFrame(multiStep);
    return () => cancelAnimationFrame(animRef.current);
  }, [playing, speed, draw]);

  const handleReset = useCallback(() => {
    cancelAnimationFrame(animRef.current);
    const fresh = initRuns();
    runsRef.current = fresh;
    setRuns(fresh);
    setIterCount(0);
    setPlaying(false);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <ActionButton
            primary
            size="default"
            onClick={() => (playing ? setPlaying(false) : setPlaying(true))}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
          <div className="flex-1 min-w-[150px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Speed: {speed}x
            </label>
            <RangeInput
              min={1}
              max={5}
              step={1}
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <span className="text-sm text-muted-foreground font-mono">Iter: {iterCount}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs font-mono">
          {runs.map((r) => {
            const last = r.trail[r.trail.length - 1];
            return (
              <div key={r.label} className="p-2 rounded bg-secondary" style={{ borderLeft: `3px solid ${r.color}` }}>
                <div className="text-foreground/80">{r.label}</div>
                <div className="text-muted-foreground">f = {last.fVal.toFixed(4)}</div>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          Three gradient descent runs with different learning rates. Too small is slow, too large
          oscillates or diverges, and a good rate converges efficiently.
        </p>
      </div>
    </div>
  );
}
