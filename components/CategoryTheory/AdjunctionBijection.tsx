'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface MorphismPair {
  id: number;
  leftLabel: string;
  rightLabel: string;
}

const INITIAL_PAIRS: MorphismPair[] = [
  { id: 1, leftLabel: 'f\u2081', rightLabel: 'f\u0303\u2081' },
  { id: 2, leftLabel: 'f\u2082', rightLabel: 'f\u0303\u2082' },
  { id: 3, leftLabel: 'f\u2083', rightLabel: 'f\u0303\u2083' },
];

/**
 * Demo 1: Adjunction Bijection
 * Shows Hom(F(A),B) ≅ Hom(A,G(B)) with golden bridges connecting adjunct pairs
 */
export function AdjunctionBijection() {
  const [pairs, setPairs] = useState<MorphismPair[]>(INITIAL_PAIRS);
  const [hoveredPair, setHoveredPair] = useState<number | null>(null);
  const [nextId, setNextId] = useState(4);

  const addPair = () => {
    if (pairs.length >= 6) return;
    const n = nextId;
    setPairs(prev => [...prev, { id: n, leftLabel: `f\u2080${n}`, rightLabel: `f\u0303\u2080${n}` }]);
    setNextId(n + 1);
  };

  const removePair = () => {
    if (pairs.length <= 1) return;
    setPairs(prev => prev.slice(0, -1));
  };

  const leftX = 90;
  const rightX = 350;
  const startY = 40;
  const spacing = 45;

  return (
    <>
      <div className="flex gap-2 mb-4">
        <ActionButton primary size="default" onClick={addPair} disabled={pairs.length >= 6}>
          + Add Morphism Pair
        </ActionButton>
        <ActionButton
          primary
          tone="violet"
          size="default"
          onClick={removePair}
          disabled={pairs.length <= 1}
        >
          - Remove Pair
        </ActionButton>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox={`0 0 440 ${Math.max(startY * 2 + pairs.length * spacing, 140)}`} className="w-full h-auto">
          <defs>
            <filter id="adjGlow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>

          {/* Column headers */}
          <text x={leftX} y={25} textAnchor="middle" className="fill-indigo-700 dark:fill-indigo-300 text-xs font-bold">
            Hom(F(A), B)
          </text>
          <text x={rightX} y={25} textAnchor="middle" className="fill-violet-700 dark:fill-violet-300 text-xs font-bold">
            Hom(A, G(B))
          </text>

          {/* Bijection symbol */}
          <text x={220} y={25} textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-sm font-bold">
            &cong;
          </text>

          {/* Golden bridges connecting pairs */}
          {pairs.map((pair, i) => {
            const y = startY + i * spacing;
            const isHovered = hoveredPair === pair.id;
            return (
              <g key={pair.id}>
                {/* Bridge line */}
                <path
                  d={`M ${leftX + 30} ${y + 12} C ${220} ${y - 10}, ${220} ${y + 34}, ${rightX - 30} ${y + 12}`}
                  fill="none"
                  stroke={isHovered ? '#f59e0b' : '#d4a574'}
                  strokeWidth={isHovered ? 2.5 : 1.5}
                  strokeDasharray={isHovered ? 'none' : '4,3'}
                  opacity={hoveredPair !== null && !isHovered ? 0.2 : 0.8}
                  filter={isHovered ? 'url(#adjGlow)' : undefined}
                />
                {isHovered && (
                  <text x={220} y={y + 8} textAnchor="middle" className="fill-amber-600 dark:fill-amber-400 text-[9px] font-bold">
                    adjunct
                  </text>
                )}
              </g>
            );
          })}

          {/* Left column morphisms */}
          {pairs.map((pair, i) => {
            const y = startY + i * spacing;
            const isHovered = hoveredPair === pair.id;
            return (
              <g key={`left-${pair.id}`}
                onMouseEnter={() => setHoveredPair(pair.id)}
                onMouseLeave={() => setHoveredPair(null)}
                className="cursor-pointer">
                <rect x={leftX - 40} y={y} width={80} height={24} rx={6}
                  className={isHovered ? 'fill-indigo-500' : 'fill-indigo-400 dark:fill-indigo-600'}
                  opacity={hoveredPair !== null && !isHovered ? 0.4 : 1} />
                <text x={leftX} y={y + 16} textAnchor="middle"
                  className="fill-white text-[11px] font-semibold">
                  {pair.leftLabel} : F(A)&rarr;B
                </text>
              </g>
            );
          })}

          {/* Right column morphisms */}
          {pairs.map((pair, i) => {
            const y = startY + i * spacing;
            const isHovered = hoveredPair === pair.id;
            return (
              <g key={`right-${pair.id}`}
                onMouseEnter={() => setHoveredPair(pair.id)}
                onMouseLeave={() => setHoveredPair(null)}
                className="cursor-pointer">
                <rect x={rightX - 45} y={y} width={90} height={24} rx={6}
                  className={isHovered ? 'fill-violet-500' : 'fill-violet-400 dark:fill-violet-600'}
                  opacity={hoveredPair !== null && !isHovered ? 0.4 : 1} />
                <text x={rightX} y={y + 16} textAnchor="middle"
                  className="fill-white text-[11px] font-semibold">
                  {pair.rightLabel} : A&rarr;G(B)
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="text-center text-sm text-muted-foreground mb-4">
        {pairs.length} morphism pair{pairs.length !== 1 ? 's' : ''} shown &mdash; hover to highlight adjuncts
      </div>

    </>
  );
}
