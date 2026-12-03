'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

type Grid = (number | null)[][];

const INITIAL_CLUES: Grid = [
  [1, null, null, 4],
  [null, null, 1, null],
  [null, 1, null, null],
  [4, null, null, 1],
];

function cloneGrid(g: Grid): Grid {
  return g.map(row => [...row]);
}

function isClue(row: number, col: number): boolean {
  return INITIAL_CLUES[row][col] !== null;
}

interface Violation { row: number; col: number }

function checkConstraints(grid: Grid) {
  const violations: Violation[] = [];
  const constraintResults: { label: string; satisfied: boolean }[] = [];
  let totalConstraints = 0;
  let satisfiedCount = 0;

  // Each cell has exactly one value (filled cells only count)
  let cellsFilled = 0;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] !== null) cellsFilled++;
    }
  }
  const allFilled = cellsFilled === 16;
  constraintResults.push({ label: 'All cells filled', satisfied: allFilled });
  totalConstraints++;
  if (allFilled) satisfiedCount++;

  // Each row has all values 1-4
  for (let r = 0; r < 4; r++) {
    const vals = grid[r].filter(v => v !== null) as number[];
    const unique = new Set(vals);
    const hasDups = vals.length !== unique.size;
    const hasAll = unique.size === 4 && [1, 2, 3, 4].every(v => unique.has(v));
    constraintResults.push({ label: `Row ${r + 1} has {1,2,3,4}`, satisfied: hasAll });
    totalConstraints++;
    if (hasAll) satisfiedCount++;
    if (hasDups) {
      const seen = new Set<number>();
      for (let c = 0; c < 4; c++) {
        const v = grid[r][c];
        if (v !== null) {
          if (seen.has(v)) violations.push({ row: r, col: c });
          seen.add(v);
        }
      }
    }
  }

  // Each column has all values 1-4
  for (let c = 0; c < 4; c++) {
    const vals: number[] = [];
    for (let r = 0; r < 4; r++) { if (grid[r][c] !== null) vals.push(grid[r][c]!); }
    const unique = new Set(vals);
    const hasDups = vals.length !== unique.size;
    const hasAll = unique.size === 4 && [1, 2, 3, 4].every(v => unique.has(v));
    constraintResults.push({ label: `Col ${c + 1} has {1,2,3,4}`, satisfied: hasAll });
    totalConstraints++;
    if (hasAll) satisfiedCount++;
    if (hasDups) {
      const seen = new Set<number>();
      for (let r = 0; r < 4; r++) {
        const v = grid[r][c];
        if (v !== null) {
          if (seen.has(v)) violations.push({ row: r, col: c });
          seen.add(v);
        }
      }
    }
  }

  // Each 2x2 box has all values 1-4
  for (let br = 0; br < 2; br++) {
    for (let bc = 0; bc < 2; bc++) {
      const vals: number[] = [];
      for (let r = br * 2; r < br * 2 + 2; r++) {
        for (let c = bc * 2; c < bc * 2 + 2; c++) {
          if (grid[r][c] !== null) vals.push(grid[r][c]!);
        }
      }
      const unique = new Set(vals);
      const hasDups = vals.length !== unique.size;
      const hasAll = unique.size === 4 && [1, 2, 3, 4].every(v => unique.has(v));
      constraintResults.push({ label: `Box (${br + 1},${bc + 1}) has {1,2,3,4}`, satisfied: hasAll });
      totalConstraints++;
      if (hasAll) satisfiedCount++;
      if (hasDups) {
        const seen = new Set<number>();
        for (let r = br * 2; r < br * 2 + 2; r++) {
          for (let c = bc * 2; c < bc * 2 + 2; c++) {
            const v = grid[r][c];
            if (v !== null) {
              if (seen.has(v)) violations.push({ row: r, col: c });
              seen.add(v);
            }
          }
        }
      }
    }
  }

  return { violations, constraintResults, totalConstraints, satisfiedCount };
}

function solve(grid: Grid): Grid | null {
  const g = cloneGrid(grid);
  // Constraint propagation
  let changed = true;
  while (changed) {
    changed = false;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (g[r][c] !== null) continue;
        const possible = new Set([1, 2, 3, 4]);
        // Row
        for (let cc = 0; cc < 4; cc++) { if (g[r][cc] !== null) possible.delete(g[r][cc]!); }
        // Col
        for (let rr = 0; rr < 4; rr++) { if (g[rr][c] !== null) possible.delete(g[rr][c]!); }
        // Box
        const br = Math.floor(r / 2) * 2;
        const bc = Math.floor(c / 2) * 2;
        for (let rr = br; rr < br + 2; rr++) {
          for (let cc = bc; cc < bc + 2; cc++) {
            if (g[rr][cc] !== null) possible.delete(g[rr][cc]!);
          }
        }
        if (possible.size === 0) return null;
        if (possible.size === 1) {
          g[r][c] = [...possible][0];
          changed = true;
        }
      }
    }
  }
  // Check if solved
  const empty = g.flatMap((row, r) => row.map((v, c) => v === null ? [r, c] : null)).filter(Boolean) as number[][];
  if (empty.length === 0) return g;
  // Backtracking for remaining
  const [er, ec] = empty[0];
  const possible = new Set([1, 2, 3, 4]);
  for (let cc = 0; cc < 4; cc++) { if (g[er][cc] !== null) possible.delete(g[er][cc]!); }
  for (let rr = 0; rr < 4; rr++) { if (g[rr][ec] !== null) possible.delete(g[rr][ec]!); }
  const br2 = Math.floor(er / 2) * 2;
  const bc2 = Math.floor(ec / 2) * 2;
  for (let rr = br2; rr < br2 + 2; rr++) {
    for (let cc = bc2; cc < bc2 + 2; cc++) {
      if (g[rr][cc] !== null) possible.delete(g[rr][cc]!);
    }
  }
  for (const val of possible) {
    const attempt = cloneGrid(g);
    attempt[er][ec] = val;
    const result = solve(attempt);
    if (result) return result;
  }
  return null;
}

