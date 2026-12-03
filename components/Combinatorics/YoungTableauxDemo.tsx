'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const SHAPES: { label: string; parts: number[] }[] = [
  { label: '(3,2)', parts: [3, 2] },
  { label: '(3,2,1)', parts: [3, 2, 1] },
  { label: '(4,2)', parts: [4, 2] },
  { label: '(4,3,1)', parts: [4, 3, 1] },
  { label: '(4,2,1)', parts: [4, 2, 1] },
  { label: '(3,3)', parts: [3, 3] },
];

function hookLength(parts: number[], r: number, c: number): number {
  const arm = parts[r] - c - 1;
  let leg = 0;
  for (let i = r + 1; i < parts.length; i++) {
    if (parts[i] > c) leg++;
  }
  return arm + leg + 1;
}

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function countSYT(parts: number[]): number {
  const n = parts.reduce((a, b) => a + b, 0);
  let hookProd = 1;
  for (let r = 0; r < parts.length; r++) {
    for (let c = 0; c < parts[r]; c++) {
      hookProd *= hookLength(parts, r, c);
    }
  }
  return Math.round(factorial(n) / hookProd);
}

export function YoungTableauxDemo() {
  const [shapeIdx, setShapeIdx] = useState(0);
  const [filling, setFilling] = useState<(number | null)[][]>([]);
  const [nextNum, setNextNum] = useState(1);
  const [showHooks, setShowHooks] = useState(false);
  const [flashCell, setFlashCell] = useState<string | null>(null);

  const shape = SHAPES[shapeIdx];
  const parts = shape.parts;
  const totalCells = useMemo(() => parts.reduce((a, b) => a + b, 0), [parts]);
  const sytCount = useMemo(() => countSYT(parts), [parts]);

  const resetFilling = useCallback((p: number[]) => {
    setFilling(p.map(count => Array(count).fill(null)));
    setNextNum(1);
    setFlashCell(null);
  }, []);

  const handleShapeChange = useCallback((idx: number) => {
    setShapeIdx(idx);
    resetFilling(SHAPES[idx].parts);
    setShowHooks(false);
  }, [resetFilling]);

  // Initialize on mount
  useMemo(() => {
    if (filling.length === 0) resetFilling(parts);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const isValidPlacement = useCallback((r: number, c: number): boolean => {
    if (!filling[r] || filling[r][c] !== null) return false;
    // Left neighbor must be filled and smaller
    if (c > 0 && (filling[r][c - 1] === null)) return false;
    // Top neighbor must be filled and smaller
    if (r > 0 && c < (filling[r - 1]?.length || 0) && filling[r - 1][c] === null) return false;
    return true;
  }, [filling]);

  const handleCellClick = useCallback((r: number, c: number) => {
    if (nextNum > totalCells) return;
    if (!isValidPlacement(r, c)) {
      setFlashCell(`${r}-${c}`);
      setTimeout(() => setFlashCell(null), 400);
      return;
    }
    setFilling(prev => {
      const next = prev.map(row => [...row]);
      next[r][c] = nextNum;
      return next;
    });
    setNextNum(prev => prev + 1);
  }, [nextNum, totalCells, isValidPlacement]);

  const cellSize = 48;
  const maxCols = parts[0] || 1;
  const svgW = maxCols * cellSize + 20;
  const svgH = parts.length * cellSize + 20;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="bg-[#0a0a1a] p-4 flex flex-col items-center min-h-[300px] justify-center">
        <div className="flex items-center gap-4 mb-3">
          <span className="text-sm text-gray-300">
            {nextNum <= totalCells
              ? `Place number ${nextNum}`
              : <span className="text-green-400 font-bold">Complete!</span>}
          </span>
          <span className="text-sm font-mono text-orange-400">
            Standard Young tableaux: {sytCount}
          </span>
        </div>
        <svg width={svgW} height={svgH} style={{ maxWidth: '100%' }}>
          {parts.map((count, r) =>
            Array.from({ length: count }, (_, c) => {
              const x = 10 + c * cellSize;
              const y = 10 + r * cellSize;
              const key = `${r}-${c}`;
              const val = filling[r]?.[c] ?? null;
              const isFlash = flashCell === key;
              const hookVal = hookLength(parts, r, c);
              return (
                <g key={key} onClick={() => handleCellClick(r, c)} style={{ cursor: val === null && nextNum <= totalCells ? 'pointer' : 'default' }}>
                  <rect
                    x={x} y={y}
                    width={cellSize - 2} height={cellSize - 2}
                    rx={4}
                    fill={isFlash ? '#ef4444' : val !== null ? '#f97316' : '#1e293b'}
                    opacity={isFlash ? 0.8 : val !== null ? 0.7 : 0.5}
                    stroke={isFlash ? '#ef4444' : '#374151'}
                    strokeWidth={1.5}
                  />
                  {val !== null && (
                    <text x={x + cellSize / 2 - 1} y={y + cellSize / 2 + 1}
                      textAnchor="middle" dominantBaseline="middle"
                      fill="white" fontSize={18} fontWeight="bold">
                      {val}
                    </text>
                  )}
                  {showHooks && val === null && (
                    <text x={x + cellSize / 2 - 1} y={y + cellSize / 2 + 1}
                      textAnchor="middle" dominantBaseline="middle"
                      fill="#fbbf24" fontSize={13} opacity={0.7}>
                      {hookVal}
                    </text>
                  )}
                </g>
              );
            })
          )}
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-sm text-foreground/80">Shape:</span>
          {SHAPES.map((s, i) => (
            <ToggleButton
              pressed={i === shapeIdx}
              onPressedChange={() => handleShapeChange(i)}
              key={i}
              className="font-mono"
            >
              {s.label}
            </ToggleButton>
          ))}
          <ActionButton onClick={() => resetFilling(parts)} className="ml-2">
            Reset
          </ActionButton>
          <ToggleButton
            pressed={showHooks}
            onPressedChange={() => setShowHooks(h => !h)}
            tone="amber"
            className="ml-2"
          >
            {showHooks ? 'Hide Hooks' : 'Show Hooks'}
          </ToggleButton>
        </div>
        <p className="text-xs text-muted-foreground">
          Click cells to fill them with 1, 2, 3, ... Numbers must increase left-to-right and top-to-bottom.
          The <strong>hook length formula</strong>: f = {totalCells}! / (product of hook lengths) = {sytCount}.
        </p>
      </div>
    </div>
  );
}
