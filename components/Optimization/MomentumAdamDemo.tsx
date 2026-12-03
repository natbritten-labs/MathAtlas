'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const fVal = (x: number, y: number) => 0.5 * x * x + 10 * y * y;
const gradX = (x: number) => x;
const gradY = (_x: number, y: number) => 20 * y;

interface OptimizerState {
  label: string;
  color: string;
  trail: { x: number; y: number }[];
  vx: number;
  vy: number;
  mx: number;
  my: number;
  sx: number;
  sy: number;
  t: number;
}

const START = { x: -2.5, y: 1.8 };

function initOptimizers(): OptimizerState[] {
  return [
    { label: 'Vanilla GD', color: '#6b7280', trail: [{ ...START }], vx: 0, vy: 0, mx: 0, my: 0, sx: 0, sy: 0, t: 0 },
    { label: 'GD + Momentum', color: '#3b82f6', trail: [{ ...START }], vx: 0, vy: 0, mx: 0, my: 0, sx: 0, sy: 0, t: 0 },
    { label: 'Adam', color: '#818cf8', trail: [{ ...START }], vx: 0, vy: 0, mx: 0, my: 0, sx: 0, sy: 0, t: 0 },
  ];
}

export function MomentumAdamDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const optsRef = useRef<OptimizerState[]>(initOptimizers());
  const [opts, setOpts] = useState<OptimizerState[]>(initOptimizers());
  const [playing, setPlaying] = useState(false);
  const [iterCount, setIterCount] = useState(0);

  const W = 700;
  const H = 500;
  const pad = { top: 30, bottom: 30, left: 40, right: 20 };
  const range = 3.5;
  const lr = 0.02;
  const beta = 0.9;
  const beta1 = 0.9;
  const beta2 = 0.999;
  const eps = 1e-8;
  const maxIter = 300;

  const toX = useCallback((x: number) => pad.left + ((x + range) / (2 * range)) * (W - pad.left - pad.right), []);
  const toY = useCallback((y: number) => pad.top + ((range - y) / (2 * range)) * (H - pad.top - pad.bottom), []);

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

    // Contour fill
    const pw = W - pad.left - pad.right;
    const ph = H - pad.top - pad.bottom;
    const step = 5;
    const maxF = 80;
    for (let px = 0; px < pw; px += step) {
      for (let py = 0; py < ph; py += step) {
        const x = -range + (px / pw) * 2 * range;
        const y = range - (py / ph) * 2 * range;
        const v = Math.min(fVal(x, y), maxF);
        const t = Math.pow(v / maxF, 0.45);
        ctx.fillStyle = `rgb(${Math.floor(10 + t * 40)},${Math.floor(10 + t * 20)},${Math.floor(26 + t * 70)})`;
        ctx.fillRect(pad.left + px, pad.top + py, step, step);
      }
    }

    // Contour lines
    for (let l = 1; l <= 10; l++) {
      const threshold = (l / 10) * maxF;
      ctx.strokeStyle = `rgba(99, 102, 241, ${0.15 + l * 0.025})`;
      ctx.lineWidth = 0.6;
      for (let px = 0; px < pw - step; px += step) {
        for (let py = 0; py < ph - step; py += step) {
          const x0 = -range + (px / pw) * 2 * range;
          const y0 = range - (py / ph) * 2 * range;
          const x1 = -range + ((px + step) / pw) * 2 * range;
          const y1 = range - ((py + step) / ph) * 2 * range;
          if ((fVal(x0, y0) < threshold) !== (fVal(x1, y0) < threshold) ||
              (fVal(x0, y0) < threshold) !== (fVal(x0, y1) < threshold)) {
            ctx.beginPath();
            ctx.arc(pad.left + px + step / 2, pad.top + py + step / 2, 0.6, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
    }

    // Trails
    const currentOpts = optsRef.current;
    for (const opt of currentOpts) {
      if (opt.trail.length < 2) continue;
      ctx.strokeStyle = opt.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(toX(opt.trail[0].x), toY(opt.trail[0].y));
      for (let i = 1; i < opt.trail.length; i++) {
        ctx.lineTo(toX(opt.trail[i].x), toY(opt.trail[i].y));
      }
      ctx.stroke();
      const last = opt.trail[opt.trail.length - 1];
      ctx.fillStyle = opt.color;
      ctx.beginPath();
      ctx.arc(toX(last.x), toY(last.y), 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Legend
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    let ly = pad.top + 16;
    for (const opt of currentOpts) {
      const last = opt.trail[opt.trail.length - 1];
      ctx.fillStyle = opt.color;
      ctx.fillRect(pad.left + 8, ly - 6, 14, 3);
      ctx.fillText(`${opt.label}  f=${fVal(last.x, last.y).toFixed(2)}`, pad.left + 28, ly);
      ly += 16;
    }

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Momentum & Adam Comparison', W / 2, 18);
  }, [toX, toY]);

  useEffect(() => {
    draw();
  }, [draw]);

  const stepOptimizers = useCallback(() => {
    const current = optsRef.current;
    const updated = current.map((opt, idx) => {
      const last = opt.trail[opt.trail.length - 1];
      const gxVal = gradX(last.x);
      const gyVal = gradY(last.x, last.y);

      if (idx === 0) {
        // Vanilla GD
        const nx = last.x - lr * gxVal;
        const ny = last.y - lr * gyVal;
        return { ...opt, trail: [...opt.trail, { x: nx, y: ny }] };
      } else if (idx === 1) {
        // Momentum
        const nvx = beta * opt.vx + lr * gxVal;
        const nvy = beta * opt.vy + lr * gyVal;
        const nx = last.x - nvx;
        const ny = last.y - nvy;
        return { ...opt, trail: [...opt.trail, { x: nx, y: ny }], vx: nvx, vy: nvy };
      } else {
        // Adam
        const nt = opt.t + 1;
        const nmx = beta1 * opt.mx + (1 - beta1) * gxVal;
        const nmy = beta1 * opt.my + (1 - beta1) * gyVal;
        const nsx = beta2 * opt.sx + (1 - beta2) * gxVal * gxVal;
        const nsy = beta2 * opt.sy + (1 - beta2) * gyVal * gyVal;
        const mxHat = nmx / (1 - Math.pow(beta1, nt));
        const myHat = nmy / (1 - Math.pow(beta1, nt));
        const sxHat = nsx / (1 - Math.pow(beta2, nt));
        const syHat = nsy / (1 - Math.pow(beta2, nt));
        const nx = last.x - (lr * mxHat) / (Math.sqrt(sxHat) + eps);
        const ny = last.y - (lr * myHat) / (Math.sqrt(syHat) + eps);
        return { ...opt, trail: [...opt.trail, { x: nx, y: ny }], mx: nmx, my: nmy, sx: nsx, sy: nsy, t: nt };
      }
    });
    optsRef.current = updated;
    setOpts(updated);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const animate = () => {
      const maxLen = Math.max(...optsRef.current.map((o) => o.trail.length));
      if (maxLen >= maxIter) {
        setPlaying(false);
        return;
      }
      stepOptimizers();
      setIterCount((c) => c + 1);
      draw();
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [playing, stepOptimizers, draw]);

  const handleReset = useCallback(() => {
    cancelAnimationFrame(animRef.current);
    const fresh = initOptimizers();
    optsRef.current = fresh;
    setOpts(fresh);
    setIterCount(0);
    setPlaying(false);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <ActionButton primary size="default" onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
          <span className="text-sm text-muted-foreground font-mono">Iteration: {iterCount}</span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-xs font-mono">
          {opts.map((o) => {
            const last = o.trail[o.trail.length - 1];
            return (
              <div key={o.label} className="p-2 rounded bg-secondary" style={{ borderLeft: `3px solid ${o.color}` }}>
                <div className="text-foreground/80">{o.label}</div>
                <div className="text-muted-foreground">f = {fVal(last.x, last.y).toFixed(4)}</div>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-muted-foreground">
          Vanilla GD zig-zags across the narrow valley. Momentum smooths the path. Adam adapts
          per-parameter learning rates and converges fastest.
        </p>
      </div>
    </div>
  );
}
