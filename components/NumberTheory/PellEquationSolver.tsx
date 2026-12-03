'use client';

import React, { useState, useMemo } from 'react';
import { sqrtContinuedFraction, solvePell, pellSolutions } from '@/lib/number-theory/continued-fractions';
import { RangeInput } from '@/components/shared/DemoControls';

// Non-squares up to 100
const NON_SQUARES = Array.from({ length: 100 }, (_, i) => i + 2)
  .filter(n => { const s = Math.floor(Math.sqrt(n)); return s * s !== n; });

export function PellEquationSolver() {
  const [D, setD] = useState(2);
  const [solutionCount, setSolutionCount] = useState(5);

  const cf = useMemo(() => sqrtContinuedFraction(D), [D]);
  const fundamental = useMemo(() => solvePell(D), [D]);
  const solutions = useMemo(() => pellSolutions(D, solutionCount), [D, solutionCount]);

  // SVG hyperbola plot
  const svgW = 450;
  const svgH = 300;
  const pad = { top: 20, right: 20, bottom: 30, left: 40 };

  const maxX = Math.max(...solutions.map(s => s.x), 10);
  const maxY = Math.max(...solutions.map(s => s.y), 10);
  const plotScale = Math.max(maxX, maxY) * 1.2;

  const scaleX = (x: number) => pad.left + ((x / plotScale + 0.05) * (svgW - pad.left - pad.right));
  const scaleY = (y: number) => svgH - pad.bottom - ((y / plotScale + 0.05) * (svgH - pad.top - pad.bottom));

  // Hyperbola curve x² - Dy² = 1 => y = sqrt((x²-1)/D)
  const hyperbolaPoints = useMemo(() => {
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= 200; i++) {
      const x = 1 + (i / 200) * (plotScale - 1);
      const ySquared = (x * x - 1) / D;
      if (ySquared >= 0) {
        pts.push({ x, y: Math.sqrt(ySquared) });
      }
    }
    return pts;
  }, [D, plotScale]);

  return (
    <div className="bg-card rounded-xl shadow-md p-6 space-y-4">
      <div className="flex flex-wrap gap-4 items-end">
        <label className="space-y-1">
          <span className="text-sm font-medium text-foreground/80">D</span>
          <select
            value={D}
            onChange={(e) => setD(Number(e.target.value))}
            className="block px-3 py-2 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground"
          >
            {NON_SQUARES.slice(0, 40).map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Solutions: {solutionCount}
          <RangeInput min={1} max={8} value={solutionCount} onChange={(e) => setSolutionCount(Number(e.target.value))} className="w-20" />
        </label>
      </div>

      {/* CF of sqrt(D) */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 text-sm">
        <span className="text-muted-foreground">√{D} = </span>
        <span className="font-mono text-module">
          [{cf.integerPart}; {cf.coefficients.join(', ')}]
        </span>
        {cf.isRepeating && (
          <span className="text-xs text-gray-400 ml-2">(period {cf.period})</span>
        )}
      </div>

      {/* Fundamental solution */}
      <div className="bg-primary/10 rounded-lg p-3 text-center">
        <div className="text-xs text-muted-foreground mb-1">Fundamental solution</div>
        <div className="text-lg font-mono font-bold text-module">
          x = {fundamental.x}, y = {fundamental.y}
        </div>
        <div className="text-xs text-muted-foreground mt-1">
          {fundamental.x}² - {D} × {fundamental.y}² = {fundamental.x * fundamental.x - D * fundamental.y * fundamental.y}
        </div>
      </div>

      {/* Hyperbola plot */}
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-w-md mx-auto">
        <line x1={pad.left} y1={svgH - pad.bottom} x2={svgW - pad.right} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />
        <line x1={pad.left} y1={pad.top} x2={pad.left} y2={svgH - pad.bottom} stroke="currentColor" opacity={0.2} />

        {/* Hyperbola */}
        <polyline
          points={hyperbolaPoints.map(p => `${scaleX(p.x)},${scaleY(p.y)}`).join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth={1}
          opacity={0.2}
        />

        {/* Solutions */}
        {solutions.map((sol, i) => (
          <g key={i}>
            <circle
              cx={scaleX(sol.x)}
              cy={scaleY(sol.y)}
              r={i === 0 ? 6 : 4}
              className={i === 0 ? 'fill-amber-500' : 'fill-blue-500'}
              opacity={0.8}
            />
            {i < 4 && (
              <text
                x={scaleX(sol.x) + 8}
                y={scaleY(sol.y) - 6}
                className="fill-gray-500 dark:fill-gray-400 text-[8px] font-mono"
              >
                ({sol.x},{sol.y})
              </text>
            )}
          </g>
        ))}
      </svg>

      {/* Solutions table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border">
              <th className="px-2 py-1 text-left text-gray-500">#</th>
              <th className="px-2 py-1 text-right text-gray-500">x</th>
              <th className="px-2 py-1 text-right text-gray-500">y</th>
              <th className="px-2 py-1 text-right text-gray-500">x² - {D}y²</th>
            </tr>
          </thead>
          <tbody>
            {solutions.map((sol, i) => (
              <tr key={i} className="border-b border-gray-100 dark:border-gray-700/50">
                <td className="px-2 py-0.5 text-gray-400">{i + 1}</td>
                <td className="px-2 py-0.5 text-right font-mono text-module">{sol.x}</td>
                <td className="px-2 py-0.5 text-right font-mono text-blue-600 dark:text-blue-400">{sol.y}</td>
                <td className="px-2 py-0.5 text-right font-mono text-green-600 dark:text-green-400">
                  {sol.x * sol.x - D * sol.y * sol.y}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
