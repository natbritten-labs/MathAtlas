'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const DATA_POINTS = [
  { x: 1, y: 2.2 }, { x: 1.5, y: 2.8 }, { x: 2, y: 3.1 }, { x: 2.5, y: 4.0 },
  { x: 3, y: 4.2 }, { x: 3.5, y: 4.8 }, { x: 4, y: 5.5 }, { x: 4.5, y: 5.1 },
  { x: 5, y: 6.3 }, { x: 5.5, y: 6.8 }, { x: 6, y: 7.0 }, { x: 6.5, y: 7.5 },
  { x: 7, y: 7.9 }, { x: 7.5, y: 8.5 }, { x: 8, y: 9.1 },
];

function computeMSE(m: number, b: number): number {
  let sum = 0;
  for (const p of DATA_POINTS) {
    const err = p.y - (m * p.x + b);
    sum += err * err;
  }
  return sum / DATA_POINTS.length;
}

function mseGradient(m: number, b: number): { dm: number; db: number } {
  let dm = 0, db = 0;
  for (const p of DATA_POINTS) {
    const err = p.y - (m * p.x + b);
    dm += -2 * p.x * err;
    db += -2 * err;
  }
  return { dm: dm / DATA_POINTS.length, db: db / DATA_POINTS.length };
}

