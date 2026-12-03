'use client';

import React, { useState, useMemo } from 'react';
import { sieveOfEratosthenes } from '@/lib/number-theory/primes';
import { RangeInput } from '@/components/shared/DemoControls';

type HighlightMode = 'all' | 'twin' | 'cousin' | 'sexy';

export function PrimeGapsExplorer() {
  const [count, setCount] = useState(200);
  const [highlight, setHighlight] = useState<HighlightMode>('all');
  const [showHistogram, setShowHistogram] = useState(false);

  const primes = useMemo(() => sieveOfEratosthenes(count * 12), [count]);
  const limitedPrimes = useMemo(() => primes.slice(0, count), [primes, count]);

  const gaps = useMemo(() => {
    const result: Array<{ prime: number; gap: number; index: number }> = [];
    for (let i = 0; i < limitedPrimes.length - 1; i++) {
      result.push({ prime: limitedPrimes[i], gap: limitedPrimes[i + 1] - limitedPrimes[i], index: i });
    }
    return result;
  }, [limitedPrimes]);

  const gapHistogram = useMemo(() => {
    const counts: Record<number, number> = {};
    for (const { gap } of gaps) {
      counts[gap] = (counts[gap] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([g, c]) => ({ gap: Number(g), count: c }))
      .sort((a, b) => a.gap - b.gap);
  }, [gaps]);

  const filteredGaps = useMemo(() => {
    if (highlight === 'all') return gaps;
    const targetGap = highlight === 'twin' ? 2 : highlight === 'cousin' ? 4 : 6;
    return gaps.filter(g => g.gap === targetGap);
  }, [gaps, highlight]);

  // Scatter plot dimensions
  const svgW = 600;
  const svgH = 280;
  const pad = { top: 15, right: 20, bottom: 30, left: 45 };
  const plotW = svgW - pad.left - pad.right;
  const plotH = svgH - pad.top - pad.bottom;

  const xMax = limitedPrimes[limitedPrimes.length - 1] || 100;
  const yMax = Math.max(...gaps.map(g => g.gap), 2);

  const scaleX = (x: number) => pad.left + (x / xMax) * plotW;
  const scaleY = (y: number) => pad.top + plotH - (y / (yMax * 1.1)) * plotH;

  const gapColor = (gap: number) => {
    if (gap === 2) return '#f59e0b';
    if (gap === 4) return '#3b82f6';
    if (gap === 6) return '#a855f7';
    return '#9ca3af';
  };

  // Histogram dimensions
  const histMax = Math.max(...gapHistogram.map(h => h.count), 1);

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-center">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          First {count} primes
          <RangeInput min={50} max={500} step={50} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-28" />
        </label>
        <select
          value={highlight}
          onChange={(e) => setHighlight(e.target.value as HighlightMode)}
          className="px-3 py-1.5 text-sm border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground"
        >
          <option value="all">All gaps</option>
          <option value="twin">Twin primes (gap=2)</option>
          <option value="cousin">Cousin primes (gap=4)</option>
          <option value="sexy">Sexy primes (gap=6)</option>
        </select>
        <label className="flex items-center gap-1.5 text-sm">
          <input type="checkbox" checked={showHistogram} onChange={(e) => setShowHistogram(e.target.checked)} className="rounded" />
          <span className="text-muted-foreground">Histogram</span>
        </label>
      </div>

      {!showHistogram ? (
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ minWidth: 400 }}>
          <line x1={pad.left} y1={svgH - pad.bottom} x2={svgW - pad.right} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />
          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />

          <text x={pad.left - 8} y={scaleY(0) + 4} textAnchor="end" className="fill-gray-400 text-[10px]">0</text>
          <text x={pad.left - 8} y={scaleY(yMax) + 4} textAnchor="end" className="fill-gray-400 text-[10px]">{yMax}</text>
          <text x={svgW / 2} y={svgH - 4} textAnchor="middle" className="fill-gray-400 text-[10px]">prime value</text>

          {(highlight === 'all' ? gaps : []).map((g) => (
            <circle key={g.index} cx={scaleX(g.prime)} cy={scaleY(g.gap)} r={2} fill={gapColor(g.gap)} opacity={0.4} />
          ))}
          {filteredGaps.map((g) => (
            <circle key={`h-${g.index}`} cx={scaleX(g.prime)} cy={scaleY(g.gap)} r={3} fill={gapColor(g.gap)} opacity={0.9} />
          ))}
        </svg>
      ) : (
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ minWidth: 400 }}>
          <line x1={pad.left} y1={svgH - pad.bottom} x2={svgW - pad.right} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />
          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />

          {gapHistogram.map((h, i) => {
            const barW = Math.max(plotW / (gapHistogram.length * 1.5), 8);
            const barH = (h.count / histMax) * plotH;
            const x = pad.left + (i / gapHistogram.length) * plotW + barW * 0.25;
            return (
              <g key={h.gap}>
                <rect x={x} y={svgH - pad.bottom - barH} width={barW} height={barH} fill={gapColor(h.gap)} opacity={0.7} rx={2} />
                <text x={x + barW / 2} y={svgH - pad.bottom + 12} textAnchor="middle" className="fill-gray-400 text-[8px]">{h.gap}</text>
                <text x={x + barW / 2} y={svgH - pad.bottom - barH - 4} textAnchor="middle" className="fill-gray-500 dark:fill-gray-400 text-[8px]">{h.count}</text>
              </g>
            );
          })}
          <text x={svgW / 2} y={svgH - 2} textAnchor="middle" className="fill-gray-400 text-[10px]">gap size</text>
        </svg>
      )}

      <div className="flex gap-4 text-xs text-muted-foreground">
        <span><span className="inline-block w-2 h-2 rounded-full bg-amber-500 mr-1" />Twin (2)</span>
        <span><span className="inline-block w-2 h-2 rounded-full bg-blue-500 mr-1" />Cousin (4)</span>
        <span><span className="inline-block w-2 h-2 rounded-full bg-purple-500 mr-1" />Sexy (6)</span>
        <span className="ml-auto">Found {filteredGaps.length} pairs{highlight !== 'all' && ` with gap ${highlight === 'twin' ? 2 : highlight === 'cousin' ? 4 : 6}`}</span>
      </div>
    </div>
  );
}
