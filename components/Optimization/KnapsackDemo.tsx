'use client';

import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface Item {
  name: string;
  weight: number;
  value: number;
  color: string;
}

const ITEMS: Item[] = [
  { name: 'Gem', weight: 2, value: 12, color: '#818cf8' },
  { name: 'Ring', weight: 1, value: 10, color: '#a78bfa' },
  { name: 'Coin', weight: 3, value: 20, color: '#6366f1' },
  { name: 'Crown', weight: 4, value: 15, color: '#4f46e5' },
  { name: 'Vase', weight: 5, value: 25, color: '#c084fc' },
];

function solveKnapsack(items: Item[], capacity: number): { dp: number[][]; selected: boolean[] } {
  const n = items.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    Array.from({ length: capacity + 1 }, () => 0),
  );

  for (let i = 1; i <= n; i++) {
    for (let w = 0; w <= capacity; w++) {
      dp[i][w] = dp[i - 1][w];
      if (items[i - 1].weight <= w) {
        const withItem = dp[i - 1][w - items[i - 1].weight] + items[i - 1].value;
        if (withItem > dp[i][w]) {
          dp[i][w] = withItem;
        }
      }
    }
  }

  // Backtrack
  const selected: boolean[] = Array(n).fill(false);
  let w = capacity;
  for (let i = n; i > 0; i--) {
    if (dp[i][w] !== dp[i - 1][w]) {
      selected[i - 1] = true;
      w -= items[i - 1].weight;
    }
  }

  return { dp, selected };
}

function greedyKnapsack(items: Item[], capacity: number): { selected: boolean[]; value: number } {
  const ratios = items.map((item, idx) => ({ idx, ratio: item.value / item.weight }));
  ratios.sort((a, b) => b.ratio - a.ratio);
  const selected: boolean[] = Array(items.length).fill(false);
  let remaining = capacity;
  let value = 0;
  for (const { idx } of ratios) {
    if (items[idx].weight <= remaining) {
      selected[idx] = true;
      remaining -= items[idx].weight;
      value += items[idx].value;
    }
  }
  return { selected, value };
}

const CELL_W = 36;
const CELL_H = 28;