export function SudokuLogicDemo() {
  const [grid, setGrid] = useState<Grid>(() => cloneGrid(INITIAL_CLUES));

  const cycleCell = useCallback((r: number, c: number) => {
    if (isClue(r, c)) return;
    setGrid(prev => {
      const next = cloneGrid(prev);
      const current = next[r][c];
      if (current === null) next[r][c] = 1;
      else if (current < 4) next[r][c] = current + 1;
      else next[r][c] = null;
      return next;
    });
  }, []);

  const handleSolve = useCallback(() => {
    const result = solve(cloneGrid(INITIAL_CLUES));
    if (result) setGrid(result);
  }, []);

  const handleReset = useCallback(() => {
    setGrid(cloneGrid(INITIAL_CLUES));
  }, []);

  const { violations, constraintResults, totalConstraints, satisfiedCount } = useMemo(
    () => checkConstraints(grid), [grid]
  );

  const violationSet = useMemo(() => {
    const s = new Set<string>();
    for (const v of violations) s.add(`${v.row},${v.col}`);
    return s;
  }, [violations]);

  const isSolved = satisfiedCount === totalConstraints;
  const cellSize = 56;

  return (
    <>
      {/* Grid */}
      <div className="flex justify-center mb-4">
        <svg width={cellSize * 4 + 8} height={cellSize * 4 + 8} viewBox={`0 0 ${cellSize * 4 + 8} ${cellSize * 4 + 8}`}
          className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-lg">
          {/* 2x2 box borders */}
          {[0, 1].map(br => [0, 1].map(bc => (
            <rect key={`box-${br}-${bc}`}
              x={4 + bc * cellSize * 2} y={4 + br * cellSize * 2}
              width={cellSize * 2} height={cellSize * 2}
              fill="none" className="stroke-blue-600 dark:stroke-blue-400" strokeWidth={3} />
          )))}

          {/* Cells */}
          {grid.map((row, r) => row.map((val, c) => {
            const x = 4 + c * cellSize;
            const y = 4 + r * cellSize;
            const clue = isClue(r, c);
            const violated = violationSet.has(`${r},${c}`);
            return (
              <g key={`${r}-${c}`} onClick={() => cycleCell(r, c)} className={clue ? '' : 'cursor-pointer'}>
                <rect x={x} y={y} width={cellSize} height={cellSize}
                  className={`${
                    violated ? 'fill-red-100 dark:fill-red-900/50' :
                    clue ? 'fill-blue-100 dark:fill-blue-900/40' :
                    'fill-white dark:fill-gray-800'
                  } stroke-gray-300 dark:stroke-gray-600`}
                  strokeWidth={1} />
                {val !== null && (
                  <text x={x + cellSize / 2} y={y + cellSize / 2 + 6}
                    textAnchor="middle"
                    className={`text-lg font-bold ${
                      violated ? 'fill-red-600 dark:fill-red-400' :
                      clue ? 'fill-blue-700 dark:fill-blue-300' :
                      'fill-gray-800 dark:fill-gray-200'
                    }`}>
                    {val}
                  </text>
                )}
                {!clue && val === null && (
                  <text x={x + cellSize / 2} y={y + cellSize / 2 + 4}
                    textAnchor="middle" className="fill-gray-300 dark:fill-gray-600 text-[10px]">
                    click
                  </text>
                )}
              </g>
            );
          }))}
        </svg>
      </div>

      {/* Buttons */}
      <div className="flex gap-3 justify-center mb-4">
        <ActionButton primary size="default" onClick={handleSolve}>
          Auto-Solve
        </ActionButton>
        <ActionButton onClick={handleReset} size="default">
          Reset
        </ActionButton>
      </div>

      {/* Constraint count */}
      <div className={`text-center text-sm font-bold mb-3 ${
        isSolved ? 'text-green-600 dark:text-green-400' : 'text-muted-foreground'
      }`}>
        Constraints satisfied: {satisfiedCount}/{totalConstraints}
        {isSolved && ' \u2014 Solved!'}
      </div>

      {/* Constraint list */}
      <div className="bg-muted/50 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 gap-1">
        {constraintResults.map((cr, i) => (
          <div key={i} className={`text-xs font-mono px-2 py-1 rounded ${
            cr.satisfied
              ? 'text-green-700 dark:text-green-400 bg-green-50 dark:bg-green-900/20'
              : 'text-gray-500 dark:text-gray-500'
          }`}>
            {cr.satisfied ? '\u2713' : '\u25cb'} {cr.label}
          </div>
        ))}
      </div>
    </>
  );
}
