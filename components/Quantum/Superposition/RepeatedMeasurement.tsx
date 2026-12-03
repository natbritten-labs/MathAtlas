'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * Repeated measurement statistics demo.
 * Prepare a state, then measure many times to see the Born rule in action.
 * Shows how quantum probabilities emerge from many individual random outcomes.
 */
export function RepeatedMeasurement() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [theta, setTheta] = useState(Math.PI / 4); // Gives ~85% / ~15% split
  const [results, setResults] = useState<(0 | 1)[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState(5);

  const WIDTH = 700;
  const HEIGHT = 350;

  const prob0 = Math.cos(theta / 2) ** 2;
  const prob1 = Math.sin(theta / 2) ** 2;

  const reset = useCallback(() => {
    setResults([]);
    setIsRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  // Auto-measure at speed
  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      const batch: (0 | 1)[] = [];
      const batchSize = speed;
      for (let i = 0; i < batchSize; i++) {
        batch.push(Math.random() < prob0 ? 0 : 1);
      }
      setResults((prev) => [...prev, ...batch]);
    }, 50);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, speed, prob0]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const zeros = results.filter((r) => r === 0).length;
    const ones = results.length - zeros;
    const total = results.length;

    // ---- Theory line ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`|ψ⟩ = ${Math.cos(theta / 2).toFixed(3)}|0⟩ + ${Math.sin(theta / 2).toFixed(3)}|1⟩`, 30, 25);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(`Theory: P(0) = ${(prob0 * 100).toFixed(1)}%    P(1) = ${(prob1 * 100).toFixed(1)}%`, 30, 45);

    if (total > 0) {
      const measP0 = zeros / total;
      const measP1 = ones / total;
      ctx.fillStyle = '#4ade80';
      ctx.fillText(
        `Measured: P(0) = ${(measP0 * 100).toFixed(1)}%    P(1) = ${(measP1 * 100).toFixed(1)}%    (n=${total})`,
        30, 62
      );
    }

    // ---- Large histogram ----
    const histX = 60;
    const histY = 90;
    const histW = WIDTH - 120;
    const histH = 180;

    // Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(histX, histY, histW, histH);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.strokeRect(histX, histY, histW, histH);

    // |0⟩ bar (left)
    const barWidth = histW * 0.35;
    const barGap = histW * 0.3;
    const bar0X = histX + barGap / 2;
    const bar1X = histX + barGap / 2 + barWidth + barGap * 0.4;

    if (total > 0) {
      const h0 = (zeros / total) * histH * 0.9;
      const h1 = (ones / total) * histH * 0.9;

      // |0⟩ bar
      ctx.fillStyle = '#818cf8';
      ctx.fillRect(bar0X, histY + histH - h0, barWidth, h0);

      // |1⟩ bar
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(bar1X, histY + histH - h1, barWidth, h1);

      // Count labels on bars
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      if (h0 > 20) ctx.fillText(`${zeros}`, bar0X + barWidth / 2, histY + histH - h0 + 18);
      if (h1 > 20) ctx.fillText(`${ones}`, bar1X + barWidth / 2, histY + histH - h1 + 18);

      // Percentage
      ctx.font = '11px monospace';
      ctx.fillStyle = '#818cf8';
      ctx.fillText(`${((zeros / total) * 100).toFixed(1)}%`, bar0X + barWidth / 2, histY + histH - h0 - 8);
      ctx.fillStyle = '#22d3ee';
      ctx.fillText(`${((ones / total) * 100).toFixed(1)}%`, bar1X + barWidth / 2, histY + histH - h1 - 8);
    }

    // Theory probability lines
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 1.5;

    const theory0H = prob0 * histH * 0.9;
    ctx.beginPath();
    ctx.moveTo(bar0X - 10, histY + histH - theory0H);
    ctx.lineTo(bar0X + barWidth + 10, histY + histH - theory0H);
    ctx.stroke();

    const theory1H = prob1 * histH * 0.9;
    ctx.beginPath();
    ctx.moveTo(bar1X - 10, histY + histH - theory1H);
    ctx.lineTo(bar1X + barWidth + 10, histY + histH - theory1H);
    ctx.stroke();
    ctx.setLineDash([]);

    // Theory line label
    ctx.fillStyle = '#f59e0b';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('theory', bar0X + barWidth + 12, histY + histH - theory0H + 3);

    // X-axis labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('|0⟩', bar0X + barWidth / 2, histY + histH + 20);
    ctx.fillText('|1⟩', bar1X + barWidth / 2, histY + histH + 20);

    // ---- Convergence trace ----
    if (results.length > 1) {
      const traceY = histY + histH + 40;
      const traceH = 50;
      const traceW = histW;

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('P(0) convergence over time:', histX, traceY - 5);

      // Background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(histX, traceY, traceW, traceH);

      // Theory line
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      const theoryLineY = traceY + traceH - prob0 * traceH;
      ctx.beginPath();
      ctx.moveTo(histX, theoryLineY);
      ctx.lineTo(histX + traceW, theoryLineY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Running average line
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();

      const step = Math.max(1, Math.floor(results.length / traceW));
      for (let i = 0; i < results.length; i += step) {
        const actualRunning = results.slice(0, i + 1).filter(r => r === 0).length / (i + 1);
        const px = histX + (i / results.length) * traceW;
        const py = traceY + traceH - actualRunning * traceH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = '#64748b';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('0%', histX - 25, traceY + traceH);
      ctx.fillText('100%', histX - 35, traceY + 8);
    }
  }, [results, theta, prob0, prob1]);

  // Animation loop
  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsRunning(!isRunning)}
            className={`px-5 py-2 rounded-md text-sm font-medium transition-colors ${
              isRunning
                ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                : 'bg-primary text-primary-foreground hover:bg-primary/90'
            }`}
          >
            {isRunning ? 'Pause' : 'Start Measuring'}
          </button>
          <ActionButton
            onClick={() => {
              const batch: (0 | 1)[] = [];
              for (let i = 0; i < 100; i++) batch.push(Math.random() < prob0 ? 0 : 1);
              setResults((prev) => [...prev, ...batch]);
            }}
            size="default"
          >
            +100
          </ActionButton>
          <ActionButton
            onClick={() => {
              const batch: (0 | 1)[] = [];
              for (let i = 0; i < 1000; i++) batch.push(Math.random() < prob0 ? 0 : 1);
              setResults((prev) => [...prev, ...batch]);
            }}
            size="default"
          >
            +1000
          </ActionButton>
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              P(|0⟩) = {(prob0 * 100).toFixed(1)}%
            </label>
            <RangeInput
              min={0}
              max={Math.PI}
              step={0.01}
              value={theta}
              onChange={(e) => {
                setTheta(Number(e.target.value));
                reset();
              }}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Speed: {speed} per tick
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
      </div>
    </div>
  );
}
