'use client';

import React, { useState, useMemo } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

const STEPS = [
  {
    title: 'Step 1: Define the Generating Function',
    lines: ['F(x) = f₀ + f₁x + f₂x² + f₃x³ + ⋯ = Σ fₙxⁿ'],
    desc: 'Pack all Fibonacci numbers into a single power series.',
  },
  {
    title: 'Step 2: Apply the Recurrence',
    lines: [
      'fₙ = fₙ₋₁ + fₙ₋₂  for n ≥ 2,  f₀ = 0, f₁ = 1',
      'Σ fₙxⁿ = Σ fₙ₋₁xⁿ + Σ fₙ₋₂xⁿ',
      'F(x) − f₀ − f₁x = x·F(x) + x²·F(x)',
      'F(x) − x = x·F(x) + x²·F(x)',
    ],
    desc: 'Multiply both sides of the recurrence by xⁿ and sum.',
  },
  {
    title: 'Step 3: Solve for F(x)',
    lines: [
      'F(x) − x·F(x) − x²·F(x) = x',
      'F(x)(1 − x − x²) = x',
      'F(x) = x / (1 − x − x²)',
    ],
    desc: 'A closed-form rational generating function!',
  },
  {
    title: 'Step 4: Partial Fractions',
    lines: [
      '1 − x − x² = (1 − φx)(1 − ψx)',
      'where φ = (1+√5)/2,  ψ = (1−√5)/2',
      'F(x) = (1/√5)·[1/(1−φx) − 1/(1−ψx)]',
    ],
    desc: 'Factor the denominator using the golden ratio.',
  },
  {
    title: "Step 5: Binet's Formula",
    lines: [
      'Extract [xⁿ]: fₙ = (1/√5)·(φⁿ − ψⁿ)',
      'φ = (1+√5)/2 ≈ 1.618',
      'ψ = (1−√5)/2 ≈ −0.618',
    ],
    desc: 'Each coefficient gives an exact Fibonacci number — always an integer!',
  },
];

function fib(n: number): number {
  if (n <= 0) return 0;
  if (n === 1) return 1;
  let a = 0, b = 1;
  for (let i = 2; i <= n; i++) { [a, b] = [b, a + b]; }
  return b;
}

export function FibonacciGFDemo() {
  const [step, setStep] = useState(0);

  const fibs = useMemo(() => Array.from({ length: 10 }, (_, i) => fib(i)), []);
  const maxFib = Math.max(...fibs, 1);
  const visibleFibs = step >= 4 ? 10 : step >= 2 ? 7 : step >= 1 ? 5 : 3;

  const svgW = 700;
  const stepsStartY = 40;
  const stepH = 100;
  const barAreaY = stepsStartY + (step + 1) * stepH + 20;
  const barH = 120;
  const svgH = barAreaY + barH + 50;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ maxWidth: '100%' }}>
        <rect width={svgW} height={svgH} fill="#0a0a1a" />

        <text x={svgW / 2} y={24} textAnchor="middle" fill="#e2e8f0" fontSize="14" fontFamily="sans-serif" fontWeight="bold">
          Fibonacci Numbers via Generating Functions
        </text>

        {STEPS.slice(0, step + 1).map((s, si) => {
          const y = stepsStartY + si * stepH;
          const isCurrent = si === step;
          return (
            <g key={si}>
              <rect x={20} y={y} width={svgW - 40} height={stepH - 10} rx={6}
                fill={isCurrent ? '#f9731620' : '#1e293b'} stroke={isCurrent ? '#f97316' : '#334155'} strokeWidth={1} />
              <text x={36} y={y + 20} fill={isCurrent ? '#f97316' : '#94a3b8'} fontSize="12" fontWeight="bold" fontFamily="sans-serif">
                {s.title}
              </text>
              {s.lines.map((line, li) => (
                <text key={li} x={50} y={y + 38 + li * 16} fill="#e2e8f0" fontSize="12" fontFamily="monospace">
                  {line}
                </text>
              ))}
              <text x={svgW - 36} y={y + stepH - 20} textAnchor="end" fill="#64748b" fontSize="10" fontFamily="sans-serif">
                {s.desc}
              </text>
            </g>
          );
        })}

        {/* Bar chart */}
        <text x={svgW / 2} y={barAreaY} textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="sans-serif">
          Fibonacci sequence (first {visibleFibs} terms)
        </text>
        {fibs.slice(0, visibleFibs).map((f, i) => {
          const barW = 40;
          const gap = 8;
          const totalW = visibleFibs * (barW + gap) - gap;
          const startX = (svgW - totalW) / 2;
          const x = startX + i * (barW + gap);
          const bh = maxFib > 0 ? (f / maxFib) * (barH - 30) : 0;
          const y = barAreaY + 10 + (barH - 30) - bh;
          return (
            <g key={i}>
              <rect x={x} y={y} width={barW} height={bh} fill="#f97316" rx={2} opacity={0.8} />
              <text x={x + barW / 2} y={y - 4} textAnchor="middle" fill="#f97316" fontSize="11" fontFamily="monospace" fontWeight="bold">
                {f}
              </text>
              <text x={x + barW / 2} y={barAreaY + barH - 6} textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace">
                f({i})
              </text>
            </g>
          );
        })}
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-3">
          <ActionButton
            onClick={() => setStep(Math.max(0, step - 1))}
            size="default"
            disabled={step === 0}
          >
            Previous
          </ActionButton>
          <span className="text-sm text-gray-400">
            Step {step + 1} of {STEPS.length}
          </span>
          <ActionButton
            onClick={() => setStep(Math.min(STEPS.length - 1, step + 1))}
            size="default"
            disabled={step === STEPS.length - 1}
          >
            Next
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Generating functions turn recurrences into algebra. Step through to see how F(x) = x/(1-x-x²) yields Binet&#39;s formula.
        </p>
      </div>
    </div>
  );
}
