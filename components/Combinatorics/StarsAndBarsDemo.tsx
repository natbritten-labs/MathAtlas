'use client';

import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < Math.min(k, n - k); i++) {
    r = r * (n - i) / (i + 1);
  }
  return Math.round(r);
}

function generateDistributions(n: number, k: number): number[][] {
  const results: number[][] = [];
  const current: number[] = new Array(k).fill(0);

  const recurse = (bin: number, remaining: number) => {
    if (bin === k - 1) {
      current[bin] = remaining;
      results.push([...current]);
      return;
    }
    for (let i = 0; i <= remaining; i++) {
      current[bin] = i;
      recurse(bin + 1, remaining - i);
    }
  };

  if (k > 0 && n >= 0) recurse(0, n);
  return results;
}

export function StarsAndBarsDemo() {
  const [n, setN] = useState(5);
  const [k, setK] = useState(3);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const autoRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const distributions = useMemo(() => generateDistributions(n, k), [n, k]);
  const total = choose(n + k - 1, k - 1);
  const safeIdx = Math.min(currentIdx, distributions.length - 1);

  useEffect(() => { setCurrentIdx(0); setAutoPlay(false); }, [n, k]);

  useEffect(() => {
    if (autoPlay) {
      autoRef.current = setInterval(() => {
        setCurrentIdx(prev => {
          if (prev >= distributions.length - 1) {
            setAutoPlay(false);
            return 0;
          }
          return prev + 1;
        });
      }, 600);
    }
    return () => { if (autoRef.current) clearInterval(autoRef.current); };
  }, [autoPlay, distributions.length]);

  const toggleAutoPlay = useCallback(() => setAutoPlay(p => !p), []);

  const svgW = 700;
  const vizH = 100;
  const listItemH = 32;
  const maxVisible = Math.min(distributions.length, 30);
  const listStartY = vizH + 60;
  const svgH = listStartY + maxVisible * listItemH + 40;

  const currentDist = distributions[safeIdx] || [];
  const starR = 8;
  const starGap = 22;
  const barWidth = 3;

  // Build visual positions for current distribution
  const vizElements = useMemo(() => {
    const els: { type: 'star' | 'bar'; x: number }[] = [];
    let x = 40;
    currentDist.forEach((count, bi) => {
      for (let s = 0; s < count; s++) {
        els.push({ type: 'star', x });
        x += starGap;
      }
      if (bi < k - 1) {
        els.push({ type: 'bar', x: x + 4 });
        x += starGap;
      }
    });
    return els;
  }, [currentDist, k]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ maxWidth: '100%' }}>
        <rect width={svgW} height={svgH} fill="#0a0a1a" />

        <text x={svgW / 2} y={24} textAnchor="middle" fill="#e2e8f0" fontSize="14" fontFamily="sans-serif" fontWeight="bold">
          Stars and Bars: {n} stars into {k} bins
        </text>
        <text x={svgW / 2} y={44} textAnchor="middle" fill="#f97316" fontSize="13" fontFamily="monospace">
          C({n}+{k}-1, {k}-1) = C({n + k - 1}, {k - 1}) = {total} distributions
        </text>

        {/* Current distribution visual */}
        {vizElements.map((el, i) => {
          if (el.type === 'star') {
            return (
              <circle key={i} cx={el.x} cy={vizH - 10} r={starR}
                fill="#f97316" stroke="#fb923c" strokeWidth={1.5} />
            );
          }
          return (
            <rect key={i} x={el.x} y={vizH - 30} width={barWidth} height={40}
              fill="#94a3b8" rx={1} />
          );
        })}

        {/* Bin labels */}
        {currentDist.map((count, bi) => {
          // Compute x center for each bin
          let startI = 0;
          for (let b = 0; b < bi; b++) startI += currentDist[b];
          const barsBefore = bi;
          const xStart = 40 + (startI + barsBefore) * starGap;
          const binW = count * starGap;
          const cx = count > 0 ? xStart + binW / 2 - starGap / 2 : xStart - starGap / 2 + 4;
          return (
            <text key={bi} x={cx} y={vizH + 16} textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="sans-serif">
              Bin {bi + 1}: {count}
            </text>
          );
        })}

        {/* Distribution list */}
        <line x1={20} y1={listStartY - 20} x2={svgW - 20} y2={listStartY - 20} stroke="#334155" strokeWidth={0.5} />
        <text x={20} y={listStartY - 6} fill="#94a3b8" fontSize="11" fontFamily="sans-serif">
          All {distributions.length} distributions{distributions.length > maxVisible ? ` (showing ${maxVisible})` : ''}:
        </text>

        {distributions.slice(0, maxVisible).map((dist, di) => {
          const y = listStartY + di * listItemH + 14;
          const isCurrent = di === safeIdx;

          return (
            <g key={di} onClick={() => { setCurrentIdx(di); setAutoPlay(false); }} style={{ cursor: 'pointer' }}>
              <rect x={20} y={y - 12} width={svgW - 40} height={listItemH - 4} rx={3}
                fill={isCurrent ? '#f9731620' : 'transparent'}
                stroke={isCurrent ? '#f97316' : 'transparent'} strokeWidth={1} />

              <text x={36} y={y + 4} fill="#64748b" fontSize="10" fontFamily="monospace">
                {di + 1}.
              </text>

              {/* Mini star-bar representation */}
              {(() => {
                let cx = 70;
                const items: React.ReactNode[] = [];
                dist.forEach((count, bi) => {
                  for (let s = 0; s < count; s++) {
                    items.push(
                      <circle key={`${bi}-s-${s}`} cx={cx} cy={y} r={4}
                        fill={isCurrent ? '#f97316' : '#fb923c80'} />
                    );
                    cx += 11;
                  }
                  if (bi < k - 1) {
                    items.push(
                      <rect key={`bar-${bi}`} x={cx} y={y - 6} width={2} height={12}
                        fill={isCurrent ? '#e2e8f0' : '#475569'} rx={1} />
                    );
                    cx += 11;
                  }
                });
                return items;
              })()}

              {/* Text representation */}
              <text x={420} y={y + 4} fill={isCurrent ? '#f97316' : '#94a3b8'} fontSize="11" fontFamily="monospace">
                ({dist.join(', ')})
              </text>
              <text x={540} y={y + 4} fill="#64748b" fontSize="10" fontFamily="sans-serif">
                {dist.map((c, i) => `Bin${i + 1}=${c}`).join('  ')}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex-1 min-w-[140px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">Stars (n = {n})</label>
            <RangeInput min={1} max={12} value={n} onChange={e => setN(Number(e.target.value))} className="w-full" />
          </div>
          <div className="flex-1 min-w-[140px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">Bins (k = {k})</label>
            <RangeInput min={2} max={5} value={k} onChange={e => setK(Number(e.target.value))} className="w-full" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <ActionButton
            onClick={() => { setCurrentIdx(Math.max(0, safeIdx - 1)); setAutoPlay(false); }}
            size="default"
            disabled={safeIdx === 0}
          >
            Previous
          </ActionButton>
          <ToggleButton pressed={autoPlay} onPressedChange={() => toggleAutoPlay()} size="default">
            {autoPlay ? 'Pause' : 'Auto-play'}
          </ToggleButton>
          <ActionButton
            onClick={() => { setCurrentIdx(Math.min(distributions.length - 1, safeIdx + 1)); setAutoPlay(false); }}
            size="default"
            disabled={safeIdx >= distributions.length - 1}
          >
            Next
          </ActionButton>
          <span className="text-sm text-gray-400 ml-2">
            {safeIdx + 1} / {distributions.length}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          Distributing n identical objects into k bins is equivalent to placing k-1 bars among n+k-1 positions: C(n+k-1, k-1).
        </p>
      </div>
    </div>
  );
}
