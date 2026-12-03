'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

const ALL_COINS = [1, 5, 10, 25] as const;
const COIN_LABELS: Record<number, string> = { 1: '1¢', 5: '5¢', 10: '10¢', 25: '25¢' };

function countWays(coins: number[], target: number): number[][] {
  if (target === 0) return [coins.map(() => 0)];
  const results: number[][] = [];
  const counts = new Array(coins.length).fill(0);

  const recurse = (idx: number, remaining: number) => {
    if (remaining === 0) {
      results.push([...counts]);
      return;
    }
    if (idx >= coins.length || remaining < 0) return;
    const maxCount = Math.floor(remaining / coins[idx]);
    for (let c = maxCount; c >= 0; c--) {
      counts[idx] = c;
      recurse(idx + 1, remaining - c * coins[idx]);
    }
    counts[idx] = 0;
  };
  recurse(0, target);
  return results;
}

export function CoinChangeDemo() {
  const [enabledCoins, setEnabledCoins] = useState<Set<number>>(new Set([1, 5, 10, 25]));
  const [target, setTarget] = useState(12);
  const [highlightIdx, setHighlightIdx] = useState(-1);

  const coins = useMemo(() => ALL_COINS.filter(c => enabledCoins.has(c)), [enabledCoins]);
  const ways = useMemo(() => countWays(coins, target), [coins, target]);

  const toggleCoin = useCallback((c: number) => {
    setEnabledCoins(prev => {
      const next = new Set(prev);
      if (next.has(c)) { if (next.size > 1) next.delete(c); }
      else next.add(c);
      return next;
    });
    setHighlightIdx(-1);
  }, []);

  const svgW = 700;
  const listItemH = 28;
  const maxVisible = Math.min(ways.length, 40);
  const listH = maxVisible * listItemH;
  const svgH = 160 + listH + 40;

  const gfTerms = coins.map(c => c === 1 ? '1/(1−x)' : `1/(1−x^${c})`).join(' × ');

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ maxWidth: '100%' }}>
        <rect width={svgW} height={svgH} fill="#0a0a1a" />

        <text x={svgW / 2} y={24} textAnchor="middle" fill="#e2e8f0" fontSize="14" fontFamily="sans-serif" fontWeight="bold">
          Coin Change via Generating Functions
        </text>

        {/* GF formula */}
        <text x={svgW / 2} y={50} textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily="sans-serif">
          Generating function:
        </text>
        <text x={svgW / 2} y={70} textAnchor="middle" fill="#f97316" fontSize="12" fontFamily="monospace">
          G(x) = <SvgMathText>{gfTerms}</SvgMathText>
        </text>

        {/* Result count */}
        <text x={svgW / 2} y={100} textAnchor="middle" fill="#e2e8f0" fontSize="13" fontFamily="sans-serif">
          <SvgMathText>{`[x^{${target}}] G(x)`}</SvgMathText> = <tspan fill="#f97316" fontWeight="bold" fontSize="16">{ways.length}</tspan> way{ways.length !== 1 ? 's' : ''} to make {target}¢
        </text>

        {/* Separator */}
        <line x1={20} y1={115} x2={svgW - 20} y2={115} stroke="#334155" strokeWidth={0.5} />

        <text x={20} y={135} fill="#94a3b8" fontSize="11" fontFamily="sans-serif">
          All combinations<SvgMathText>{ways.length > maxVisible ? ` (showing ${maxVisible} of ${ways.length})` : ''}</SvgMathText>:
        </text>

        {/* Combinations list */}
        {ways.slice(0, maxVisible).map((combo, wi) => {
          const y = 150 + wi * listItemH;
          const isHighlighted = wi === highlightIdx;
          const parts = combo.map((count, ci) => count > 0 ? `${count}×${COIN_LABELS[coins[ci]]}` : null).filter(Boolean);
          const label = parts.join(' + ') + ` = ${target}¢`;

          return (
            <g key={wi} onClick={() => setHighlightIdx(wi === highlightIdx ? -1 : wi)} style={{ cursor: 'pointer' }}>
              <rect x={20} y={y - 2} width={svgW - 40} height={listItemH - 4} rx={3}
                fill={isHighlighted ? '#f9731630' : 'transparent'}
                stroke={isHighlighted ? '#f97316' : 'transparent'} strokeWidth={1} />
              <text x={36} y={y + 14} fill="#64748b" fontSize="10" fontFamily="monospace">
                {wi + 1}.
              </text>
              <text x={60} y={y + 14} fill={isHighlighted ? '#f97316' : '#e2e8f0'} fontSize="11" fontFamily="monospace">
                <SvgMathText>{label}</SvgMathText>
              </text>
              {/* Visual coins */}
              {(() => {
                let cx = 420;
                const circles: React.ReactNode[] = [];
                combo.forEach((count, ci) => {
                  for (let c = 0; c < Math.min(count, 15); c++) {
                    circles.push(
                      <circle key={`${ci}-${c}`} cx={cx} cy={y + 11} r={5}
                        fill={['#f97316', '#fb923c', '#fdba74', '#fbbf24'][ci]} />
                    );
                    cx += 13;
                  }
                  if (count > 15) {
                    circles.push(
                      <text key={`${ci}-more`} x={cx} y={y + 14} fill="#94a3b8" fontSize="9" fontFamily="sans-serif">+{count - 15}</text>
                    );
                    cx += 20;
                  }
                });
                return circles;
              })()}
            </g>
          );
        })}
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="text-sm font-medium text-foreground/80">Coins:</span>
          {ALL_COINS.map(c => (
            <label key={c} className="flex items-center gap-1.5 text-sm text-foreground/80 cursor-pointer">
              <input
                type="checkbox"
                checked={enabledCoins.has(c)}
                onChange={() => toggleCoin(c)}
                className="accent-primary"
              />
              <MathText>{COIN_LABELS[c]}</MathText>
            </label>
          ))}
        </div>
        <div className="flex-1 min-w-[180px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Target amount: {target}¢
          </label>
          <RangeInput
            min={1}
            max={50}
            value={target}
            onChange={e => { setTarget(Number(e.target.value)); setHighlightIdx(-1); }}
            className="w-full"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Each coin denomination contributes a factor 1/(1-x<sup>d</sup>). The coefficient of x<sup>n</sup> in the product counts the number of ways.
        </p>
      </div>
    </div>
  );
}
