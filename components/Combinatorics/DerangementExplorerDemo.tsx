'use client';

import React, { useState, useMemo } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

const COLORS = ['#f97316', '#3b82f6', '#10b981', '#a855f7', '#ef4444', '#06b6d4'];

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

function subfactorial(n: number): number {
  if (n === 0) return 1;
  if (n === 1) return 0;
  let a = 1, b = 0;
  for (let i = 2; i <= n; i++) {
    const c = (i - 1) * (a + b);
    a = b;
    b = c;
  }
  return b;
}

function isDerangement(perm: number[]): boolean {
  return perm.every((val, idx) => val !== idx);
}

export function DerangementExplorerDemo() {
  const [n, setN] = useState(3);

  const perms = useMemo(() => getPermutations(n), [n]);
  const nFact = factorial(n);
  const dn = subfactorial(n);
  const ratio = nFact > 0 ? dn / nFact : 0;

  const dotR = 8;
  const dotSpacing = 22;
  const rowH = 24;
  const svgW = Math.max(n * dotSpacing + 200, 340);
  const headerH = 100;
  const svgH = headerH + perms.length * rowH + 30;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="flex justify-center bg-[#0a0a1a] overflow-y-auto" style={{ maxHeight: 500 }}>
        <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} className="max-w-full">
          {/* Header stats */}
          <text x={svgW / 2} y={22} textAnchor="middle" fill="#e5e7eb" fontSize={14} fontWeight="bold">
            Derangements of {n} Elements
          </text>

          <text x={svgW / 2} y={44} textAnchor="middle" fill="#9ca3af" fontSize={12}>
            n! = {nFact} total permutations
          </text>
          <text x={svgW / 2} y={62} textAnchor="middle" fill="#f97316" fontSize={13} fontWeight="bold">
            !{n} = {dn} derangements
          </text>
          <text x={svgW / 2} y={80} textAnchor="middle" fill="#9ca3af" fontSize={11}>
            !{n}/n! = {ratio.toFixed(4)} (1/e ≈ {(1 / Math.E).toFixed(4)})
          </text>

          {/* Position labels */}
          {Array.from({ length: n }, (_, i) => (
            <text key={i} x={50 + i * dotSpacing} y={headerH - 4}
              textAnchor="middle" fill="#6b7280" fontSize={10}>
              pos {i + 1}
            </text>
          ))}

          {/* All permutations */}
          {perms.map((perm, rowIdx) => {
            const isDer = isDerangement(perm);
            const y = headerH + rowIdx * rowH + 10;
            return (
              <g key={rowIdx}>
                {isDer && (
                  <rect x={0} y={y - rowH / 2 + 2} width={svgW} height={rowH - 2}
                    fill="rgba(249,115,22,0.1)" rx={3} />
                )}
                {/* Row label */}
                <text x={14} y={y + 4} fill={isDer ? '#f97316' : '#4b5563'}
                  fontSize={10} fontFamily="monospace">
                  {rowIdx + 1}.
                </text>
                {/* Dots */}
                {perm.map((val, colIdx) => {
                  const fixed = val === colIdx;
                  return (
                    <g key={colIdx}>
                      <circle
                        cx={50 + colIdx * dotSpacing}
                        cy={y}
                        r={dotR}
                        fill={COLORS[val % COLORS.length]}
                        opacity={isDer ? 1 : 0.4}
                        stroke={fixed ? '#ef4444' : 'none'}
                        strokeWidth={fixed ? 2 : 0}
                      />
                      {fixed && (
                        <line x1={50 + colIdx * dotSpacing - dotR}
                          y1={y - dotR}
                          x2={50 + colIdx * dotSpacing + dotR}
                          y2={y + dotR}
                          stroke="#ef4444" strokeWidth={1.5} />
                      )}
                    </g>
                  );
                })}
                {/* Text */}
                <text x={50 + n * dotSpacing + 14} y={y + 4}
                  fill={isDer ? '#f97316' : '#4b5563'} fontSize={11} fontFamily="monospace">
                  ({perm.map(v => v + 1).join(',')})
                  {isDer ? ' ✓ derangement' : ''}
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
              max={6}
              value={n}
              onChange={e => setN(Number(e.target.value))}
              className="w-28"
            />
            <span className="font-mono font-bold text-orange-500 w-4">{n}</span>
          </label>
          <span className="text-sm text-muted-foreground">
            <span className="text-orange-500 font-bold">{dn}</span> / {nFact} are derangements
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          A derangement is a permutation where no element appears in its original position.
          Red-crossed circles mark fixed points. As n grows, !n/n! approaches 1/e ≈ 0.3679.
          Formula: !n = n! × sum of (-1)<sup>k</sup>/k! for k = 0 to n.
        </p>
      </div>
    </div>
  );
}
