'use client';

import React, { useState, useMemo } from 'react';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { RangeInput } from '@/components/shared/DemoControls';

export function BertrandsPostulateDemo() {
  const [n, setN] = useState(10);

  const primeSet = useMemo(() => new Set(sieveOfEratosthenes(n * 2 + 10)), [n]);

  const primesInRange = useMemo(() => {
    const result: number[] = [];
    for (let k = n + 1; k < 2 * n; k++) {
      if (primeSet.has(k)) result.push(k);
    }
    return result;
  }, [n, primeSet]);

  const displayRange = useMemo(() => {
    const nums: Array<{ value: number; isPrime: boolean; inRange: boolean }> = [];
    const start = Math.max(1, n - 5);
    const end = 2 * n + 5;
    for (let k = start; k <= end; k++) {
      nums.push({
        value: k,
        isPrime: primeSet.has(k),
        inRange: k > n && k < 2 * n,
      });
    }
    return nums;
  }, [n, primeSet]);

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-6">
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium text-foreground/80">
          n = {n}
        </label>
        <RangeInput
          min={2}
          max={200}
          value={n}
          onChange={(e) => setN(Number(e.target.value))}
          className="flex-1 max-w-sm"
        />
      </div>

      {/* Number line */}
      <div className="overflow-x-auto">
        <div className="flex items-end gap-0.5 min-w-0 pb-2">
          {displayRange.map(({ value, isPrime, inRange }) => (
            <div key={value} className="flex flex-col items-center" style={{ minWidth: n <= 50 ? 28 : 16 }}>
              <div
                className={`
                  rounded text-xs font-mono flex items-center justify-center
                  ${n <= 50 ? 'w-7 h-7' : 'w-4 h-4 text-[8px]'}
                  ${inRange && isPrime
                    ? 'bg-primary text-primary-foreground font-bold'
                    : inRange
                    ? 'bg-primary/10 text-amber-800 dark:text-amber-300'
                    : isPrime
                    ? 'bg-gray-200 dark:bg-gray-600 text-foreground/80'
                    : 'bg-gray-50 dark:bg-gray-700/50 text-muted-foreground'}
                `}
              >
                {n <= 50 ? value : ''}
              </div>
              {value === n && (
                <div className="text-[9px] text-muted-foreground mt-1 font-bold">n</div>
              )}
              {value === 2 * n && (
                <div className="text-[9px] text-muted-foreground mt-1 font-bold">2n</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Bracket annotation */}
      <div className="flex items-center justify-center gap-2">
        <div className="px-3 py-2 bg-primary/10 rounded-lg text-center">
          <div className="text-lg font-bold text-module">
            {primesInRange.length} prime{primesInRange.length !== 1 ? 's' : ''} in ({n}, {2 * n})
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            {primesInRange.length > 0 ? (
              <span className="font-mono">{primesInRange.join(', ')}</span>
            ) : (
              <span>None found</span>
            )}
          </div>
        </div>
      </div>

      <div className="text-xs text-muted-foreground text-center">
        <strong>Bertrand&apos;s Postulate:</strong> For every n &gt; 1, there exists a prime p with n &lt; p &lt; 2n.
        Proved by Chebyshev (1850) and later by Erdős (1932) with an elementary proof.
      </div>
    </div>
  );
}
