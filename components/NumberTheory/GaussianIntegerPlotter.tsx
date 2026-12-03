'use client';

import React, { useState, useMemo } from 'react';
import { isGaussianPrime, gaussianNorm } from '@/lib/number-theory/quadratic-residues';
import { RangeInput } from '@/components/shared/DemoControls';

export function GaussianIntegerPlotter() {
  const [gridRange, setGridRange] = useState(10);
  const [highlightMode, setHighlightMode] = useState<'primes' | 'norms'>('primes');
  const [selected, setSelected] = useState<{ re: number; im: number } | null>(null);

  const points = useMemo(() => {
    const pts: Array<{ re: number; im: number; isPrime: boolean; norm: number }> = [];
    for (let a = -gridRange; a <= gridRange; a++) {
      for (let b = -gridRange; b <= gridRange; b++) {
        if (a === 0 && b === 0) continue;
        const z = { re: a, im: b };
        pts.push({
          ...z,
          isPrime: isGaussianPrime(z),
          norm: gaussianNorm(z),
        });
      }
    }
    return pts;
  }, [gridRange]);

  const svgSize = 500;
  const pad = 30;
  const plotSize = svgSize - 2 * pad;
  const scale = plotSize / (2 * gridRange);

  const toSvgX = (re: number) => pad + (re + gridRange) * scale;
  const toSvgY = (im: number) => pad + (gridRange - im) * scale;

  const selectedInfo = useMemo(() => {
    if (!selected) return null;
    const z = selected;
    const norm = gaussianNorm(z);
    const isPrime = isGaussianPrime(z);
    return { z, norm, isPrime };
  }, [selected]);

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-center">
        <label className="flex items-center gap-2 text-sm text-foreground/80">
          Range: {gridRange}
          <RangeInput min={5} max={20} value={gridRange} onChange={(e) => setGridRange(Number(e.target.value))} className="w-24" />
        </label>
        <select
          value={highlightMode}
          onChange={(e) => setHighlightMode(e.target.value as 'primes' | 'norms')}
          className="px-3 py-1.5 text-sm border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground"
        >
          <option value="primes">Gaussian primes</option>
          <option value="norms">Color by norm</option>
        </select>
      </div>

      <div className="flex justify-center">
        <svg viewBox={`0 0 ${svgSize} ${svgSize}`} className="w-full max-w-[500px]">
          {/* Axes */}
          <line x1={toSvgX(-gridRange)} y1={toSvgY(0)} x2={toSvgX(gridRange)} y2={toSvgY(0)} stroke="currentColor" opacity={0.15} />
          <line x1={toSvgX(0)} y1={toSvgY(-gridRange)} x2={toSvgX(0)} y2={toSvgY(gridRange)} stroke="currentColor" opacity={0.15} />

          {/* Axis labels */}
          <text x={toSvgX(gridRange) - 5} y={toSvgY(0) - 8} textAnchor="end" className="fill-gray-400 text-[10px]">Re</text>
          <text x={toSvgX(0) + 8} y={toSvgY(gridRange) + 12} textAnchor="start" className="fill-gray-400 text-[10px]">Im</text>

          {/* Points */}
          {points.map((pt, i) => {
            let fill: string;
            let opacity = 0.6;
            let r = 3;

            if (highlightMode === 'primes') {
              if (pt.isPrime) {
                fill = '#f59e0b';
                opacity = 0.9;
                r = 4;
              } else {
                fill = '#9ca3af';
                opacity = 0.2;
                r = 2;
              }
            } else {
              // Color by norm (hue)
              const hue = (pt.norm * 37) % 360;
              fill = `hsl(${hue}, 70%, 50%)`;
              opacity = 0.6;
            }

            const isSelected = selected?.re === pt.re && selected?.im === pt.im;

            return (
              <circle
                key={i}
                cx={toSvgX(pt.re)}
                cy={toSvgY(pt.im)}
                r={isSelected ? 6 : r}
                fill={fill}
                opacity={isSelected ? 1 : opacity}
                stroke={isSelected ? '#f59e0b' : 'none'}
                strokeWidth={isSelected ? 2 : 0}
                onClick={() => setSelected(isSelected ? null : { re: pt.re, im: pt.im })}
                className="cursor-pointer"
              />
            );
          })}

          {/* Unit circle reference */}
          <circle cx={toSvgX(0)} cy={toSvgY(0)} r={scale} fill="none" stroke="currentColor" opacity={0.08} strokeWidth={0.5} />
        </svg>
      </div>

      {/* Info panel */}
      {selectedInfo && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-sm">
          <span className="font-mono font-bold">
            z = {selectedInfo.z.re}{selectedInfo.z.im >= 0 ? ' + ' : ' - '}{Math.abs(selectedInfo.z.im)}i
          </span>
          <span className="mx-2 text-gray-400">|</span>
          <span>N(z) = {selectedInfo.norm}</span>
          <span className="mx-2 text-gray-400">|</span>
          <span className={selectedInfo.isPrime ? 'text-module font-bold' : 'text-gray-500'}>
            {selectedInfo.isPrime ? 'Gaussian prime' : 'Not a Gaussian prime'}
          </span>
        </div>
      )}

      <p className="text-xs text-muted-foreground text-center">
        A prime p is a sum of two squares iff p = 2 or p ≡ 1 (mod 4). Such primes split in Z[i]; primes ≡ 3 (mod 4) remain prime.
      </p>
    </div>
  );
}