export function LinearRegressionDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [running, setRunning] = useState(false);
  const [trajectory, setTrajectory] = useState<{ m: number; b: number }[]>([{ m: 0.2, b: 0.5 }]);
  const animRef = useRef<number>(0);
  const W = 700, H = 400;
  const LW = 350, RW = 350;

  const optimalParams = useMemo(() => {
    let m = 0.2, b = 0.5;
    for (let i = 0; i < 5000; i++) {
      const g = mseGradient(m, b);
      m -= 0.005 * g.dm;
      b -= 0.005 * g.db;
    }
    return { m, b };
  }, []);

  const current = trajectory[trajectory.length - 1];

  const reset = useCallback(() => {
    setTrajectory([{ m: 0.2, b: 0.5 }]);
    setRunning(false);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Left panel: scatter + line
    const lPad = { l: 45, r: 10, t: 35, b: 30 };
    const lXMin = 0, lXMax = 9, lYMin = 0, lYMax = 11;
    const lToX = (x: number) => lPad.l + ((x - lXMin) / (lXMax - lXMin)) * (LW - lPad.l - lPad.r);
    const lToY = (y: number) => lPad.t + ((lYMax - y) / (lYMax - lYMin)) * (H - lPad.t - lPad.b);

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lPad.l, lPad.t);
    ctx.lineTo(lPad.l, H - lPad.b);
    ctx.lineTo(LW - lPad.r, H - lPad.b);
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let x = 1; x <= 8; x += 1) ctx.fillText(String(x), lToX(x), H - lPad.b + 14);
    ctx.textAlign = 'right';
    for (let y = 2; y <= 10; y += 2) ctx.fillText(String(y), lPad.l - 6, lToY(y) + 3);

    // Current line
    ctx.strokeStyle = '#6366f1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(lToX(lXMin), lToY(current.m * lXMin + current.b));
    ctx.lineTo(lToX(lXMax), lToY(current.m * lXMax + current.b));
    ctx.stroke();

    // Data points
    for (const p of DATA_POINTS) {
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(lToX(p.x), lToY(p.y), 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Right panel: loss surface contour in (m, b) space
    const rPad = { l: 45, r: 15, t: 35, b: 30 };
    const mMin = -0.5, mMax = 2.0, bMin = -2, bMax = 4;
    const rToX = (m: number) => LW + rPad.l + ((m - mMin) / (mMax - mMin)) * (RW - rPad.l - rPad.r);
    const rToY = (b: number) => rPad.t + ((bMax - b) / (bMax - bMin)) * (H - rPad.t - rPad.b);

    // Contour fill
    const step = 3;
    const maxMSE = 30;
    for (let py = rPad.t; py < H - rPad.b; py += step) {
      for (let px = 0; px < RW - rPad.l - rPad.r; px += step) {
        const m = mMin + (px / (RW - rPad.l - rPad.r)) * (mMax - mMin);
        const b = bMax - ((py - rPad.t) / (H - rPad.t - rPad.b)) * (bMax - bMin);
        const mse = computeMSE(m, b);
        const t = Math.min(mse / maxMSE, 1);
        const r = Math.floor(10 + t * 60);
        const g = Math.floor(10 + (1 - t) * 50);
        const bl = Math.floor(40 + (1 - t) * 180);
        ctx.fillStyle = `rgb(${r},${g},${bl})`;
        ctx.fillRect(LW + rPad.l + px, py, step, step);
      }
    }

    // Contour lines
    ctx.fillStyle = 'rgba(200,200,255,0.15)';
    const levels = [0.5, 1, 2, 4, 8, 15, 25];
    const rWInner = RW - rPad.l - rPad.r;
    const hInner = H - rPad.t - rPad.b;
    for (const level of levels) {
      for (let py = rPad.t + 1; py < H - rPad.b - 1; py += 2) {
        for (let px = 1; px < rWInner - 1; px += 2) {
          const m1 = mMin + (px / rWInner) * (mMax - mMin);
          const b1 = bMax - ((py - rPad.t) / hInner) * (bMax - bMin);
          const v1 = computeMSE(m1, b1);
          const vr = computeMSE(mMin + ((px + 2) / rWInner) * (mMax - mMin), b1);
          const vd = computeMSE(m1, bMax - ((py + 2 - rPad.t) / hInner) * (bMax - bMin));
          if ((v1 - level) * (vr - level) < 0 || (v1 - level) * (vd - level) < 0) ctx.fillRect(LW + rPad.l + px, py, 1, 1);
        }
      }
    }

    // Right panel axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LW + rPad.l, rPad.t);
    ctx.lineTo(LW + rPad.l, H - rPad.b);
    ctx.lineTo(LW + RW - rPad.r, H - rPad.b);
    ctx.stroke();
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    for (let m = 0; m <= 2; m += 0.5) ctx.fillText(m.toFixed(1), rToX(m), H - rPad.b + 14);
    ctx.textAlign = 'right';
    for (let b = -1; b <= 3; b += 1) ctx.fillText(String(b), LW + rPad.l - 6, rToY(b) + 3);

    // GD trajectory on loss surface
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < trajectory.length; i++) {
      const px = rToX(trajectory[i].m);
      const py = rToY(trajectory[i].b);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Current position on loss surface
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(rToX(current.m), rToY(current.b), 5, 0, Math.PI * 2);
    ctx.fill();

    // Optimal point
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(rToX(optimalParams.m), rToY(optimalParams.b), 4, 0, Math.PI * 2);
    ctx.fill();

    // Labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Data + Fitted Line', LW / 2, 18);
    ctx.fillText('MSE Loss Surface (m, b)', LW + RW / 2, 18);

    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText(`m=${current.m.toFixed(3)} b=${current.b.toFixed(3)} MSE=${computeMSE(current.m, current.b).toFixed(3)}`, 12, H - 8);

    // Divider
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LW, 0);
    ctx.lineTo(LW, H);
    ctx.stroke();

    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('x', LW / 2, H - 4);
    ctx.fillText('m (slope)', LW + RW / 2, H - 4);
  }, [trajectory, current, optimalParams]);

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

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      setTrajectory(prev => {
        const last = prev[prev.length - 1];
        const g = mseGradient(last.m, last.b);
        const lr = 0.01;
        const newM = last.m - lr * g.dm;
        const newB = last.b - lr * g.db;
        if (Math.abs(g.dm) < 0.0001 && Math.abs(g.db) < 0.0001) {
          setRunning(false);
          return [...prev, { m: newM, b: newB }];
        }
        return [...prev, { m: newM, b: newB }];
      });
      animRef.current = requestAnimationFrame(tick);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [running]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3">
          <ActionButton primary size="default" onClick={() => setRunning(true)} disabled={running}>
            {running ? 'Running...' : 'Start GD'}
          </ActionButton>
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            The MSE loss surface is convex (paraboloid), so gradient descent always finds the global minimum.
          </span>
        </div>
      </div>
    </div>
  );
}
