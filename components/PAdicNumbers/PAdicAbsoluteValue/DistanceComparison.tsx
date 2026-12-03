'use client';

import React, { useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';

const GRID_SIZE = 12;
const PRIMES = [2, 3, 5] as const;

function computeValuation(n: number, p: number): number {
  if (n === 0) return Infinity;
  let val = 0;
  let m = Math.abs(n);
  while (m % p === 0) {
    val++;
    m = m / p;
  }
  return val;
}

function padicAbsoluteValue(n: number, p: number): number {
  if (n === 0) return 0;
  const v = computeValuation(n, p);
  return Math.pow(p, -v);
}

function realColorScale(value: number, maxValue: number): string {
  const t = value / maxValue;
  // dark (close) to bright (far)
  const r = Math.round(50 + t * 205);
  const g = Math.round(50 + t * 100);
  const b = Math.round(80 + t * 50);
  return `rgb(${r}, ${g}, ${b})`;
}

function padicColorScale(value: number): string {
  if (value === 0) return 'rgb(20, 20, 40)';
  // p-adic: values are powers of 1/p, so they cluster.
  // small = close (dark amber), large = far (bright amber)
  const t = Math.min(value, 1);
  const r = Math.round(40 + t * 215);
  const g = Math.round(30 + t * 140);
  const b = Math.round(10 + t * 20);
  return `rgb(${r}, ${g}, ${b})`;
}

export function DistanceComparison() {
  const [selectedPrime, setSelectedPrime] = useState<number>(2);
  const [hoveredCell, setHoveredCell] = useState<{
    row: number;
    col: number;
    side: 'real' | 'padic';
  } | null>(null);

  const handleReset = useCallback(() => {
    setSelectedPrime(2);
    setHoveredCell(null);
  }, []);

  const cellSize = 32;
  const labelSpace = 28;
  const svgWidth = cellSize * GRID_SIZE + labelSpace;
  const svgHeight = cellSize * GRID_SIZE + labelSpace;

  const maxRealDist = GRID_SIZE - 1;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Distance Comparison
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
        Compare real distance |a - b| with {selectedPrime}-adic distance |a - b|<sub>{selectedPrime}</sub> for
        integers 1 through {GRID_SIZE}. Darker cells mean the numbers are closer.
      </p>

      {/* Prime selector */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-sm font-medium text-foreground/80">Prime p:</span>
        <div className="flex gap-1">
          {PRIMES.map((p) => (
            <button
              key={p}
              onClick={() => {
                setSelectedPrime(p);
                setHoveredCell(null);
              }}
              className={`w-10 h-10 rounded-lg font-mono font-semibold text-sm transition-all ${
                selectedPrime === p
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'bg-gray-100 dark:bg-gray-600 text-foreground/80 hover:bg-amber-100 dark:hover:bg-amber-900/30'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Heatmaps side by side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Real distance heatmap */}
        <div>
          <p className="text-sm font-medium text-foreground/80 mb-2 text-center">
            Real distance |a - b|
          </p>
          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full max-w-[400px] mx-auto"
              aria-label="Real distance heatmap"
            >
              {/* Column labels */}
              {Array.from({ length: GRID_SIZE }, (_, j) => (
                <text
                  key={`col-r-${j}`}
                  x={labelSpace + j * cellSize + cellSize / 2}
                  y={labelSpace - 6}
                  textAnchor="middle"
                  fontSize="8"
                  fontFamily="monospace"
                  className="fill-gray-500 dark:fill-gray-400"
                >
                  {j + 1}
                </text>
              ))}
              {/* Row labels + cells */}
              {Array.from({ length: GRID_SIZE }, (_, i) => (
                <g key={`row-r-${i}`}>
                  <text
                    x={labelSpace - 6}
                    y={labelSpace + i * cellSize + cellSize / 2 + 3}
                    textAnchor="end"
                    fontSize="8"
                    fontFamily="monospace"
                    className="fill-gray-500 dark:fill-gray-400"
                  >
                    {i + 1}
                  </text>
                  {Array.from({ length: GRID_SIZE }, (_, j) => {
                    const dist = Math.abs((i + 1) - (j + 1));
                    const isHovered =
                      hoveredCell?.side === 'real' &&
                      hoveredCell.row === i &&
                      hoveredCell.col === j;
                    return (
                      <rect
                        key={`cell-r-${i}-${j}`}
                        x={labelSpace + j * cellSize}
                        y={labelSpace + i * cellSize}
                        width={cellSize - 1}
                        height={cellSize - 1}
                        rx={2}
                        fill={realColorScale(dist, maxRealDist)}
                        stroke={isHovered ? '#f59e0b' : 'none'}
                        strokeWidth={isHovered ? 2 : 0}
                        className="cursor-pointer"
                        onMouseEnter={() =>
                          setHoveredCell({ row: i, col: j, side: 'real' })
                        }
                        onMouseLeave={() => setHoveredCell(null)}
                      />
                    );
                  })}
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* p-adic distance heatmap */}
        <div>
          <p className="text-sm font-medium text-foreground/80 mb-2 text-center">
            {selectedPrime}-adic distance |a - b|<sub>{selectedPrime}</sub>
          </p>
          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full max-w-[400px] mx-auto"
              aria-label="p-adic distance heatmap"
            >
              {/* Column labels */}
              {Array.from({ length: GRID_SIZE }, (_, j) => (
                <text
                  key={`col-p-${j}`}
                  x={labelSpace + j * cellSize + cellSize / 2}
                  y={labelSpace - 6}
                  textAnchor="middle"
                  fontSize="8"
                  fontFamily="monospace"
                  className="fill-gray-500 dark:fill-gray-400"
                >
                  {j + 1}
                </text>
              ))}
              {/* Row labels + cells */}
              {Array.from({ length: GRID_SIZE }, (_, i) => (
                <g key={`row-p-${i}`}>
                  <text
                    x={labelSpace - 6}
                    y={labelSpace + i * cellSize + cellSize / 2 + 3}
                    textAnchor="end"
                    fontSize="8"
                    fontFamily="monospace"
                    className="fill-gray-500 dark:fill-gray-400"
                  >
                    {i + 1}
                  </text>
                  {Array.from({ length: GRID_SIZE }, (_, j) => {
                    const diff = Math.abs((i + 1) - (j + 1));
                    const pDist = padicAbsoluteValue(diff, selectedPrime);
                    const isHovered =
                      hoveredCell?.side === 'padic' &&
                      hoveredCell.row === i &&
                      hoveredCell.col === j;
                    return (
                      <rect
                        key={`cell-p-${i}-${j}`}
                        x={labelSpace + j * cellSize}
                        y={labelSpace + i * cellSize}
                        width={cellSize - 1}
                        height={cellSize - 1}
                        rx={2}
                        fill={padicColorScale(pDist)}
                        stroke={isHovered ? '#f59e0b' : 'none'}
                        strokeWidth={isHovered ? 2 : 0}
                        className="cursor-pointer"
                        onMouseEnter={() =>
                          setHoveredCell({ row: i, col: j, side: 'padic' })
                        }
                        onMouseLeave={() => setHoveredCell(null)}
                      />
                    );
                  })}
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* Hover info */}
      <div className="mt-4 h-12 flex items-center justify-center">
        {hoveredCell ? (
          <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg px-4 py-2 text-sm font-mono text-foreground">
            {hoveredCell.side === 'real' ? (
              <span>
                |{hoveredCell.row + 1} - {hoveredCell.col + 1}| ={' '}
                {Math.abs(hoveredCell.row + 1 - (hoveredCell.col + 1))}
              </span>
            ) : (
              <span>
                |{hoveredCell.row + 1} - {hoveredCell.col + 1}|<sub>{selectedPrime}</sub> ={' '}
                {(() => {
                  const diff = Math.abs(hoveredCell.row + 1 - (hoveredCell.col + 1));
                  if (diff === 0) return '0';
                  const v = computeValuation(diff, selectedPrime);
                  if (v === 0) return '1';
                  return `1/${selectedPrime}${v > 1 ? `^${v}` : ''} = ${padicAbsoluteValue(diff, selectedPrime)}`;
                })()}
              </span>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            Hover over a cell to see the exact distance
          </p>
        )}
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center justify-center gap-6 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: 'rgb(50, 50, 80)' }} />
          <span>Close (small distance)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: 'rgb(255, 170, 30)' }} />
          <span>Far (large distance)</span>
        </div>
      </div>
    </div>
  );
}
