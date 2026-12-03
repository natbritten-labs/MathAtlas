'use client';

import React, { useState, useMemo } from 'react';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { RangeInput } from '@/components/shared/DemoControls';

export function PrimeCountingFunctionPlot() {
  const [range, setRange] = useState(200);
  const [showLi, setShowLi] = useState(true);
  const [showXLogX, setShowXLogX] = useState(true);
  const [logScale, setLogScale] = useState(false);

  const primes = useMemo(() => sieveOfEratosthenes(range), [range]);

  // Build pi(x) step function data
  const piData = useMemo(() => {
    const data: Array<{ x: number; y: number }> = [{ x: 1, y: 0 }];
    let count = 0;
    const primeSet = new Set(primes);
    for (let x = 2; x <= range; x++) {
      if (primeSet.has(x)) count++;
      data.push({ x, y: count });
    }
    return data;
  }, [primes, range]);

  // Li(x) approximation via numerical integration
  const liData = useMemo(() => {
    if (!showLi) return [];
    const data: Array<{ x: number; y: number }> = [];
    let integral = 0;
    for (let x = 2; x <= range; x++) {
      integral += 1 / Math.log(x);
      data.push({ x, y: integral });
    }
    return data;
  }, [range, showLi]);

  // x/ln(x) approximation
  const xLogXData = useMemo(() => {
    if (!showXLogX) return [];
    const data: Array<{ x: number; y: number }> = [];
    for (let x = 2; x <= range; x++) {
      data.push({ x, y: x / Math.log(x) });
    }
    return data;
  }, [range, showXLogX]);

  const svgW = 600;
  const svgH = 320;
  const pad = { top: 20, right: 20, bottom: 35, left: 55 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const yMax = useMemo(() => {
    let max = piData[piData.length - 1]?.y || 1;
    if (liData.length > 0) max = Math.max(max, liData[liData.length - 1].y);
    if (xLogXData.length > 0) max = Math.max(max, xLogXData[xLogXData.length - 1].y);
    return max * 1.1;
  }, [piData, liData, xLogXData]);

  const scaleX = (x: number) => {
    if (logScale && x > 1) return pad.left + (Math.log(x) / Math.log(range)) * plotW;
    return pad.left + ((x - 1) / (range - 1)) * plotW;
  };
  const scaleY = (y: number) => pad.top + plotH - (y / yMax) * plotH;

  const piPath = piData.map((d, i) => `${i === 0 ? 'M' : 'L'}${scaleX(d.x)},${scaleY(d.y)}`).join(' ');
  const liPath = liData.map((d, i) => `${i === 0 ? 'M' : 'L'}${scaleX(d.x)},${scaleY(d.y)}`).join(' ');
  const xlnPath = xLogXData.map((d, i) => `${i === 0 ? 'M' : 'L'}${scaleX(d.x)},${scaleY(d.y)}`).join(' ');

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-center">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          Range: {range}
          <RangeInput min={50} max={1000} step={50} value={range} onChange={(e) => setRange(Number(e.target.value))} className="w-32" />
        </label>
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={showXLogX} onChange={(e) => setShowXLogX(e.target.checked)} className="rounded" />
          <span className="text-blue-600 dark:text-blue-400 font-mono">x/ln(x)</span>
        </label>
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={showLi} onChange={(e) => setShowLi(e.target.checked)} className="rounded" />
          <span className="text-green-600 dark:text-green-400 font-mono">Li(x)</span>
        </label>
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={logScale} onChange={(e) => setLogScale(e.target.checked)} className="rounded" />
          <span className="text-muted-foreground">Log scale</span>
        </label>
      </div>

      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ minWidth: 400 }}>
        {/* Axes */}
        <line x1={pad.left} y1={svgH - pad.bottom} x2={svgW - pad.right} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />

        {/* Y labels */}
        {[0, Math.round(yMax / 3), Math.round((2 * yMax) / 3), Math.round(yMax)].map(v => (
          <text key={v} x={pad.left - 8} y={scaleY(v) + 4} textAnchor="end" className="fill-gray-400 text-[10px]">{v}</text>
        ))}

        {/* X labels */}
        <text x={scaleX(range)} y={svgH - pad.bottom + 16} textAnchor="middle" className="fill-gray-400 text-[10px]">{range}</text>
        <text x={scaleX(1)} y={svgH - pad.bottom + 16} textAnchor="middle" className="fill-gray-400 text-[10px]">1</text>

        {/* x/ln(x) */}
        {showXLogX && <path d={xlnPath} fill="none" stroke="#3b82f6" strokeWidth={1.5} opacity={0.7} />}

        {/* Li(x) */}
        {showLi && <path d={liPath} fill="none" stroke="#22c55e" strokeWidth={1.5} opacity={0.7} />}

        {/* pi(x) */}
        <path d={piPath} fill="none" stroke="#f59e0b" strokeWidth={2} />

        {/* Legend */}
        <rect x={svgW - pad.right - 130} y={pad.top} width={120} height={showLi && showXLogX ? 60 : showLi || showXLogX ? 44 : 24} rx={4} className="fill-white dark:fill-gray-800" opacity={0.9} stroke="currentColor" strokeWidth={0.5} strokeOpacity={0.1} />
        <line x1={svgW - pad.right - 120} y1={pad.top + 14} x2={svgW - pad.right - 100} y2={pad.top + 14} stroke="#f59e0b" strokeWidth={2} />
        <text x={svgW - pad.right - 95} y={pad.top + 18} className="fill-gray-600 dark:fill-gray-300 text-[10px]">π(x)</text>
        {showXLogX && (
          <>
            <line x1={svgW - pad.right - 120} y1={pad.top + 30} x2={svgW - pad.right - 100} y2={pad.top + 30} stroke="#3b82f6" strokeWidth={1.5} />
            <text x={svgW - pad.right - 95} y={pad.top + 34} className="fill-gray-600 dark:fill-gray-300 text-[10px]">x/ln(x)</text>
          </>
        )}
        {showLi && (
          <>
            <line x1={svgW - pad.right - 120} y1={pad.top + (showXLogX ? 46 : 30)} x2={svgW - pad.right - 100} y2={pad.top + (showXLogX ? 46 : 30)} stroke="#22c55e" strokeWidth={1.5} />
            <text x={svgW - pad.right - 95} y={pad.top + (showXLogX ? 50 : 34)} className="fill-gray-600 dark:fill-gray-300 text-[10px]">Li(x)</text>
          </>
        )}
      </svg>

      <p className="text-xs text-muted-foreground text-center">
        Prime Number Theorem: π(x) ~ x/ln(x) as x → ∞. The logarithmic integral Li(x) is a better approximation.
      </p>
    </div>
  );
}
