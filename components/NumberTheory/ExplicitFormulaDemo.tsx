'use client';

import React, { useState, useMemo } from 'react';
import { explicitFormulaPartialSum, ZETA_ZEROS } from '@/lib/number-theory/zeta';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { RangeInput } from '@/components/shared/DemoControls';

export function ExplicitFormulaDemo() {
  const [range, setRange] = useState(100);
  const [zeroCount, setZeroCount] = useState(5);

  // True pi(x) step function
  const primes = useMemo(() => sieveOfEratosthenes(range), [range]);
  const piData = useMemo(() => {
    const data: Array<{ x: number; y: number }> = [];
    const primeSet = new Set(primes);
    let count = 0;
    for (let x = 2; x <= range; x++) {
      if (primeSet.has(x)) count++;
      data.push({ x, y: count });
    }
    return data;
  }, [primes, range]);

  // Explicit formula approximation
  const approxData = useMemo(() => {
    const data: Array<{ x: number; y: number }> = [];
    for (let x = 2; x <= range; x++) {
      data.push({ x, y: explicitFormulaPartialSum(x, zeroCount) });
    }
    return data;
  }, [range, zeroCount]);

  const svgW = 600;
  const svgH = 300;
  const pad = { top: 20, right: 20, bottom: 30, left: 50 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const yMax = useMemo(() => {
    let max = 1;
    for (const d of piData) max = Math.max(max, d.y);
    for (const d of approxData) max = Math.max(max, Math.abs(d.y));
    return max * 1.1;
  }, [piData, approxData]);

  const scaleX = (x: number) => pad.left + ((x - 2) / (range - 2 || 1)) * plotW;
  const scaleY = (y: number) => pad.top + plotH - (y / yMax) * plotH;

  const piPath = piData.map((d, i) => `${i === 0 ? 'M' : 'L'}${scaleX(d.x)},${scaleY(d.y)}`).join(' ');
  const approxPath = approxData.map((d, i) => `${i === 0 ? 'M' : 'L'}${scaleX(d.x)},${scaleY(d.y)}`).join(' ');

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-center">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          Range: {range}
          <RangeInput min={30} max={300} step={10} value={range} onChange={(e) => setRange(Number(e.target.value))} className="w-28" />
        </label>
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          Zeros: {zeroCount}
          <RangeInput
            min={0}
            max={ZETA_ZEROS.length}
            value={zeroCount}
            onChange={(e) => setZeroCount(Number(e.target.value))}
            className="w-28"
          />
        </label>
      </div>

      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ minWidth: 400 }}>
        {/* Axes */}
        <line x1={pad.left} y1={svgH - pad.bottom} x2={svgW - pad.right} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />

        {/* Y labels */}
        <text x={pad.left - 8} y={scaleY(0) + 4} textAnchor="end" className="fill-gray-400 text-[10px]">0</text>
        <text x={pad.left - 8} y={scaleY(yMax) + 4} textAnchor="end" className="fill-gray-400 text-[10px]">{Math.round(yMax)}</text>

        {/* True pi(x) */}
        <path d={piPath} fill="none" stroke="#f59e0b" strokeWidth={2} />

        {/* Explicit formula approximation */}
        <path d={approxPath} fill="none" stroke="#3b82f6" strokeWidth={1.5} opacity={0.8} />

        {/* Legend */}
        <rect x={pad.left + 10} y={pad.top + 5} width={160} height={36} rx={4} className="fill-white dark:fill-gray-800" opacity={0.9} stroke="currentColor" strokeWidth={0.5} strokeOpacity={0.1} />
        <line x1={pad.left + 18} y1={pad.top + 18} x2={pad.left + 38} y2={pad.top + 18} stroke="#f59e0b" strokeWidth={2} />
        <text x={pad.left + 42} y={pad.top + 22} className="fill-gray-600 dark:fill-gray-300 text-[10px]">π(x) (exact)</text>
        <line x1={pad.left + 18} y1={pad.top + 32} x2={pad.left + 38} y2={pad.top + 32} stroke="#3b82f6" strokeWidth={1.5} />
        <text x={pad.left + 42} y={pad.top + 36} className="fill-gray-600 dark:fill-gray-300 text-[10px]">Explicit formula ({zeroCount} zeros)</text>
      </svg>

      {/* Zero contribution indicators */}
      <div className="flex flex-wrap gap-1">
        {ZETA_ZEROS.slice(0, zeroCount).map((t, i) => (
          <span key={i} className="px-1.5 py-0.5 text-[10px] font-mono bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded">
            γ<sub>{i + 1}</sub> ≈ {t.toFixed(1)}
          </span>
        ))}
        {zeroCount === 0 && (
          <span className="text-xs text-gray-400 italic">No zeros included — showing Li(x) main term only</span>
        )}
      </div>

      <p className="text-xs text-muted-foreground text-center">
        Each zeta zero contributes an oscillatory correction to the prime counting function.
        As more zeros are added, the approximation better captures the step function π(x).
      </p>
    </div>
  );
}
