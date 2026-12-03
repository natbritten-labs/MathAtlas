'use client';

import React, { useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';
import { SvgMathText } from '@/components/shared/MathText';

const PRIMES = [2, 3, 5] as const;
const MAX_TERMS = 12;

export function DivergentRealsConvergentPAdics() {
  const [prime, setPrime] = useState<number>(2);
  const [termCount, setTermCount] = useState(1);

  // Partial sums: S_n = 1 + p + p^2 + ... + p^(n-1)
  const partialSums: number[] = [];
  let sum = 0;
  for (let i = 0; i < termCount; i++) {
    sum += Math.pow(prime, i);
    partialSums.push(sum);
  }

  // p-adic differences: |S_n - S_{n-1}|_p = |p^(n-1)|_p = p^(-(n-1))
  const padicDiffs: number[] = [];
  for (let i = 0; i < termCount; i++) {
    if (i === 0) {
      padicDiffs.push(1); // |S_0|_p = |1|_p = 1
    } else {
      padicDiffs.push(Math.pow(prime, -i)); // |p^i|_p = p^(-i)
    }
  }

  // The p-adic limit is 1/(1-p) = -1/(p-1)
  const padicLimit = -1 / (prime - 1);

  const handleAddTerm = useCallback(() => {
    if (termCount < MAX_TERMS) setTermCount((c) => c + 1);
  }, [termCount]);

  const handleReset = useCallback(() => {
    setTermCount(1);
    setPrime(2);
  }, []);

  // Real number line scaling
  const maxRealSum = partialSums.length > 0 ? partialSums[partialSums.length - 1] : 1;
  const realScale = Math.max(maxRealSum * 1.15, 2);

  // SVG dimensions
  const svgWidth = 340;
  const svgHeight = 180;
  const marginLeft = 30;
  const marginRight = 20;
  const plotWidth = svgWidth - marginLeft - marginRight;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Divergent Reals, Convergent p-adics
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        The series 1 + p + p&sup2; + p&sup3; + ... diverges to infinity in the real numbers,
        but converges to 1/(1 &minus; p) = {padicLimit.toFixed(4)} in the p-adic numbers.
        Add terms to watch both behaviors.
      </p>

      {/* Controls */}
      <div className="flex flex-wrap items-end gap-4 mb-6">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Prime p
          </label>
          <div className="flex gap-1.5">
            {PRIMES.map((p) => (
              <button
                key={p}
                onClick={() => { setPrime(p); setTermCount(1); }}
                className={`w-10 h-10 rounded-lg text-sm font-semibold transition-all ${
                  prime === p
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-foreground/80 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <ActionButton
          primary
          size="default"
          onClick={handleAddTerm}
          disabled={termCount >= MAX_TERMS}
          className="font-semibold"
        >
          Add Term ({termCount}/{MAX_TERMS})
        </ActionButton>
      </div>

      {/* Current series display */}
      <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg font-mono text-sm text-foreground/80 overflow-x-auto">
        <span className="text-module font-bold">S</span>
        <sub>{termCount}</sub> ={' '}
        {Array.from({ length: termCount }, (_, i) => (
          <span key={i}>
            {i > 0 && ' + '}
            <span className={i === termCount - 1 ? 'text-module font-bold' : ''}>
              {prime}<sup>{i}</sup>
            </span>
          </span>
        ))}
        {' = '}
        <span className="font-bold">{partialSums[partialSums.length - 1]}</span>
      </div>

      {/* Side by side visualizations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Real number line */}
        <div>
          <h4 className="text-sm font-semibold text-foreground/80 mb-2 text-center">
            In R: Diverges
          </h4>
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full bg-gray-50 dark:bg-gray-700/30 rounded-lg">
            {/* Axis */}
            <line
              x1={marginLeft} y1={svgHeight / 2}
              x2={svgWidth - marginRight} y2={svgHeight / 2}
              stroke="currentColor" strokeWidth={1.5} className="text-muted-foreground"
            />
            {/* Arrow */}
            <polygon
              points={`${svgWidth - marginRight},${svgHeight / 2} ${svgWidth - marginRight - 8},${svgHeight / 2 - 4} ${svgWidth - marginRight - 8},${svgHeight / 2 + 4}`}
              fill="currentColor" className="text-muted-foreground"
            />
            {/* Origin tick */}
            <line
              x1={marginLeft} y1={svgHeight / 2 - 6}
              x2={marginLeft} y2={svgHeight / 2 + 6}
              stroke="currentColor" strokeWidth={1.5} className="text-muted-foreground"
            />
            <text x={marginLeft} y={svgHeight / 2 + 18} textAnchor="middle" fontSize={10} fill="currentColor" className="text-muted-foreground">0</text>
            {/* Scale label */}
            <text x={svgWidth - marginRight} y={svgHeight / 2 + 18} textAnchor="end" fontSize={10} fill="currentColor" className="text-muted-foreground">
              {realScale >= 1000 ? realScale.toExponential(0) : Math.round(realScale)}
            </text>

            {/* Partial sum dots */}
            {partialSums.map((s, i) => {
              const x = marginLeft + (s / realScale) * plotWidth;
              const isLatest = i === partialSums.length - 1;
              return (
                <g key={i}>
                  <circle
                    cx={x} cy={svgHeight / 2}
                    r={isLatest ? 6 : 4}
                    fill={isLatest ? '#f59e0b' : '#fbbf24'}
                    stroke={isLatest ? '#d97706' : '#f59e0b'}
                    strokeWidth={isLatest ? 2 : 1}
                    opacity={0.5 + 0.5 * (i / partialSums.length)}
                  />
                  {isLatest && (
                    <text x={x} y={svgHeight / 2 - 14} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#d97706">
                      {s}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Arrow showing growth */}
            {partialSums.length >= 2 && (
              <text x={svgWidth / 2} y={24} textAnchor="middle" fontSize={12} fontWeight="bold" fill="#dc2626">
                Growing without bound
              </text>
            )}
          </svg>
        </div>

        {/* p-adic convergence */}
        <div>
          <h4 className="text-sm font-semibold text-foreground/80 mb-2 text-center">
            In Q<sub>{prime}</sub>: Converges
          </h4>
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full bg-gray-50 dark:bg-gray-700/30 rounded-lg">
            {/* Title */}
            <text x={svgWidth / 2} y={18} textAnchor="middle" fontSize={10} fill="currentColor" className="text-muted-foreground">
              <SvgMathText>{"|S_n − S_(n−1)|_p = |p^(n−1)|_p"}</SvgMathText>
            </text>

            {/* Bar chart of p-adic differences */}
            {padicDiffs.map((d, i) => {
              const barWidth = Math.max((plotWidth / MAX_TERMS) - 4, 12);
              const x = marginLeft + i * (plotWidth / MAX_TERMS) + 2;
              const maxBarHeight = svgHeight - 55;
              const barHeight = Math.max(d * maxBarHeight, 2);
              const y = svgHeight - 25 - barHeight;
              const isLatest = i === padicDiffs.length - 1;

              return (
                <g key={i}>
                  <rect
                    x={x} y={y}
                    width={barWidth} height={barHeight}
                    rx={2}
                    fill={isLatest ? '#f59e0b' : '#fcd34d'}
                    stroke={isLatest ? '#d97706' : '#fbbf24'}
                    strokeWidth={1}
                    opacity={0.6 + 0.4 * (i / padicDiffs.length)}
                  />
                  {/* Label for last few bars */}
                  {(i === 0 || isLatest) && (
                    <text
                      x={x + barWidth / 2} y={y - 4}
                      textAnchor="middle" fontSize={9} fill="currentColor"
                      className="text-muted-foreground"
                    >
                      {d >= 0.01 ? d.toFixed(2) : d.toExponential(0)}
                    </text>
                  )}
                  {/* Index label */}
                  <text
                    x={x + barWidth / 2} y={svgHeight - 12}
                    textAnchor="middle" fontSize={8} fill="currentColor"
                    className="text-muted-foreground"
                  >
                    {i}
                  </text>
                </g>
              );
            })}

            {/* Converging to 0 label */}
            {padicDiffs.length >= 2 && (
              <text x={svgWidth / 2} y={svgHeight - 1} textAnchor="middle" fontSize={10} fill="#059669" fontWeight="bold">
                Terms shrink to 0
              </text>
            )}
          </svg>
        </div>
      </div>

      {/* Summary table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">n</th>
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">Term p<sup>n</sup></th>
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">S<sub>n</sub> (real)</th>
              <th className="text-left py-1 px-2 text-muted-foreground font-medium">|p<sup>n</sup>|<sub>{prime}</sub></th>
            </tr>
          </thead>
          <tbody>
            {partialSums.map((s, i) => (
              <tr key={i} className={`border-b border-gray-100 dark:border-gray-700 ${i === termCount - 1 ? 'bg-primary/10' : ''}`}>
                <td className="py-1 px-2 font-mono text-foreground/80">{i}</td>
                <td className="py-1 px-2 font-mono text-foreground/80">{Math.pow(prime, i)}</td>
                <td className="py-1 px-2 font-mono text-foreground/80">{s}</td>
                <td className="py-1 px-2 font-mono text-foreground/80">
                  {prime}<sup>-{i}</sup> = {padicDiffs[i] >= 0.001 ? padicDiffs[i].toFixed(4) : padicDiffs[i].toExponential(1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
