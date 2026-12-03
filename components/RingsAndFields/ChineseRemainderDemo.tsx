'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface CRTPair {
  label: string;
  p: number;
  q: number;
}

const PRESETS: CRTPair[] = [
  { label: '(3, 5)', p: 3, q: 5 },
  { label: '(2, 7)', p: 2, q: 7 },
  { label: '(3, 4)', p: 3, q: 4 },
  { label: '(5, 7)', p: 5, q: 7 },
];

const PAIR_COLORS = [
  '#10b981', '#8b5cf6', '#f59e0b', '#ec4899',
  '#06b6d4', '#ef4444', '#3b82f6', '#f97316',
  '#84cc16', '#a855f7', '#14b8a6', '#fb923c',
  '#e879f9', '#22d3ee', '#facc15', '#4ade80',
  '#c084fc', '#fb7185', '#2dd4bf', '#fbbf24',
  '#818cf8', '#34d399', '#f472b6', '#38bdf8',
  '#a78bfa', '#4ade80', '#f87171', '#60a5fa',
  '#c084fc', '#fbbf24', '#2dd4bf', '#fb923c',
  '#818cf8', '#34d399', '#f472b6',
];

function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

export function ChineseRemainderDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [hoveredEl, setHoveredEl] = useState<number | null>(null);
  const { p, q } = PRESETS[presetIdx];
  const n = p * q;

  const mapping = useMemo(() => {
    return Array.from({ length: n }, (_, a) => ({
      a,
      modP: mod(a, p),
      modQ: mod(a, q),
    }));
  }, [p, q, n]);

  // Verify addition preservation for a sample
  const verification = useMemo(() => {
    const a = 2 % n;
    const b = 3 % n;
    const sum = mod(a + b, n);
    const prod = mod(a * b, n);
    return {
      a, b, sum, prod,
      aP: mod(a, p), aQ: mod(a, q),
      bP: mod(b, p), bQ: mod(b, q),
      sumP: mod(sum, p), sumQ: mod(sum, q),
      prodP: mod(prod, p), prodQ: mod(prod, q),
      addPreserved: mod(mod(a, p) + mod(b, p), p) === mod(sum, p) &&
                    mod(mod(a, q) + mod(b, q), q) === mod(sum, q),
      mulPreserved: mod(mod(a, p) * mod(b, p), p) === mod(prod, p) &&
                    mod(mod(a, q) * mod(b, q), q) === mod(prod, q),
    };
  }, [p, q, n]);

  const svgW = 700;
  const leftCol = 100;
  const rightCol = 540;
  const rowH = Math.min(28, 560 / n);
  const topPad = 50;
  const svgH = topPad + n * rowH + 80;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ maxWidth: svgW }}>
        {/* Title */}
        <text x={svgW / 2} y={24} textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300" fontSize={14} fontWeight="bold">
          Z/{n}Z {'  \u2245  '} Z/{p}Z {'  \u00D7  '} Z/{q}Z
        </text>

        {/* Column headers */}
        <text x={leftCol} y={topPad - 10} textAnchor="middle" className="fill-gray-600 dark:fill-gray-400" fontSize={11} fontWeight="bold">
          Z/{n}Z
        </text>
        <text x={rightCol} y={topPad - 10} textAnchor="middle" className="fill-gray-600 dark:fill-gray-400" fontSize={11} fontWeight="bold">
          Z/{p}Z x Z/{q}Z
        </text>

        {/* Mapping arrows */}
        {mapping.map((m) => {
          const y = topPad + m.a * rowH + rowH / 2;
          const isHovered = hoveredEl === m.a;
          const color = PAIR_COLORS[m.a % PAIR_COLORS.length];
          return (
            <g key={m.a}
              onMouseEnter={() => setHoveredEl(m.a)}
              onMouseLeave={() => setHoveredEl(null)}
              style={{ cursor: 'pointer' }}
            >
              {/* Left element */}
              <rect x={leftCol - 20} y={y - rowH / 2 + 2} width={40} height={rowH - 4}
                rx={4} fill={isHovered ? color : 'transparent'}
                fillOpacity={isHovered ? 0.2 : 0}
                stroke={color} strokeWidth={isHovered ? 1.5 : 0.5} strokeOpacity={0.6} />
              <text x={leftCol} y={y + 4} textAnchor="middle"
                fontSize={Math.min(12, rowH - 6)} fontFamily="ui-monospace, monospace"
                fill={color} fontWeight={isHovered ? 'bold' : 'normal'}>
                {m.a}
              </text>

              {/* Arrow */}
              <line x1={leftCol + 24} y1={y} x2={rightCol - 50} y2={y}
                stroke={color} strokeWidth={isHovered ? 1.5 : 0.6}
                strokeOpacity={isHovered ? 0.9 : 0.3}
                markerEnd="url(#arrowhead)" />

              {/* Right element */}
              <rect x={rightCol - 40} y={y - rowH / 2 + 2} width={80} height={rowH - 4}
                rx={4} fill={isHovered ? color : 'transparent'}
                fillOpacity={isHovered ? 0.2 : 0}
                stroke={color} strokeWidth={isHovered ? 1.5 : 0.5} strokeOpacity={0.6} />
              <text x={rightCol} y={y + 4} textAnchor="middle"
                fontSize={Math.min(12, rowH - 6)} fontFamily="ui-monospace, monospace"
                fill={color} fontWeight={isHovered ? 'bold' : 'normal'}>
                ({m.modP}, {m.modQ})
              </text>
            </g>
          );
        })}

        {/* Arrow marker definition */}
        <defs>
          <marker id="arrowhead" markerWidth={6} markerHeight={4} refX={6} refY={2} orient="auto">
            <polygon points="0 0, 6 2, 0 4" className="fill-gray-400 dark:fill-gray-500" />
          </marker>
        </defs>

        {/* Verification box */}
        <rect x={20} y={topPad + n * rowH + 10} width={svgW - 40} height={56}
          rx={8} className="fill-emerald-50 dark:fill-emerald-900/20 stroke-emerald-200 dark:stroke-emerald-700" strokeWidth={1} />
        <text x={36} y={topPad + n * rowH + 30} fontSize={10} fontWeight="bold"
          className="fill-emerald-700 dark:fill-emerald-300">
          Verification: {verification.a} + {verification.b} = {verification.sum} (mod {n})
          {' \u2194 '} ({verification.aP}+{verification.bP}, {verification.aQ}+{verification.bQ})
          = ({verification.sumP}, {verification.sumQ})
          {verification.addPreserved ? ' \u2713' : ' \u2717'}
        </text>
        <text x={36} y={topPad + n * rowH + 50} fontSize={10} fontWeight="bold"
          className="fill-emerald-700 dark:fill-emerald-300">
          Verification: {verification.a} × {verification.b} = {verification.prod} (mod {n})
          {' \u2194 '} ({verification.aP}×{verification.bP}, {verification.aQ}×{verification.bQ})
          = ({verification.prodP}, {verification.prodQ})
          {verification.mulPreserved ? ' \u2713' : ' \u2717'}
        </text>
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((pr, i) => (
            <ToggleButton
              pressed={i === presetIdx}
              onPressedChange={() => { setPresetIdx(i); setHoveredEl(null); }}
              key={pr.label}
              className="font-mono"
            >
              {pr.label}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Since gcd({p}, {q}) = 1, CRT gives an isomorphism Z/{n}Z {'\u2245'} Z/{p}Z {'\u00D7'} Z/{q}Z.
          Hover over elements to highlight the bijection.
        </p>
      </div>
    </div>
  );
}
