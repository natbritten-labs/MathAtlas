'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Period Finding visualizer.
 * Shows the core of Shor's algorithm: finding the period of f(x) = a^x mod N.
 * Visualizes the periodic structure and how QFT detects it.
 */

export function PeriodFinding() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [N, setN] = useState(15);
  const [a, setA] = useState(7);

  const WIDTH = 700;
  const HEIGHT = 420;

  // Compute f(x) = a^x mod N for x = 0..maxX
  const computeSequence = useCallback((): { values: number[]; period: number } => {
    const maxX = 32;
    const values: number[] = [];
    let val = 1;
    for (let x = 0; x < maxX; x++) {
      values.push(val);
      val = (val * a) % N;
    }

    // Find period
    let period = 1;
    for (let r = 1; r < maxX; r++) {
      if (values[r] === values[0]) {
        period = r;
        break;
      }
    }

    return { values, period };
  }, [N, a]);

  // Valid choices of a for each N (gcd(a,N)=1, a>1)
  const getValidAs = useCallback((): number[] => {
    const result: number[] = [];
    for (let x = 2; x < N; x++) {
      let gcd = x;
      let b = N;
      while (b) { const t = b; b = gcd % b; gcd = t; }
      if (gcd === 1) result.push(x);
    }
    return result;
  }, [N]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.02;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const { values, period } = computeSequence();

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    fillMathText(ctx, 'Period Finding: f(x) = a^x mod N', 30, 25);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    fillMathText(ctx, `a = ${a}, N = ${N} → f(x) = ${a}^x mod ${N} → period r = ${period}`, 30, 45);

    // ---- Sequence table ----
    const tableY = 60;
    const showX = Math.min(20, values.length);
    const cellW = Math.min(30, (WIDTH - 80) / showX);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';

    // x row
    ctx.fillStyle = '#475569';
    ctx.fillText('x:', 25, tableY + 12);
    for (let x = 0; x < showX; x++) {
      ctx.fillStyle = '#475569';
      ctx.fillText(`${x}`, 50 + x * cellW, tableY + 12);
    }

    // f(x) row
    ctx.fillStyle = '#475569';
    ctx.fillText('f:', 25, tableY + 30);
    for (let x = 0; x < showX; x++) {
      const cyclePos = x % period;
      const hue = (cyclePos / period) * 360;
      ctx.fillStyle = `hsl(${hue}, 70%, 60%)`;
      ctx.font = 'bold 10px monospace';
      ctx.fillText(`${values[x]}`, 50 + x * cellW, tableY + 30);
    }

    // Period brackets
    for (let start = 0; start + period <= showX; start += period) {
      const x1 = 50 + start * cellW - cellW / 2 + 2;
      const x2 = 50 + (start + period - 1) * cellW + cellW / 2 - 2;
      const hue = (start / period) % 2 === 0 ? 190 : 35;

      ctx.strokeStyle = `hsl(${hue}, 70%, 50%)`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x1, tableY + 36);
      ctx.lineTo(x1, tableY + 42);
      ctx.lineTo(x2, tableY + 42);
      ctx.lineTo(x2, tableY + 36);
      ctx.stroke();

      ctx.fillStyle = `hsl(${hue}, 70%, 60%)`;
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`r=${period}`, (x1 + x2) / 2, tableY + 52);
    }

    // ---- Bar chart of f(x) ----
    const chartY = tableY + 65;
    const chartH = 100;
    const barMaxH = chartH - 10;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('f(x) values — notice the repeating pattern:', 30, chartY);

    for (let x = 0; x < showX; x++) {
      const bx = 50 + x * cellW;
      const bw = cellW - 4;
      const h = (values[x] / (N - 1)) * barMaxH;
      const cyclePos = x % period;
      const hue = (cyclePos / period) * 360;

      ctx.fillStyle = `hsla(${hue}, 70%, 50%, 0.5)`;
      ctx.fillRect(bx - bw / 2, chartY + 15 + chartH - h, bw, h);
      ctx.strokeStyle = `hsl(${hue}, 70%, 60%)`;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - bw / 2, chartY + 15 + chartH - h, bw, h);
    }

    // ---- QFT perspective ----
    const qftY = chartY + chartH + 30;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('QFT detects periodicity → peaks at multiples of N/r:', 30, qftY);

    // Simulated QFT output: peaks at k·(Q/r) where Q is the register size
    const Q = 32; // register size for visualization
    const qftBarW = (WIDTH - 80) / Q;
    const qftH = 70;

    for (let k = 0; k < Q; k++) {
      const bx = 40 + k * qftBarW;
      const bw = qftBarW - 1;

      // QFT probability: peaks when k ≈ j·Q/r
      let prob = 0;
      for (let j = 0; j < period; j++) {
        const peak = (j * Q) / period;
        const delta = Math.abs(k - peak);
        if (delta < 0.5 || Math.abs(delta - Q) < 0.5) {
          prob = 1 / period;
        }
      }

      const h = prob * qftH * period;
      const isPeak = prob > 0.01;

      if (isPeak) {
        const pulse = Math.sin(t * 3 + k) * 0.2 + 0.8;
        ctx.fillStyle = `rgba(34, 211, 238, ${pulse})`;
      } else {
        ctx.fillStyle = '#818cf811';
      }
      ctx.fillRect(bx, qftY + 15 + qftH - h, bw, h);

      if (isPeak) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, qftY + 15 + qftH - h, bw, h);

        ctx.fillStyle = '#22d3ee';
        ctx.font = '7px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${k}`, bx + bw / 2, qftY + 15 + qftH + 10);
      }
    }

    // Zero line
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, qftY + 15 + qftH);
    ctx.lineTo(WIDTH - 40, qftY + 15 + qftH);
    ctx.stroke();

    // Peak spacing annotation
    const peakSpacing = Q / period;
    ctx.fillStyle = '#22d3ee';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`Peak spacing = Q/r = ${Q}/${period} = ${peakSpacing.toFixed(1)}`, WIDTH - 30, qftY + 10);

    // ---- How this gives the factors ----
    const factY = qftY + qftH + 35;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('From period to factors:', 30, factY);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px monospace';
    ctx.fillText(`r = ${period}`, 30, factY + 18);

    if (period % 2 === 0) {
      const half = Math.pow(a, period / 2) % N;
      const factor1 = gcd(half - 1, N);
      const factor2 = gcd(half + 1, N);

      fillMathText(ctx, `${a}^(r/2) = ${a}^${period / 2} mod ${N} = ${half}`, 30, factY + 36);
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 12px monospace';

      if (factor1 > 1 && factor1 < N && factor2 > 1 && factor2 < N) {
        ctx.fillText(`gcd(${half}-1, ${N}) = ${factor1}    gcd(${half}+1, ${N}) = ${factor2}`, 30, factY + 56);
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 13px monospace';
        ctx.fillText(`✓ ${N} = ${factor1} × ${factor2}`, 30, factY + 78);
      } else {
        ctx.fillStyle = '#f59e0b';
        ctx.fillText(`gcd gives ${factor1} and ${factor2} — try different a`, 30, factY + 56);
      }
    } else {
      ctx.fillStyle = '#f59e0b';
      ctx.fillText('r is odd — need to try different a', 30, factY + 36);
    }
  }, [N, a, computeSequence]);

  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  const validAs = getValidAs();

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">N:</span>
          {[15, 21, 35, 33, 55].map((n) => (
            <ToggleButton
              pressed={N === n}
              onPressedChange={() => { setN(n); setA(2); }}
              key={n}
              className="font-mono"
            >
              {n}
            </ToggleButton>
          ))}

          <span className="text-sm text-muted-foreground ml-4">a:</span>
          {validAs.slice(0, 8).map((av) => (
            <ToggleButton
              pressed={a === av}
              onPressedChange={() => setA(av)}
              tone="amber"
              key={av}
              className="font-mono"
            >
              {av}
            </ToggleButton>
          ))}
        </div>
      </div>
    </div>
  );
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) { const t = b; b = a % b; a = t; }
  return a;
}
