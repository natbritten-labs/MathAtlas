'use client';

import React, { useState, useMemo } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface GroupExample {
  id: string;
  name: string;
  elements: string[];
  table: number[][]; // table[i][j] = index of elements[i] * elements[j]
  description: string;
}

const EXAMPLES: GroupExample[] = [
  {
    id: 'z2',
    name: 'Z/2Z',
    elements: ['e', 'σ'],
    table: [
      [0, 1],
      [1, 0],
    ],
    description: 'Gal(Q(√2)/Q) — cyclic group of order 2',
  },
  {
    id: 'v4',
    name: 'V₄ (Klein 4)',
    elements: ['e', 'σ', 'τ', 'σ·τ'],
    table: [
      [0, 1, 2, 3],
      [1, 0, 3, 2],
      [2, 3, 0, 1],
      [3, 2, 1, 0],
    ],
    description: 'Gal(Q(√2,√3)/Q) — every element has order 2',
  },
  {
    id: 's3',
    name: 'S₃',
    elements: ['e', 'r', 'r²', 's', 'rs', 'r²s'],
    table: [
      [0, 1, 2, 3, 4, 5],
      [1, 2, 0, 4, 5, 3],
      [2, 0, 1, 5, 3, 4],
      [3, 5, 4, 0, 2, 1],
      [4, 3, 5, 1, 0, 2],
      [5, 4, 3, 2, 1, 0],
    ],
    description: 'Gal(splitting field of x³-2 over Q) — smallest non-abelian group',
  },
];

const COLORS = [
  'bg-secondary',
  'bg-primary/10',
  'bg-pink-100 dark:bg-pink-900/40',
  'bg-cyan-100 dark:bg-cyan-900/40',
  'bg-amber-100 dark:bg-amber-900/40',
  'bg-emerald-100 dark:bg-emerald-900/40',
];

export function CayleyTableBuilder() {
  const [exampleIdx, setExampleIdx] = useState(1);
  const [selectedRow, setSelectedRow] = useState<number | null>(null);
  const [selectedCol, setSelectedCol] = useState<number | null>(null);
  const [revealedCells, setRevealedCells] = useState<Set<string>>(new Set());

  const example = EXAMPLES[exampleIdx];
  const n = example.elements.length;

  const resultIdx = selectedRow !== null && selectedCol !== null
    ? example.table[selectedRow][selectedCol]
    : null;

  const handleCellClick = (row: number, col: number) => {
    setSelectedRow(row);
    setSelectedCol(col);
    setRevealedCells((prev) => {
      const next = new Set(prev);
      next.add(`${row},${col}`);
      return next;
    });
  };

  const revealAll = () => {
    const all = new Set<string>();
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        all.add(`${i},${j}`);
      }
    }
    setRevealedCells(all);
  };

  const reset = () => {
    setRevealedCells(new Set());
    setSelectedRow(null);
    setSelectedCol(null);
  };

  // Detect subgroup coloring
  const subgroupOf = useMemo(() => {
    // Color each element by which subgroup it generates
    const colors: number[] = new Array(n).fill(0);
    for (let i = 1; i < n; i++) {
      colors[i] = (i % COLORS.length) || 1;
    }
    return colors;
  }, [n]);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2 mb-3">
          {EXAMPLES.map((ex, i) => (
            <ToggleButton
              pressed={i === exampleIdx}
              onPressedChange={() => { setExampleIdx(i); reset(); }}
              key={ex.id}
            >
              {ex.name}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground"><MathText>{example.description}</MathText></p>
      </div>

      <div className="p-4 overflow-x-auto">
        <table className="border-collapse mx-auto">
          <thead>
            <tr>
              <th className="w-16 h-10 text-xs font-mono text-muted-foreground border border-border bg-muted">
                *
              </th>
              {example.elements.map((el, j) => (
                <th
                  key={j}
                  className={`w-16 h-10 text-xs font-mono border border-border cursor-pointer transition-colors ${
                    selectedCol === j
                      ? 'bg-purple-200 dark:bg-purple-800/50 text-purple-800 dark:text-purple-200'
                      : 'bg-muted text-foreground/80 hover:bg-purple-50 dark:hover:bg-purple-900/20'
                  }`}
                  onClick={() => setSelectedCol(j)}
                >
                  {el}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {example.elements.map((rowEl, i) => (
              <tr key={i}>
                <td
                  className={`w-16 h-10 text-xs font-mono text-center border border-border cursor-pointer transition-colors ${
                    selectedRow === i
                      ? 'bg-purple-200 dark:bg-purple-800/50 text-purple-800 dark:text-purple-200'
                      : 'bg-muted text-foreground/80 hover:bg-purple-50 dark:hover:bg-purple-900/20'
                  }`}
                  onClick={() => setSelectedRow(i)}
                >
                  {rowEl}
                </td>
                {example.elements.map((_, j) => {
                  const key = `${i},${j}`;
                  const revealed = revealedCells.has(key);
                  const isSelected = selectedRow === i && selectedCol === j;
                  const resultElement = example.table[i][j];

                  return (
                    <td
                      key={j}
                      className={`w-16 h-10 text-xs font-mono text-center border border-border cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-purple-300 dark:bg-purple-700 text-purple-900 dark:text-purple-100 font-bold ring-2 ring-purple-500'
                          : revealed
                            ? `${COLORS[subgroupOf[resultElement]]} text-foreground`
                            : 'bg-card text-gray-300 dark:text-gray-600 hover:bg-muted'
                      }`}
                      onClick={() => handleCellClick(i, j)}
                    >
                      {revealed || isSelected ? example.elements[resultElement] : '?'}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-4 border-t border-border flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {selectedRow !== null && selectedCol !== null && resultIdx !== null ? (
            <span>
              <span className="font-mono font-semibold">{example.elements[selectedRow]}</span>
              {' * '}
              <span className="font-mono font-semibold">{example.elements[selectedCol]}</span>
              {' = '}
              <span className="font-mono font-semibold text-module">
                {example.elements[resultIdx]}
              </span>
            </span>
          ) : (
            <span className="text-muted-foreground">Click cells to compose elements</span>
          )}
        </div>
        <div className="flex gap-2">
          <ActionButton onClick={revealAll}>
            Reveal All
          </ActionButton>
          <ActionButton onClick={reset}>
            Reset
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
