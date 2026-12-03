'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

export function CoinFlipDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [flips, setFlips] = useState<boolean[]>([]);
  const animRef = useRef<number>(0);
  const [isRunning, setIsRunning] = useState(false);
  const flipsRef = useRef<boolean[]>([]);

  const W = 700;
  const H = 420;
  const pad = { top: 40, bottom: 40, left: 60, right: 30 };

  const draw = useCallback((currentFlips: boolean[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    if (currentFlips.length === 0) {
      ctx.fillStyle = '#6b7280';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Click "Flip" or "Run" to start flipping coins', W / 2, H / 2);
      return;
    }

    // Compute running proportion of heads
    const proportions: number[] = [];
    let heads = 0;
    for (let i = 0; i < currentFlips.length; i++) {
      if (currentFlips[i]) heads++;
      proportions.push(heads / (i + 1));
    }

    const n = currentFlips.length;
    const xMax = Math.max(n, 20);

    const toX = (i: number) => pad.left + (i / xMax) * plotW;
    const toY = (p: number) => pad.top + (1 - p) * plotH;

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let p = 0; p <= 1; p += 0.1) {
      const y = toY(p);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(W - pad.right, y);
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
    for (let p = 0; p <= 1; p += 0.1) {
      ctx.fillText(p.toFixed(1), pad.left - 6, toY(p) + 3);
    }
    ctx.textAlign = 'center';
    const xSteps = xMax <= 100 ? 10 : xMax <= 1000 ? 100 : 1000;
    for (let x = 0; x <= xMax; x += xSteps) {
      if (x === 0) continue;
      ctx.fillText(String(x), toX(x), H - pad.bottom + 14);
    }
    ctx.fillText('Flip #', W / 2, H - 8);
    ctx.save();
    ctx.translate(14, H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('P(heads)', 0, 0);
    ctx.restore();

    // Target line at 0.5
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 4]);
    ctx.beginPath();
    ctx.moveTo(pad.left, toY(0.5));
    ctx.lineTo(W - pad.right, toY(0.5));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#f59e0b';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('p = 0.5', W - pad.right + 4, toY(0.5) + 3);

    // Convergence band: 0.5 +/- 1/sqrt(n)
    if (n > 4) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.05)';
      ctx.beginPath();
      ctx.moveTo(toX(4), toY(0.5 + 1 / Math.sqrt(4)));
      for (let i = 4; i <= n; i++) {
        ctx.lineTo(toX(i), toY(0.5 + 1 / Math.sqrt(i)));
      }
      for (let i = n; i >= 4; i--) {
        ctx.lineTo(toX(i), toY(0.5 - 1 / Math.sqrt(i)));
      }
      ctx.closePath();
      ctx.fill();
    }

    // Proportion line
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < proportions.length; i++) {
      const x = toX(i + 1);
      const y = toY(proportions[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Stats
    const currentP = proportions[proportions.length - 1];
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Proportion of Heads: ${currentP.toFixed(4)}  |  Flips: ${n}  |  Heads: ${heads}`, W / 2, 22);
  }, []);

  useEffect(() => { draw(flips); }, [draw, flips]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.scale(dpr, dpr);
    draw(flips);
  }, [draw, flips]);

  const flipOne = useCallback(() => {
    setFlips((prev) => [...prev, Math.random() < 0.5]);
  }, []);

  const flipN = useCallback((n: number) => {
    const newFlips: boolean[] = [];
    for (let i = 0; i < n; i++) newFlips.push(Math.random() < 0.5);
    setFlips((prev) => [...prev, ...newFlips]);
  }, []);

  useEffect(() => {
    flipsRef.current = flips;
  }, [flips]);

  const startRunning = useCallback(() => {
    if (isRunning) return;
    setIsRunning(true);
    const animate = () => {
      const batch: boolean[] = [];
      for (let i = 0; i < 10; i++) batch.push(Math.random() < 0.5);
      flipsRef.current = [...flipsRef.current, ...batch];
      setFlips([...flipsRef.current]);
      if (flipsRef.current.length < 10000) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        setIsRunning(false);
      }
    };
    animRef.current = requestAnimationFrame(animate);
  }, [isRunning]);

  const stopRunning = useCallback(() => {
    setIsRunning(false);
    cancelAnimationFrame(animRef.current);
  }, []);

  useEffect(() => {
    return () => cancelAnimationFrame(animRef.current);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <ActionButton primary size="default" onClick={flipOne}>
            Flip 1
          </ActionButton>
          <ActionButton primary size="default" onClick={() => flipN(10)}>
            +10
          </ActionButton>
          <ActionButton primary size="default" onClick={() => flipN(100)}>
            +100
          </ActionButton>
          <ActionButton primary size="default" onClick={() => flipN(1000)}>
            +1000
          </ActionButton>
          {!isRunning ? (
            <ActionButton primary tone="emerald" size="default" onClick={startRunning}>
              Run
            </ActionButton>
          ) : (
            <ActionButton primary tone="rose" size="default" onClick={stopRunning}>
              Stop
            </ActionButton>
          )}
          <ActionButton
            onClick={() => { stopRunning(); setFlips([]); flipsRef.current = []; }}
            size="default"
          >
            Reset
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Watch the proportion of heads converge to 0.5 as the number of flips grows.
          The shaded band shows the expected 1/&radic;n convergence rate.
        </p>
      </div>
    </div>
  );
}
