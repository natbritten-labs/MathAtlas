'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Step-by-step factoring demo using Shor's algorithm.
 * Walk through each phase: choose a, compute period, extract factors.
 */

type Step = 0 | 1 | 2 | 3 | 4 | 5;

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) { const t = b; b = a % b; a = t; }
  return a;
}

function modPow(base: number, exp: number, mod: number): number {
  let result = 1;
  base = base % mod;
  while (exp > 0) {
    if (exp % 2 === 1) result = (result * base) % mod;
    exp = Math.floor(exp / 2);
    base = (base * base) % mod;
  }
  return result;
}

function findPeriod(a: number, N: number): number {
  for (let r = 1; r < N; r++) {
    if (modPow(a, r, N) === 1) return r;
  }
  return N;
}

interface FactoringResult {
  N: number;
  a: number;
  period: number;
  periodEven: boolean;
  halfPow: number;
  factor1: number;
  factor2: number;
  success: boolean;
}

function tryFactor(N: number, a: number): FactoringResult {
  const period = findPeriod(a, N);
  const periodEven = period % 2 === 0;
  const halfPow = periodEven ? modPow(a, period / 2, N) : 0;
  const factor1 = periodEven ? gcd(halfPow - 1, N) : 1;
  const factor2 = periodEven ? gcd(halfPow + 1, N) : 1;
  const success = periodEven && factor1 > 1 && factor1 < N && factor2 > 1 && factor2 < N;
  return { N, a, period, periodEven, halfPow, factor1, factor2, success };
}

