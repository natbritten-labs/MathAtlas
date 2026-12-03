'use client';

import React, { useState, useMemo } from 'react';
import { eulerTotient } from '@/lib/number-theory/arithmetic-functions';
import { primeFactorization } from '@/lib/number-theory/primes';
import { gcd } from '@/lib/number-theory/divisibility';
import { RangeInput } from '@/components/shared/DemoControls';

export function EulerTotientExplorer() {
  const [n, setN] = useState(12);

  const phi = useMemo(() => eulerTotient(n), [n]);
  const factors = useMemo(() => primeFactorization(n), [n]);
  const coprimes = useMemo(() => {
    const result: boolean[] = [];
    for (let k = 1; k <= n; k++) {
      result.push(gcd(k, n) === 1);
    }
    return result;
  }, [n]);

  const cx = 150;
  const cy = 150;
  const radius = 120;

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-6">
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium text-foreground/80">
          n = {n}
        </label>
        <RangeInput
          min={2}
          max={60}
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          className="flex-1 max-w-xs"
        />
      </div>

      {/* Circle visualization */}
      <div className="flex justify-center">
        <svg viewBox="0 0 300 300" className="w-full max-w-sm">
          <circle cx={cx} cy={cy} r={radius} fill="none" stroke="currentColor" opacity={0.1} strokeWidth={1} />
          {Array.from({ length: n }, (_, i) => {
            const angle = (2 * Math.PI * i) / n - Math.PI / 2;
            const x = cx + radius * Math.cos(angle);
            const y = cy + radius * Math.sin(angle);
            const isCoprime = coprimes[i];
            const labelR = radius + 16;
            const lx = cx + labelR * Math.cos(angle);
            const ly = cy + labelR * Math.sin(angle);
            return (
              <g key={i}>
                <circle
                  cx={x}
                  cy={y}
                  r={n <= 30 ? 8 : 5}
                  className={isCoprime
                    ? 'fill-amber-500 dark:fill-amber-400'
                    : 'fill-gray-200 dark:fill-gray-600'}
                />
                {n <= 30 && (
                  <text
                    x={lx}
                    y={ly}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={`text-[9px] ${isCoprime ? 'fill-amber-700 dark:fill-amber-300 font-bold' : 'fill-gray-400 dark:fill-gray-500'}`}
                  >
                    {i + 1}
                  </text>
                )}
              </g>
            );
          })}
          <text x={cx} y={cy - 10} textAnchor="middle" className="fill-gray-900 dark:fill-white text-lg font-bold">
            φ({n}) = {phi}
          </text>
          <text x={cx} y={cy + 14} textAnchor="middle" className="fill-gray-500 dark:fill-gray-400 text-[11px]">
            {phi} of {n} integers are coprime
          </text>
        </svg>
      </div>

      {/* Formula */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 font-mono text-sm text-center">
        <div className="text-foreground">
          φ({n}) = {n}
          {factors.factors.map(({ prime }) => (
            <span key={prime}> × (1 - 1/{prime})</span>
          ))}
          {' '}= {phi}
        </div>
        <div className="text-muted-foreground text-xs mt-2">
          {n} ={' '}
          {factors.factors.map(({ prime, exponent }, i) => (
            <span key={prime}>
              {i > 0 && ' × '}
              {prime}{exponent > 1 ? <sup>{exponent}</sup> : null}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