export function KnapsackDemo() {
  const [capacity, setCapacity] = useState(8);
  const [animStep, setAnimStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { dp, selected: dpSelected } = useMemo(() => solveKnapsack(ITEMS, capacity), [capacity]);
  const greedy = useMemo(() => greedyKnapsack(ITEMS, capacity), [capacity]);

  const n = ITEMS.length;
  const totalCells = n * (capacity + 1);

  // Map animStep to (row, col) in the DP table
  const animCell = useMemo(() => {
    if (animStep < 0) return null;
    const row = Math.floor(animStep / (capacity + 1)) + 1;
    const col = animStep % (capacity + 1);
    return { row, col };
  }, [animStep, capacity]);

  const isCellVisible = useCallback(
    (row: number, col: number) => {
      if (animStep < 0) return false;
      if (animStep >= totalCells) return true;
      const cellIdx = (row - 1) * (capacity + 1) + col;
      return cellIdx <= animStep;
    },
    [animStep, totalCells, capacity],
  );

  const dpValue = useMemo(() => {
    if (animStep >= totalCells) return dp[n][capacity];
    return null;
  }, [animStep, totalCells, dp, n, capacity]);

  // Backtrack path cells
  const backtrackCells = useMemo(() => {
    if (animStep < totalCells) return new Set<string>();
    const cells = new Set<string>();
    let w = capacity;
    for (let i = n; i > 0; i--) {
      cells.add(`${i}-${w}`);
      if (dp[i][w] !== dp[i - 1][w]) {
        w -= ITEMS[i - 1].weight;
      }
    }
    cells.add(`0-${w}`);
    return cells;
  }, [animStep, totalCells, dp, n, capacity]);

  useEffect(() => {
    if (playing) {
      timerRef.current = setInterval(() => {
        setAnimStep((prev) => {
          if (prev >= totalCells) {
            setPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 60);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [playing, totalCells]);

  const handleReset = useCallback(() => {
    setAnimStep(-1);
    setPlaying(false);
  }, []);

  const handlePlay = useCallback(() => {
    if (animStep >= totalCells) {
      setAnimStep(-1);
    }
    setPlaying(true);
  }, [animStep, totalCells]);

  const svgW = Math.max(400, (capacity + 2) * CELL_W + 80);
  const svgH = (n + 2) * CELL_H + 60;
  const tableX = 70;
  const tableY = 30;

  const greedilyDiffers = useMemo(() => {
    return ITEMS.some((_, i) => dpSelected[i] !== greedy.selected[i]);
  }, [dpSelected, greedy.selected]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ minWidth: 400, maxWidth: svgW }}>
          <rect width={svgW} height={svgH} fill="#0a0a1a" />

          {/* Column headers (weights) */}
          {Array.from({ length: capacity + 1 }, (_, w) => (
            <text
              key={`ch-${w}`}
              x={tableX + (w + 1) * CELL_W + CELL_W / 2}
              y={tableY + CELL_H / 2 + 4}
              fill="#94a3b8"
              fontSize={10}
              textAnchor="middle"
              fontWeight="bold"
            >
              {w}
            </text>
          ))}
          <text x={tableX + (capacity + 2) * CELL_W / 2 + CELL_W / 2} y={tableY - 4} fill="#64748b" fontSize={9} textAnchor="middle">
            Capacity w
          </text>

          {/* Row headers and row 0 (base case) */}
          <text x={tableX + CELL_W / 2} y={tableY + CELL_H + CELL_H / 2 + 4} fill="#64748b" fontSize={9} textAnchor="middle">
            --
          </text>
          {Array.from({ length: capacity + 1 }, (_, w) => (
            <g key={`r0-${w}`}>
              <rect
                x={tableX + (w + 1) * CELL_W}
                y={tableY + CELL_H}
                width={CELL_W}
                height={CELL_H}
                fill={backtrackCells.has(`0-${w}`) ? 'rgba(99,102,241,0.3)' : 'rgba(30,41,59,0.5)'}
                stroke="#334155"
                strokeWidth={0.5}
              />
              <text
                x={tableX + (w + 1) * CELL_W + CELL_W / 2}
                y={tableY + CELL_H + CELL_H / 2 + 4}
                fill="#94a3b8"
                fontSize={10}
                textAnchor="middle"
              >
                0
              </text>
            </g>
          ))}

          {/* DP cells */}
          {ITEMS.map((item, i) => (
            <g key={`row-${i}`}>
              <text
                x={tableX + CELL_W / 2}
                y={tableY + (i + 2) * CELL_H + CELL_H / 2 + 4}
                fill={item.color}
                fontSize={9}
                textAnchor="middle"
                fontWeight="bold"
              >
                {item.name}
              </text>
              {Array.from({ length: capacity + 1 }, (_, w) => {
                const row = i + 1;
                const visible = isCellVisible(row, w);
                const isActive = animCell !== null && animCell.row === row && animCell.col === w;
                const onPath = backtrackCells.has(`${row}-${w}`);
                return (
                  <g key={`c-${row}-${w}`}>
                    <rect
                      x={tableX + (w + 1) * CELL_W}
                      y={tableY + (row + 1) * CELL_H}
                      width={CELL_W}
                      height={CELL_H}
                      fill={
                        isActive
                          ? 'rgba(99,102,241,0.5)'
                          : onPath
                            ? 'rgba(99,102,241,0.3)'
                            : visible
                              ? 'rgba(30,41,59,0.5)'
                              : 'rgba(15,23,42,0.3)'
                      }
                      stroke={isActive ? '#818cf8' : '#334155'}
                      strokeWidth={isActive ? 1.5 : 0.5}
                    />
                    {visible && (
                      <text
                        x={tableX + (w + 1) * CELL_W + CELL_W / 2}
                        y={tableY + (row + 1) * CELL_H + CELL_H / 2 + 4}
                        fill={onPath ? '#c7d2fe' : '#e2e8f0'}
                        fontSize={10}
                        textAnchor="middle"
                        fontWeight={onPath ? 'bold' : 'normal'}
                      >
                        {dp[row][w]}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
      </div>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        {/* Items */}
        <div className="flex flex-wrap gap-2">
          {ITEMS.map((item, i) => {
            const dpSel = animStep >= totalCells && dpSelected[i];
            const greedySel = greedy.selected[i];
            return (
              <div
                key={i}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                  dpSel
                    ? 'border-indigo-400 bg-primary/10 text-indigo-700 dark:text-indigo-200'
                    : 'border-border text-muted-foreground'
                }`}
              >
                {item.name} (w={item.weight}, v={item.value})
                {dpSel && ' \u2713'}
                {animStep >= totalCells && greedySel && !dpSel && (
                  <span className="ml-1 text-amber-500">G</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Capacity slider */}
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-foreground/80">
            Capacity: {capacity}
          </label>
          <RangeInput
            min={5}
            max={20}
            value={capacity}
            onChange={(e) => { setCapacity(Number(e.target.value)); handleReset(); }}
            className="flex-1"
          />
        </div>

        {/* Results */}
        {dpValue !== null && (
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 rounded bg-primary/10">
              <span className="font-bold text-module">DP Optimal: {dpValue}</span>
              <span className="ml-1 text-indigo-400">
                ({ITEMS.filter((_, i) => dpSelected[i]).map((it) => it.name).join(', ')})
              </span>
            </div>
            <div className={`p-2 rounded ${greedilyDiffers ? 'bg-amber-50 dark:bg-amber-900/30' : 'bg-green-50 dark:bg-green-900/30'}`}>
              <span className={`font-bold ${greedilyDiffers ? 'text-amber-600 dark:text-amber-300' : 'text-green-600 dark:text-green-300'}`}>
                Greedy: {greedy.value}
              </span>
              <span className="ml-1 text-gray-400">
                ({ITEMS.filter((_, i) => greedy.selected[i]).map((it) => it.name).join(', ')})
              </span>
              {greedilyDiffers && <span className="ml-1 text-amber-500">differs!</span>}
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center gap-3">
          <ActionButton primary size="default" onClick={handlePlay}>
            {playing ? 'Playing...' : animStep >= totalCells ? 'Replay' : 'Fill Table'}
          </ActionButton>
          <ActionButton
            onClick={() => { setAnimStep(totalCells); setPlaying(false); }}
            size="default"
          >
            Skip to End
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          The DP table fills cell by cell: dp[i][w] = max value using items 1..i with capacity w. The highlighted path traces the optimal selection. Greedy (by value/weight ratio) may differ from optimal.
        </p>
      </div>
    </div>
  );
}
