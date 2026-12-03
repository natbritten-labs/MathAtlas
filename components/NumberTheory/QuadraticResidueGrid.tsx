'use client';

import React, { useState, useMemo } from 'react';
import { modPow } from '@/lib/number-theory/modular';
import { quadraticResidues } from '@/lib/number-theory/quadratic-residues';

const PRIMES = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];

export function QuadraticResidueGrid() {
  const [p, setP] = useState(13);

  const qrSet = useMemo(() => new Set(quadraticResidues(p)), [p]);

  const squareMap = useMemo(() => {
    const map: Record<number, number> = {};
    for (let a = 1; a < p; a++) {
      map[a] = modPow(a, 2, p);
    }
    return map;
  }, [p]);

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex items-center gap-4">
        <label className="text-sm font-medium text-foreground/80">Prime p</label>
        <select
          value={p}
          onChange={(e) => setP(Number(e.target.value))}
          className="px-3 py-1.5 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground"
        >
          {PRIMES.map(pr => <option key={pr} value={pr}>{pr}</option>)}
        </select>
        <span className="text-sm text-muted-foreground">
          {qrSet.size} QRs, {p - 1 - qrSet.size} NRs
        </span>
      </div>

      {/* Squaring map */}
      <div className="overflow-x-auto">
        <div className="inline-flex gap-0.5">
          {Array.from({ length: p - 1 }, (_, i) => i + 1).map(a => (
            <div key={a} className="flex flex-col items-center" style={{ minWidth: p <= 23 ? 32 : 20 }}>
              <div className="text-[10px] text-gray-400 mb-0.5">{a}</div>
              <div className="text-[9px] text-gray-300 dark:text-gray-600 mb-0.5">↓ ²</div>
              <div className={`
                ${p <= 23 ? 'w-7 h-7 text-xs' : 'w-5 h-5 text-[9px]'}
                rounded flex items-center justify-center font-mono font-bold
                ${qrSet.has(squareMap[a])
                  ? 'bg-primary/10 text-module'
                  : 'bg-secondary text-muted-foreground'}
              `}>
                {squareMap[a]}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* QR / NR lists */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-primary/10 rounded-lg p-3">
          <div className="text-xs font-medium text-module mb-1">
            Quadratic Residues ({qrSet.size})
          </div>
          <div className="flex flex-wrap gap-1">
            {Array.from(qrSet).sort((a, b) => a - b).map(r => (
              <span key={r} className="px-1.5 py-0.5 text-xs font-mono bg-amber-200 dark:bg-amber-800 text-amber-800 dark:text-amber-200 rounded">
                {r}
              </span>
            ))}
          </div>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
          <div className="text-xs font-medium text-muted-foreground mb-1">
            Non-Residues ({p - 1 - qrSet.size})
          </div>
          <div className="flex flex-wrap gap-1">
            {Array.from({ length: p - 1 }, (_, i) => i + 1)
              .filter(a => !qrSet.has(a))
              .map(r => (
                <span key={r} className="px-1.5 py-0.5 text-xs font-mono bg-gray-200 dark:bg-gray-600 text-foreground/80 rounded">
                  {r}
                </span>
              ))}
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        Exactly (p-1)/2 = {(p - 1) / 2} elements are quadratic residues mod p.
      </p>
    </div>
  );
}
