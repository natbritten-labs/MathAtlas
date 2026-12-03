'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

function factorial(n: number): number {
  if (n <= 1) return 1;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  return factorial(n) / (factorial(k) * factorial(n - k));
}

function generateSubsets(n: number, k: number): number[][] {
  const result: number[][] = [];
  const combo: number[] = [];
  const recurse = (start: number) => {
    if (combo.length === k) {
      result.push([...combo]);
      return;
    }
    for (let i = start; i < n; i++) {
      combo.push(i);
      recurse(i + 1);
      combo.pop();
    }
  };
  recurse(0);
  return result;
}

const ITEM_COLORS = ['#f97316', '#fb923c', '#fdba74', '#fed7aa', '#ffedd5', '#fff7ed', '#fef3c7'];

export function SubsetSelectorDemo() {
  const [n, setN] = useState(5);
  const [k, setK] = useState(2);

  const safeK = Math.min(k, n);
  const subsets = useMemo(() => generateSubsets(n, safeK), [n, safeK]);
  const cnk = choose(n, safeK);
  const complementK = n - safeK;
  const cnkComplement = choose(n, complementK);

  const handleNChange = useCallback((val: number) => {
    setN(val);
  }, []);

  const r = 16;
  const gap = 42;
  const rowH = 40;
  const padLeft = 20;
  const svgW = 700;
  const itemsY = 50;
  const subsetsStartY = 110;
  const maxDisplay = Math.min(subsets.length, 35);
  const svgH = Math.max(280, subsetsStartY + maxDisplay * rowH + 60);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full"
        style={{ maxWidth: '100%' }}
      >
        <rect width={svgW} height={svgH} fill="#0a0a1a" />

        {/* Title */}
        <text x={svgW / 2} y={24} textAnchor="middle" fill="#e2e8f0" fontSize="14" fontFamily="sans-serif">
          Subsets of size {safeK} from {n} items — C({n},{safeK}) = {cnk}
        </text>

        {/* Items row */}
        {Array.from({ length: n }, (_, i) => (
          <g key={`item-${i}`}>
            <circle cx={padLeft + gap + i * gap} cy={itemsY} r={r} fill={ITEM_COLORS[i]} stroke="#f97316" strokeWidth={2} />
            <text x={padLeft + gap + i * gap} y={itemsY + 5} textAnchor="middle" fill="#0a0a1a" fontSize="13" fontWeight="bold" fontFamily="monospace">
              {i + 1}
            </text>
          </g>
        ))}

        {/* Separator */}
        <line x1={10} y1={85} x2={svgW - 10} y2={85} stroke="#334155" strokeWidth={0.5} />

        {/* Subsets label */}
        <text x={padLeft} y={102} fill="#94a3b8" fontSize="11" fontFamily="sans-serif">
          All C({n},{safeK}) = {cnk} subsets{subsets.length > maxDisplay ? ` (showing ${maxDisplay} of ${subsets.length})` : ''}:
        </text>

        {/* Subsets rows */}
        {subsets.slice(0, maxDisplay).map((subset, si) => {
          const y = subsetsStartY + si * rowH + 16;
          const selectedSet = new Set(subset);
          return (
            <g key={si}>
              <text x={padLeft} y={y + 4} fill="#64748b" fontSize="10" fontFamily="monospace">
                {si + 1}.
              </text>
              {Array.from({ length: n }, (_, i) => {
                const selected = selectedSet.has(i);
                return (
                  <g key={i}>
                    <circle
                      cx={padLeft + gap + i * gap}
                      cy={y}
                      r={r - 2}
                      fill={selected ? ITEM_COLORS[i] : 'transparent'}
                      stroke={selected ? '#f97316' : '#334155'}
                      strokeWidth={selected ? 2 : 1}
                      strokeDasharray={selected ? undefined : '3,3'}
                    />
                    <text
                      x={padLeft + gap + i * gap}
                      y={y + 4}
                      textAnchor="middle"
                      fill={selected ? '#0a0a1a' : '#4b5563'}
                      fontSize="11"
                      fontWeight={selected ? 'bold' : 'normal'}
                      fontFamily="monospace"
                    >
                      {i + 1}
                    </text>
                  </g>
                );
              })}
              {/* Subset notation */}
              <text x={padLeft + gap + n * gap + 10} y={y + 4} fill="#e2e8f0" fontSize="11" fontFamily="monospace">
                {'{' + subset.map(s => s + 1).join(', ') + '}'}
              </text>
            </g>
          );
        })}

        {/* Formula and symmetry */}
        <text x={svgW / 2} y={svgH - 38} textAnchor="middle" fill="#f97316" fontSize="13" fontFamily="monospace">
          C({n},{safeK}) = {n}! / ({safeK}! × {n - safeK}!) = {cnk}
        </text>
        <text x={svgW / 2} y={svgH - 16} textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="sans-serif">
          Symmetry: C({n},{safeK}) = C({n},{complementK}) = {cnkComplement}
          {cnk === cnkComplement ? ' ✓' : ''}
        </text>
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Items (n = {n})
            </label>
            <RangeInput
              min={4}
              max={7}
              value={n}
              onChange={e => handleNChange(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Choose (k = {safeK})
            </label>
            <RangeInput
              min={0}
              max={n}
              value={safeK}
              onChange={e => setK(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Filled circles indicate selected items. Each row is one of the C(n,k) possible subsets.
        </p>
      </div>
    </div>
  );
}
