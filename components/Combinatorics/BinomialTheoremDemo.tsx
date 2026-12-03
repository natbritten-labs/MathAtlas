'use client';

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1);
  return Math.round(r);
}

function superscript(exp: number): string {
  if (exp === 0) return '';
  if (exp === 1) return '';
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  return String(exp).split('').map(d => digits[parseInt(d)]).join('');
}

export function BinomialTheoremDemo() {
  const [n, setN] = useState(4);
  const [highlighted, setHighlighted] = useState<number | null>(null);
  const [autoPlay, setAutoPlay] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const terms = useMemo(() => {
    return Array.from({ length: n + 1 }, (_, k) => ({
      k,
      coeff: choose(n, k),
      aPow: n - k,
      bPow: k,
    }));
  }, [n]);

  useEffect(() => {
    if (!autoPlay) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    setHighlighted(0);
    intervalRef.current = setInterval(() => {
      setHighlighted(prev => {
        if (prev === null || prev >= n) {
          setAutoPlay(false);
          return null;
        }
        return prev + 1;
      });
    }, 800);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [autoPlay, n]);

  const handleTermClick = useCallback((k: number) => {
    setAutoPlay(false);
    setHighlighted(prev => prev === k ? null : k);
  }, []);

  const svgW = 700;
  const triangleRows = n + 1;
  const cellR = 18;
  const gapX = cellR * 2.6;
  const gapY = cellR * 2.4;
  const triangleH = triangleRows * gapY + 20;
  const formulaY = 40;
  const expansionY = 80;
  const triangleStartY = 140;
  const svgH = triangleStartY + triangleH + 20;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ maxWidth: '100%' }}>
        <rect width={svgW} height={svgH} fill="#0a0a1a" />

        {/* Formula */}
        <text x={svgW / 2} y={formulaY} textAnchor="middle" fill="#e2e8f0" fontSize="15" fontFamily="serif">
          (a + b){superscript(n)} = {'Σ'} C({n},k) a{superscript(0)}{'...'} — expand below
        </text>
        <text x={svgW / 2} y={formulaY} textAnchor="middle" fill="#e2e8f0" fontSize="14" fontFamily="monospace">
          (a + b){superscript(n)} = {terms.map(t => {
            const parts: string[] = [];
            if (t.coeff !== 1 || (t.aPow === 0 && t.bPow === 0)) parts.push(String(t.coeff));
            if (t.aPow > 0) parts.push('a' + superscript(t.aPow));
            if (t.bPow > 0) parts.push('b' + superscript(t.bPow));
            return parts.join('');
          }).join(' + ')}
        </text>

        {/* Expansion terms */}
        {terms.map((t, i) => {
          const termW = svgW / (n + 2);
          const tx = termW * (i + 0.5) + termW * 0.25;
          const isHighlighted = highlighted === i;

          const label = (() => {
            const parts: string[] = [];
            if (t.coeff !== 1 || (t.aPow === 0 && t.bPow === 0)) parts.push(String(t.coeff));
            if (t.aPow > 0) parts.push(`a${superscript(t.aPow)}`);
            if (t.bPow > 0) parts.push(`b${superscript(t.bPow)}`);
            return parts.join('');
          })();

          return (
            <g key={i} onClick={() => handleTermClick(i)} style={{ cursor: 'pointer' }}>
              <rect
                x={tx - termW * 0.4}
                y={expansionY - 16}
                width={termW * 0.8}
                height={32}
                rx={6}
                fill={isHighlighted ? '#f97316' : '#1e293b'}
                stroke={isHighlighted ? '#fb923c' : '#334155'}
                strokeWidth={isHighlighted ? 2 : 1}
              />
              <text x={tx} y={expansionY} textAnchor="middle" dominantBaseline="middle" fill={isHighlighted ? '#0a0a1a' : '#e2e8f0'} fontSize="13" fontFamily="monospace" fontWeight={isHighlighted ? 'bold' : 'normal'}>
                {label}
              </text>
              {i < n && (
                <text x={tx + termW * 0.45} y={expansionY} textAnchor="middle" dominantBaseline="middle" fill="#64748b" fontSize="14">+</text>
              )}
            </g>
          );
        })}

        {/* Separator */}
        <text x={svgW / 2} y={triangleStartY - 15} textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily="sans-serif">
          Pascal&apos;s Triangle — row {n} provides the coefficients
        </text>

        {/* Pascal's Triangle */}
        {Array.from({ length: triangleRows }, (_, row) => {
          const rowWidth = row * gapX;
          const startX = svgW / 2 - rowWidth / 2;
          return Array.from({ length: row + 1 }, (_, k) => {
            const cx = startX + k * gapX;
            const cy = triangleStartY + row * gapY + 10;
            const val = choose(row, k);
            const isActiveRow = row === n;
            const isActiveCell = isActiveRow && highlighted === k;
            const isRowHighlight = isActiveRow && highlighted === null;

            let fill = '#1a1a2e';
            let textFill = '#64748b';
            if (isActiveCell) { fill = '#f97316'; textFill = '#0a0a1a'; }
            else if (isActiveRow || isRowHighlight) { fill = '#1e293b'; textFill = '#e2e8f0'; }

            return (
              <g key={`${row}-${k}`}>
                <circle cx={cx} cy={cy} r={cellR} fill={fill} stroke={isActiveCell ? '#fb923c' : isActiveRow ? '#475569' : '#1e293b'} strokeWidth={isActiveCell ? 2.5 : 1} />
                <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fill={textFill} fontSize={val > 99 ? 8 : 11} fontFamily="monospace">
                  {val}
                </text>
              </g>
            );
          });
        })}
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-6 flex-wrap">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Power n = {n}
            </label>
            <RangeInput min={1} max={8} value={n} onChange={e => { setN(Number(e.target.value)); setHighlighted(null); setAutoPlay(false); }} className="w-full" />
          </div>
          <ActionButton primary size="default" onClick={() => setAutoPlay(true)}>
            Auto-play
          </ActionButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Click any term to highlight it and its Pascal&apos;s triangle entry. Use auto-play to step through each term.
        </p>
      </div>
    </div>
  );
}
