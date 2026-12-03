'use client';

import React, { useState, useMemo } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < Math.min(k, n - k); i++) {
    r = r * (n - i) / (i + 1);
  }
  return Math.round(r);
}

export function VandermondeDemo() {
  const [n, setN] = useState(4);
  const [m, setM] = useState(3);
  const [k, setK] = useState(3);
  const [j, setJ] = useState(1);

  const safeK = Math.min(k, n + m);
  const safeJ = Math.min(Math.max(j, Math.max(0, safeK - m)), Math.min(n, safeK));
  const lhs = choose(n + m, safeK);

  const terms = useMemo(() => {
    const t: { j: number; val: number }[] = [];
    for (let jj = Math.max(0, safeK - m); jj <= Math.min(n, safeK); jj++) {
      t.push({ j: jj, val: choose(n, jj) * choose(m, safeK - jj) });
    }
    return t;
  }, [n, m, safeK]);

  const svgW = 700;
  const svgH = 420;
  const groupAx = 80;
  const groupBx = 400;
  const circleR = 16;
  const circleGap = 40;
  const groupY = 90;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ maxWidth: '100%' }}>
        <rect width={svgW} height={svgH} fill="#0a0a1a" />

        <text x={svgW / 2} y={24} textAnchor="middle" fill="#e2e8f0" fontSize="14" fontFamily="sans-serif" fontWeight="bold">
          Vandermonde&#39;s Identity: C({n}+{m}, {safeK}) = Σ C({n},j)·C({m},{safeK}-j)
        </text>

        {/* Group A */}
        <text x={groupAx + 60} y={groupY - 30} textAnchor="middle" fill="#60a5fa" fontSize="12" fontFamily="sans-serif">
          Group A ({n} people)
        </text>
        {Array.from({ length: n }, (_, i) => {
          const cx = groupAx + (i % 3) * circleGap + 20;
          const cy = groupY + Math.floor(i / 3) * circleGap;
          const selected = i < safeJ;
          return (
            <g key={`a-${i}`}>
              <circle cx={cx} cy={cy} r={circleR}
                fill={selected ? '#3b82f6' : '#1e3a5f'}
                stroke={selected ? '#93c5fd' : '#334155'}
                strokeWidth={selected ? 2.5 : 1} />
              <text x={cx} y={cy + 5} textAnchor="middle" fill={selected ? '#fff' : '#64748b'}
                fontSize="12" fontWeight="bold" fontFamily="monospace">
                {i + 1}
              </text>
            </g>
          );
        })}

        {/* Group B */}
        <text x={groupBx + 60} y={groupY - 30} textAnchor="middle" fill="#4ade80" fontSize="12" fontFamily="sans-serif">
          Group B ({m} people)
        </text>
        {Array.from({ length: m }, (_, i) => {
          const cx = groupBx + (i % 3) * circleGap + 20;
          const cy = groupY + Math.floor(i / 3) * circleGap;
          const selected = i < (safeK - safeJ);
          return (
            <g key={`b-${i}`}>
              <circle cx={cx} cy={cy} r={circleR}
                fill={selected ? '#22c55e' : '#14532d'}
                stroke={selected ? '#86efac' : '#334155'}
                strokeWidth={selected ? 2.5 : 1} />
              <text x={cx} y={cy + 5} textAnchor="middle" fill={selected ? '#fff' : '#64748b'}
                fontSize="12" fontWeight="bold" fontFamily="monospace">
                {i + 1}
              </text>
            </g>
          );
        })}

        {/* Selection label */}
        <text x={svgW / 2} y={240} textAnchor="middle" fill="#f97316" fontSize="13" fontFamily="monospace">
          j = {safeJ}: Choose {safeJ} from A and {safeK - safeJ} from B
        </text>
        <text x={svgW / 2} y={262} textAnchor="middle" fill="#e2e8f0" fontSize="12" fontFamily="monospace">
          C({n},{safeJ}) × C({m},{safeK - safeJ}) = {choose(n, safeJ)} × {choose(m, safeK - safeJ)} = {choose(n, safeJ) * choose(m, safeK - safeJ)}
        </text>

        {/* Summation table */}
        <line x1={20} y1={280} x2={svgW - 20} y2={280} stroke="#334155" strokeWidth={0.5} />
        <text x={svgW / 2} y={300} textAnchor="middle" fill="#94a3b8" fontSize="12" fontFamily="sans-serif">
          Sum over all valid j:
        </text>

        {terms.map((t, ti) => {
          const x = 60 + ti * 100;
          const y = 320;
          const isCurrent = t.j === safeJ;
          return (
            <g key={ti}>
              <rect x={x - 40} y={y - 14} width={88} height={44} rx={4}
                fill={isCurrent ? '#f9731630' : '#1e293b'}
                stroke={isCurrent ? '#f97316' : '#334155'} strokeWidth={1} />
              <text x={x + 4} y={y + 4} textAnchor="middle" fill={isCurrent ? '#f97316' : '#e2e8f0'}
                fontSize="11" fontFamily="monospace">
                C({n},{t.j})·C({m},{safeK - t.j})
              </text>
              <text x={x + 4} y={y + 22} textAnchor="middle" fill={isCurrent ? '#f97316' : '#94a3b8'}
                fontSize="12" fontFamily="monospace" fontWeight="bold">
                = {t.val}
              </text>
            </g>
          );
        })}

        {/* Final identity */}
        <text x={svgW / 2} y={svgH - 30} textAnchor="middle" fill="#f97316" fontSize="14" fontFamily="monospace" fontWeight="bold">
          C({n + m},{safeK}) = {terms.map(t => t.val).join(' + ')} = {lhs}
        </text>
        <text x={svgW / 2} y={svgH - 10} textAnchor="middle" fill="#64748b" fontSize="11" fontFamily="sans-serif">
          {lhs === terms.reduce((s, t) => s + t.val, 0) ? 'Identity verified!' : ''}
        </text>
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex-1 min-w-[120px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">n = {n}</label>
            <RangeInput min={2} max={6} value={n} onChange={e => setN(Number(e.target.value))} className="w-full" />
          </div>
          <div className="flex-1 min-w-[120px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">m = {m}</label>
            <RangeInput min={2} max={6} value={m} onChange={e => setM(Number(e.target.value))} className="w-full" />
          </div>
          <div className="flex-1 min-w-[120px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">k = {safeK}</label>
            <RangeInput min={1} max={n + m} value={safeK} onChange={e => setK(Number(e.target.value))} className="w-full" />
          </div>
          <div className="flex-1 min-w-[120px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">j = {safeJ}</label>
            <RangeInput
              min={Math.max(0, safeK - m)}
              max={Math.min(n, safeK)}
              value={safeJ}
              onChange={e => setJ(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Choosing k people from n+m splits into: j from Group A and k-j from Group B, summed over all valid j.
        </p>
      </div>
    </div>
  );
}
