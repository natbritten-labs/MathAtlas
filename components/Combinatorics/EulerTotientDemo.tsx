'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

function primeFactors(n: number): number[] {
  const factors: number[] = [];
  let x = n;
  for (let p = 2; p * p <= x; p++) {
    if (x % p === 0) {
      factors.push(p);
      while (x % p === 0) x /= p;
    }
  }
  if (x > 1) factors.push(x);
  return factors;
}

function gcd(a: number, b: number): number {
  while (b) { [a, b] = [b, a % b]; }
  return a;
}

function eulerTotient(n: number): number {
  let result = n;
  for (const p of primeFactors(n)) {
    result = result / p * (p - 1);
  }
  return result;
}

export function EulerTotientDemo() {
  const [n, setN] = useState(12);
  const [step, setStep] = useState(-1); // -1 = show all coprime, 0..k = sieving step

  const factors = useMemo(() => primeFactors(n), [n]);
  const phi = useMemo(() => eulerTotient(n), [n]);
  const numbers = useMemo(() => Array.from({ length: n }, (_, i) => i + 1), [n]);

  // For each step, compute which numbers are sieved out
  const sieveState = useMemo(() => {
    const states: Map<number, 'coprime' | 'sieved'>[] = [];
    // We use I-E approach: step i crosses out multiples of factors[i]
    // But to show I-E corrections, we track cumulative state
    for (let s = 0; s <= factors.length; s++) {
      const map = new Map<number, 'coprime' | 'sieved'>();
      const activePrimes = factors.slice(0, s);
      for (const num of numbers) {
        const divisibleByAny = activePrimes.some(p => num % p === 0);
        map.set(num, divisibleByAny ? 'sieved' : 'coprime');
      }
      states.push(map);
    }
    return states;
  }, [n, factors, numbers]);

  const activeState = step < 0 ? sieveState[sieveState.length - 1] : sieveState[Math.min(step + 1, sieveState.length - 1)];

  const handleStep = useCallback((s: number) => {
    setStep(s);
  }, []);

  const cols = Math.min(10, Math.ceil(Math.sqrt(n * 1.5)));
  const cellSize = Math.min(40, 380 / cols);
  const rows = Math.ceil(n / cols);
  const svgW = cols * cellSize + 20;
  const svgH = rows * cellSize + 20;

  // Build formula string
  const formulaParts = factors.map(p => `(1 - 1/${p})`).join(' × ');
  const formulaVal = factors.map(p => `${p - 1}/${p}`).join(' × ');

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="bg-[#0a0a1a] p-4 flex flex-col items-center min-h-[300px]">
        <div className="flex items-center justify-between w-full max-w-lg mb-3">
          <span className="text-sm text-gray-300">
            Numbers 1 to <span className="font-bold text-orange-400">{n}</span>
          </span>
          <span className="text-sm font-mono text-orange-400">
            phi({n}) = {phi}
          </span>
        </div>

        <svg width={svgW} height={svgH} style={{ maxWidth: '100%' }}>
          {numbers.map((num, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const x = 10 + col * cellSize;
            const y = 10 + row * cellSize;
            const state = activeState?.get(num) || 'coprime';
            const isCoprime = gcd(num, n) === 1;
            const showAsCoprime = state === 'coprime';

            // When at a specific step, highlight multiples of the current prime
            const currentPrime = step >= 0 && step < factors.length ? factors[step] : null;
            const isCurrentTarget = currentPrime !== null && num % currentPrime === 0;

            let fillColor = '#1e293b';
            let textColor = '#6b7280';

            if (step < 0) {
              // Final state
              if (isCoprime && num <= n) {
                fillColor = '#f97316';
                textColor = '#fff';
              } else {
                fillColor = '#1e293b';
                textColor = '#4b5563';
              }
            } else {
              if (isCurrentTarget) {
                fillColor = '#ef4444';
                textColor = '#fff';
              } else if (!showAsCoprime) {
                fillColor = '#374151';
                textColor = '#6b7280';
              } else {
                fillColor = '#f9731680';
                textColor = '#fdba74';
              }
            }

            return (
              <g key={num}>
                <rect
                  x={x + 1} y={y + 1}
                  width={cellSize - 3} height={cellSize - 3}
                  rx={4}
                  fill={fillColor}
                />
                {state === 'sieved' && step >= 0 && !isCurrentTarget && (
                  <line
                    x1={x + 4} y1={y + 4}
                    x2={x + cellSize - 5} y2={y + cellSize - 5}
                    stroke="#6b7280" strokeWidth={1.5} opacity={0.5}
                  />
                )}
                <text
                  x={x + cellSize / 2 - 0.5}
                  y={y + cellSize / 2 + 1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={textColor}
                  fontSize={cellSize > 30 ? 14 : 11}
                  fontWeight={showAsCoprime ? 'bold' : 'normal'}
                >
                  {num}
                </text>
              </g>
            );
          })}
        </svg>

        <div className="mt-3 text-center">
          <p className="text-xs font-mono text-gray-400">
            phi({n}) = {n} × {formulaParts} = {n} × {formulaVal} = {phi}
          </p>
          {factors.length > 0 && (
            <p className="text-xs text-gray-500 mt-1">
              Prime factors of {n}: {factors.join(', ')}
            </p>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-4 items-center">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            n:
            <RangeInput
              min={2}
              max={30}
              value={n}
              onChange={e => { setN(Number(e.target.value)); setStep(-1); }}
              className="w-32"
            />
            <span className="font-mono font-bold text-orange-500 w-6">{n}</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-sm text-foreground/80">Sieve steps:</span>
          <ToggleButton pressed={step === -1} onPressedChange={() => handleStep(-1)}>
            Result
          </ToggleButton>
          {factors.map((p, i) => (
            <ToggleButton
              pressed={step === i}
              onPressedChange={() => handleStep(i)}
              tone="rose"
              key={p}
            >
              Cross out ×{p}
            </ToggleButton>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">
          <strong>Euler&apos;s totient</strong> phi({n}) counts integers from 1 to {n} coprime to {n}.
          Using inclusion-exclusion on prime factor multiples: phi({n}) = {n} × {formulaParts} = {phi}.
          Orange cells are coprime to {n}; red cells are being sieved in the current step.
        </p>
      </div>
    </div>
  );
}
