'use client';

import React, { useState, useMemo } from 'react';
import { legendreSymbol } from '@/lib/number-theory/quadratic-residues';
import { modPow } from '@/lib/number-theory/modular';
import { MathText } from '@/components/shared/MathText';

const PRIMES = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];

export function LegendreSymbolCalculator() {
  const [a, setA] = useState(5);
  const [p, setP] = useState(13);

  const result = useMemo(() => legendreSymbol(a, p), [a, p]);
  const eulerCriterion = useMemo(() => modPow(((a % p) + p) % p, (p - 1) / 2, p), [a, p]);

  const steps = useMemo(() => {
    const aMod = ((a % p) + p) % p;
    const exp = (p - 1) / 2;
    return [
      { label: 'Input', value: `a = ${a}, p = ${p}` },
      { label: 'Reduce a mod p', value: `${a} mod ${p} = ${aMod}` },
      { label: 'Euler\'s criterion exponent', value: `(p-1)/2 = ${exp}` },
      { label: 'Compute', value: `${aMod}^${exp} mod ${p} = ${eulerCriterion}` },
      {
        label: 'Interpret',
        value: eulerCriterion === 1
          ? `${eulerCriterion} ≡ 1 → QR (Legendre symbol = 1)`
          : eulerCriterion === p - 1
          ? `${eulerCriterion} ≡ -1 → NR (Legendre symbol = -1)`
          : `${eulerCriterion} ≡ 0 → p | a (Legendre symbol = 0)`,
      },
    ];
  }, [a, p, eulerCriterion]);

  // Batch computation for full table
  const batchResults = useMemo(() => {
    const results: Array<{ a: number; symbol: number }> = [];
    for (let i = 1; i < p; i++) {
      results.push({ a: i, symbol: legendreSymbol(i, p) });
    }
    return results;
  }, [p]);

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-end">
        <label className="space-y-1">
          <span className="text-sm font-medium text-foreground/80">a</span>
          <input
            type="number"
            min={1}
            max={1000}
            value={a}
            onChange={(e) => setA(Number(e.target.value) || 1)}
            className="block w-20 px-3 py-2 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground"
          />
        </label>
        <label className="space-y-1">
          <span className="text-sm font-medium text-foreground/80">p (prime)</span>
          <select
            value={p}
            onChange={(e) => setP(Number(e.target.value))}
            className="block px-3 py-2 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground"
          >
            {PRIMES.map(pr => <option key={pr} value={pr}>{pr}</option>)}
          </select>
        </label>
        <div className={`px-4 py-2 rounded-lg text-lg font-bold ${
          result === 1
            ? 'bg-primary/10 text-module'
            : result === -1
            ? 'bg-gray-200 dark:bg-gray-600 text-foreground/80'
            : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
        }`}>
          ({a}/{p}) = {result}
        </div>
      </div>

      {/* Step-by-step */}
      <div className="space-y-1.5">
        {steps.map((step, i) => (
          <div key={i} className="flex gap-3 text-sm">
            <span className="text-muted-foreground w-40 flex-shrink-0"><MathText>{step.label}</MathText>:</span>
            <span className="font-mono text-foreground/80"><MathText>{step.value}</MathText></span>
          </div>
        ))}
      </div>

      {/* Full table */}
      <div>
        <div className="text-xs font-medium text-muted-foreground mb-1">All Legendre symbols mod {p}:</div>
        <div className="flex flex-wrap gap-0.5">
          {batchResults.map(({ a: val, symbol }) => (
            <div
              key={val}
              className={`w-6 h-6 flex items-center justify-center text-[9px] font-mono rounded cursor-default ${
                symbol === 1
                  ? 'bg-primary/10 text-module'
                  : 'bg-secondary text-gray-500 dark:text-gray-500'
              } ${val === ((a % p + p) % p) ? 'ring-2 ring-amber-400' : ''}`}
              title={`(${val}/${p}) = ${symbol}`}
            >
              {val}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
