'use client';

import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function comb(n: number, k: number): number {
  if (k > n || k < 0) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1);
  return Math.round(r);
}

function subfactorial(n: number): number {
  if (n === 0) return 1;
  if (n === 1) return 0;
  let sum = 0;
  for (let k = 0; k <= n; k++) {
    sum += (k % 2 === 0 ? 1 : -1) * factorial(n) / factorial(k);
  }
  return Math.round(sum);
}

interface Step {
  label: string;
  delta: number;
  sign: '+' | '-';
  k: number;
  runningTotal: number;
}

function buildSteps(n: number): Step[] {
  const steps: Step[] = [];
  let running = 0;
  for (let k = 0; k <= n; k++) {
    const sign: '+' | '-' = k % 2 === 0 ? '+' : '-';
    const term = comb(n, k) * factorial(n - k);
    const delta = sign === '+' ? term : -term;
    running += delta;
    const label = k === 0
      ? `${n}! = ${factorial(n)}`
      : `${sign === '-' ? '-' : '+'}C(${n},${k})·${n - k}! = ${sign === '-' ? '-' : '+'}${term}`;
    steps.push({ label, delta, sign, k, runningTotal: running });
  }
  return steps;
}

export function DerangementsIEDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [n, setN] = useState(4);
  const [currentStep, setCurrentStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const W = 700;
  const H = 400;

  const steps = useMemo(() => buildSteps(n), [n]);
  const visibleSteps = steps.slice(0, currentStep + 1);
  const maxVal = useMemo(() => Math.max(...steps.map(s => Math.abs(s.runningTotal)), factorial(n)), [steps, n]);

  // Auto-play
  useEffect(() => {
    if (!autoPlay) return;
    if (currentStep >= steps.length - 1) { setAutoPlay(false); return; }
    const timer = setTimeout(() => setCurrentStep(s => s + 1), 800);
    return () => clearTimeout(timer);
  }, [autoPlay, currentStep, steps.length]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Title
    ctx.fillStyle = '#e5e7eb';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Derangements of ${n} elements via Inclusion-Exclusion`, W / 2, 22);

    // Bar chart area
    const chartLeft = 60;
    const chartRight = W - 30;
    const chartTop = 50;
    const chartBottom = H - 120;
    const chartW = chartRight - chartLeft;
    const chartH = chartBottom - chartTop;
    const barW = Math.min(50, chartW / (steps.length + 1));

    // Axis
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(chartLeft, chartBottom);
    ctx.lineTo(chartRight, chartBottom);
    ctx.stroke();

    // Zero line
    const zeroY = chartTop + chartH * 0.3;
    ctx.strokeStyle = '#374151';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(chartLeft, zeroY);
    ctx.lineTo(chartRight, zeroY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('0', chartLeft - 5, zeroY + 4);

    // Draw bars for running total at each step
    const scale = (chartH * 0.65) / (maxVal || 1);
    for (let i = 0; i < visibleSteps.length; i++) {
      const s = visibleSteps[i];
      const x = chartLeft + (i + 0.5) * (chartW / (steps.length + 1)) - barW / 2;
      const barH = Math.abs(s.runningTotal) * scale;
      const y = s.runningTotal >= 0 ? zeroY - barH : zeroY;

      const isCurrent = i === currentStep;
      ctx.fillStyle = isCurrent ? '#f97316' : (s.sign === '+' ? '#fb923c80' : '#ef444480');
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, 3);
      ctx.fill();

      // Step label
      ctx.fillStyle = isCurrent ? '#f97316' : '#9ca3af';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`k=${s.k}`, x + barW / 2, chartBottom + 14);

      // Value on bar
      ctx.fillStyle = '#e5e7eb';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(String(s.runningTotal), x + barW / 2, (s.runningTotal >= 0 ? y - 5 : y + barH + 13));
    }

    // Current step detail
    const cur = visibleSteps[currentStep];
    if (cur) {
      const detailY = H - 100;
      ctx.fillStyle = '#e5e7eb';
      ctx.font = '13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Step ${currentStep}: ${cur.label}`, W / 2, detailY);

      ctx.fillStyle = '#f97316';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`Running total = ${cur.runningTotal}`, W / 2, detailY + 22);
    }

    // Formula
    ctx.fillStyle = '#9ca3af';
    ctx.font = '12px monospace';
    ctx.textAlign = 'center';
    const dn = subfactorial(n);
    fillMathText(ctx, `!${n} = Σ(-1)^k · C(${n},k) · (${n}-k)! = ${dn}`, W / 2, H - 45);

    // Fixed positions indicator
    const posY = H - 22;
    const posW = 28;
    const posStart = W / 2 - (n * posW) / 2;
    ctx.font = '11px sans-serif';
    for (let i = 0; i < n; i++) {
      const px = posStart + i * posW;
      const isFixed = currentStep > 0 && i < steps[currentStep]?.k;
      ctx.fillStyle = isFixed ? '#ef4444' : '#1e293b';
      ctx.beginPath();
      ctx.roundRect(px, posY, posW - 3, 18, 3);
      ctx.fill();
      ctx.fillStyle = isFixed ? '#fff' : '#6b7280';
      ctx.textAlign = 'center';
      ctx.fillText(`${i + 1}`, px + (posW - 3) / 2, posY + 13);
    }
  }, [n, currentStep, visibleSteps, steps, maxVal]);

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
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full" />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-4 items-center">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            n:
            <RangeInput
              min={2}
              max={7}
              value={n}
              onChange={e => { setN(Number(e.target.value)); setCurrentStep(0); setAutoPlay(false); }}
              className="w-28"
            />
            <span className="font-mono font-bold text-orange-500 w-4">{n}</span>
          </label>
          <ActionButton
            onClick={() => setCurrentStep(s => Math.max(0, s - 1))}
            disabled={currentStep === 0}
          >
            Prev
          </ActionButton>
          <ActionButton
            primary
            size="default"
            onClick={() => setCurrentStep(s => Math.min(steps.length - 1, s + 1))}
            disabled={currentStep >= steps.length - 1}
          >
            Next Step
          </ActionButton>
          <ActionButton onClick={() => { setCurrentStep(0); setAutoPlay(true); }} size="default">
            Auto-play
          </ActionButton>
          <span className="text-xs text-gray-500">
            Step {currentStep + 1}/{steps.length} | !{n} = {subfactorial(n)}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          A <strong>derangement</strong> is a permutation with no fixed points.
          Start with {n}!, subtract perms fixing 1 position, add back those fixing 2, and so on.
          The alternating sum gives !{n} = {subfactorial(n)}.
        </p>
      </div>
    </div>
  );
}