export function FactoringDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [N, setN] = useState(15);
  const [step, setStep] = useState<Step>(0);
  const [chosenA, setChosenA] = useState(7);
  const [result, setResult] = useState<FactoringResult | null>(null);

  const WIDTH = 700;
  const HEIGHT = 400;

  const stepLabels = [
    '1. Choose N to factor',
    '2. Pick random a, check gcd(a,N)',
    '3. Find period r of a^x mod N (quantum!)',
    '4. Check if r is even',
    '5. Compute gcd(a^(r/2)±1, N)',
    '6. Result!',
  ];

  const nextStep = useCallback(() => {
    if (step === 1) {
      setResult(tryFactor(N, chosenA));
    }
    setStep((s) => Math.min(5, s + 1) as Step);
  }, [step, N, chosenA]);

  const reset = useCallback(() => {
    setStep(0);
    setResult(null);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.02;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ---- Step indicator ----
    for (let i = 0; i < 6; i++) {
      const sx = 30 + i * 112;
      const sy = 18;

      ctx.fillStyle = i <= step ? '#22d3ee' : '#1e293b';
      ctx.beginPath();
      ctx.arc(sx, sy, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = i <= step ? '#0a0a1a' : '#475569';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, `${i + 1}`, sx, sy + 3);

      if (i < 5) {
        ctx.strokeStyle = i < step ? '#22d3ee' : '#1e293b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx + 12, sy);
        ctx.lineTo(sx + 100, sy);
        ctx.stroke();
      }
    }

    // ---- Current step ----
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    fillMathText(ctx, stepLabels[step], 30, 55);

    // ---- Step content ----
    const contentY = 80;

    if (step === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      fillMathText(ctx, `N = ${N} (we want to find its prime factors)`, 30, contentY);

      ctx.fillStyle = '#475569';
      ctx.font = '11px monospace';
      fillMathText(ctx, 'Classical factoring is hard — best known: O(exp(n^{1/3}))', 30, contentY + 25);
      ctx.fillText("Shor's reduces factoring to period-finding, which a quantum", 30, contentY + 42);
      ctx.fillText('computer solves efficiently using QFT.', 30, contentY + 59);
    }

    if (step >= 1) {
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px monospace';
      fillMathText(ctx, `a = ${chosenA}`, 30, contentY);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      const g = gcd(chosenA, N);
      if (g > 1) {
        ctx.fillStyle = '#4ade80';
        fillMathText(ctx, `Lucky! gcd(${chosenA}, ${N}) = ${g} — found factor without quantum!`, 30, contentY + 20);
      } else {
        fillMathText(ctx, `gcd(${chosenA}, ${N}) = 1 ✓  (coprime — proceed to quantum part)`, 30, contentY + 20);
      }
    }

    if (step >= 2 && result) {
      const periodY = contentY + 50;
      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('Quantum Period Finding:', 30, periodY);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      fillMathText(ctx, `f(x) = ${chosenA}^x mod ${N}`, 30, periodY + 20);

      // Show sequence
      const seqY = periodY + 40;
      ctx.fillStyle = '#475569';
      ctx.font = '9px monospace';
      ctx.fillText('x:   ', 30, seqY);
      ctx.fillText('f(x):', 30, seqY + 14);

      for (let x = 0; x < Math.min(12, result.period * 2 + 2); x++) {
        const val = modPow(chosenA, x, N);
        const isRepeat = x >= result.period;

        ctx.fillStyle = '#64748b';
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';
        fillMathText(ctx, `${x}`, 80 + x * 35, seqY);

        const hue = ((x % result.period) / result.period) * 360;
        ctx.fillStyle = isRepeat ? `hsl(${hue}, 50%, 40%)` : `hsl(${hue}, 70%, 60%)`;
        ctx.font = 'bold 10px monospace';
        fillMathText(ctx, `${val}`, 80 + x * 35, seqY + 14);
      }
      ctx.textAlign = 'left';

      ctx.fillStyle = '#22d3ee';
      ctx.font = 'bold 12px monospace';
      fillMathText(ctx, `→ Period r = ${result.period}`, 30, seqY + 38);
    }

    if (step >= 3 && result) {
      const checkY = contentY + 150;
      if (result.periodEven) {
        ctx.fillStyle = '#4ade80';
        ctx.font = '11px monospace';
        fillMathText(ctx, `r = ${result.period} is even ✓`, 30, checkY);
      } else {
        ctx.fillStyle = '#f87171';
        ctx.font = '11px monospace';
        fillMathText(ctx, `r = ${result.period} is odd ✗ — need to try different a`, 30, checkY);
      }
    }

    if (step >= 4 && result && result.periodEven) {
      const compY = contentY + 175;
      ctx.fillStyle = '#a78bfa';
      ctx.font = '11px monospace';
      fillMathText(ctx, `${chosenA}^(r/2) mod ${N} = ${chosenA}^${result.period / 2} mod ${N} = ${result.halfPow}`, 30, compY);

      ctx.fillStyle = '#94a3b8';
      fillMathText(ctx, `gcd(${result.halfPow} - 1, ${N}) = gcd(${result.halfPow - 1}, ${N}) = ${result.factor1}`, 30, compY + 20);
      fillMathText(ctx, `gcd(${result.halfPow} + 1, ${N}) = gcd(${result.halfPow + 1}, ${N}) = ${result.factor2}`, 30, compY + 38);
    }

    if (step >= 5 && result) {
      const resY = contentY + 240;
      if (result.success) {
        const pulse = Math.sin(t * 3) * 0.2 + 0.8;
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 18px monospace';
        fillMathText(ctx, `✓ ${N} = ${result.factor1} × ${result.factor2}`, 30, resY);
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#4ade80';
        ctx.font = '11px monospace';
        ctx.fillText('Factored successfully using quantum period-finding!', 30, resY + 25);
      } else if (!result.periodEven) {
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 14px monospace';
        ctx.fillText('Period is odd — retry with different a', 30, resY);
      } else {
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 14px monospace';
        ctx.fillText('Trivial factors — retry with different a', 30, resY);
      }
    }

    // ---- Algorithm overview (right side) ----
    const overY = 80;
    const overX = 430;

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(overX - 10, overY - 10, 260, 295);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(overX - 10, overY - 10, 260, 295);

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText("Shor's Algorithm Steps:", overX, overY + 5);

    const steps = [
      { text: '1. Choose N to factor', done: step >= 0 },
      { text: '2. Pick random a < N', done: step >= 1 },
      { text: '3. If gcd(a,N)>1: done!', done: step >= 1 },
      { text: '4. Find period r of a^x mod N', done: step >= 2 },
      { text: '   (uses QFT — quantum speedup!)', done: step >= 2 },
      { text: '5. If r is odd: go to step 2', done: step >= 3 },
      { text: '6. Compute a^(r/2) mod N', done: step >= 4 },
      { text: '7. factors = gcd(a^(r/2)±1, N)', done: step >= 4 },
      { text: '8. If trivial: go to step 2', done: step >= 5 },
      { text: '9. Output factors!', done: step >= 5 && result?.success },
    ];

    steps.forEach((s, i) => {
      const active = (
        (i <= 0 && step === 0) ||
        (i <= 2 && step === 1) ||
        (i <= 4 && step === 2) ||
        (i === 5 && step === 3) ||
        (i <= 7 && step === 4) ||
        (i <= 9 && step === 5)
      );

      ctx.fillStyle = active ? '#22d3ee' : s.done ? '#475569' : '#1e293b55';
      ctx.font = active ? 'bold 9px monospace' : '9px monospace';
      fillMathText(ctx, s.text, overX, overY + 22 + i * 25);

      if (active) {
        ctx.fillStyle = '#22d3ee';
        ctx.fillText('◄', overX + 230, overY + 22 + i * 25);
      }
    });
  }, [N, step, chosenA, result, stepLabels]);

  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  // Get valid a values
  const validAs: number[] = [];
  for (let x = 2; x < N; x++) {
    if (gcd(x, N) === 1) validAs.push(x);
  }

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
          {[15, 21, 35, 33, 55, 77].map((n) => (
            <ToggleButton
              pressed={N === n}
              onPressedChange={() => { setN(n); reset(); setChosenA(2); }}
              key={n}
              className="font-mono"
            >
              {n}
            </ToggleButton>
          ))}

          <span className="text-sm text-muted-foreground ml-2">a:</span>
          <select
            value={chosenA}
            onChange={(e) => { setChosenA(Number(e.target.value)); reset(); }}
            className="px-2 py-1 rounded text-xs font-mono bg-secondary text-foreground/80 border border-border"
          >
            {validAs.slice(0, 12).map((av) => (
              <option key={av} value={av}>{av}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
          <ActionButton primary size="default" onClick={nextStep} disabled={step >= 5}>
            Next Step →
          </ActionButton>
          <span className="text-sm font-mono text-gray-500 ml-auto">
            Step {step + 1} / 6
          </span>
        </div>
      </div>
    </div>
  );
}
