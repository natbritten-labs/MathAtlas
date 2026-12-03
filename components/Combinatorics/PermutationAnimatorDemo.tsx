'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const COLORS = ['#f97316', '#3b82f6', '#10b981', '#a855f7', '#ef4444'];

function getPermutations(n: number): number[][] {
  const arr = Array.from({ length: n }, (_, i) => i);
  const result: number[][] = [];
  function permute(a: number[], l: number) {
    if (l === a.length - 1) { result.push([...a]); return; }
    for (let i = l; i < a.length; i++) {
      [a[l], a[i]] = [a[i], a[l]];
      permute(a, l + 1);
      [a[l], a[i]] = [a[i], a[l]];
    }
  }
  permute(arr, 0);
  return result;
}

function factorial(n: number): number {
  return n <= 1 ? 1 : n * factorial(n - 1);
}

export function PermutationAnimatorDemo() {
  const [n, setN] = useState(3);
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const perms = useMemo(() => getPermutations(n), [n]);
  const nFact = factorial(n);

  const handleNChange = useCallback((val: number) => {
    setN(val);
    setSelected(0);
    setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setSelected(prev => {
        const next = prev + 1;
        if (next >= perms.length) {
          setPlaying(false);
          return 0;
        }
        return next;
      });
    }, 600);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [playing, perms.length]);

  const dotR = 10;
  const dotSpacing = 28;
  const rowH = 28;
  const cols = n;
  const gridW = cols * dotSpacing + 60;
  const maxRows = nFact;
  const svgW = Math.max(gridW, 300);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex justify-center bg-[#0a0a1a] overflow-y-auto" style={{ maxHeight: 460 }}>
        <svg width={svgW} height={Math.max(maxRows * rowH + 50, 80)}
          viewBox={`0 0 ${svgW} ${Math.max(maxRows * rowH + 50, 80)}`}
          className="max-w-full">
          {/* Title */}
          <text x={svgW / 2} y={20} textAnchor="middle" fill="#e5e7eb" fontSize={14} fontWeight="bold">
            All {nFact} Permutations of {n} Elements
          </text>
          <text x={svgW / 2} y={38} textAnchor="middle" fill="#f97316" fontSize={13} fontFamily="monospace">
            {n}! = {nFact}
          </text>

          {/* Permutation rows */}
          {perms.map((perm, rowIdx) => {
            const y = 54 + rowIdx * rowH;
            const isSelected = rowIdx === selected;
            return (
              <g key={rowIdx} onClick={() => setSelected(rowIdx)} style={{ cursor: 'pointer' }}>
                {isSelected && (
                  <rect x={0} y={y - rowH / 2 + 2} width={svgW} height={rowH - 2}
                    fill="rgba(249,115,22,0.12)" rx={4} />
                )}
                {/* Row index */}
                <text x={12} y={y + 4} fill={isSelected ? '#f97316' : '#6b7280'}
                  fontSize={11} fontFamily="monospace">
                  {rowIdx + 1}.
                </text>
                {/* Dots */}
                {perm.map((val, colIdx) => (
                  <circle key={colIdx}
                    cx={50 + colIdx * dotSpacing}
                    cy={y}
                    r={dotR}
                    fill={COLORS[val % COLORS.length]}
                    stroke={isSelected ? '#fff' : 'none'}
                    strokeWidth={isSelected ? 2 : 0}
                    opacity={isSelected ? 1 : 0.6}
                  />
                ))}
                {/* Text notation */}
                <text x={50 + cols * dotSpacing + 10} y={y + 4}
                  fill={isSelected ? '#e5e7eb' : '#6b7280'} fontSize={12} fontFamily="monospace">
                  ({perm.map(v => v + 1).join(', ')})
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-4 items-center">
          <label className="flex items-center gap-2 text-sm text-foreground/80">
            n:
            <RangeInput
              min={2}
              max={5}
              value={n}
              onChange={e => handleNChange(Number(e.target.value))}
              className="w-28"
            />
            <span className="font-mono font-bold text-orange-500 w-4">{n}</span>
          </label>
          <ActionButton primary size="default" onClick={() => setPlaying(p => !p)}>
            {playing ? 'Stop' : 'Auto-play'}
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          A permutation is an ordered arrangement. For n elements, there are n! permutations.
          Click any row to highlight it, or press auto-play to cycle through.
        </p>
      </div>
    </div>
  );
}
