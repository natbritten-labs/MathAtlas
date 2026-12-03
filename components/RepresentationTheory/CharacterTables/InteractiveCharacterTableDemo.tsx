'use client';

import React, { useState, useMemo } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface GroupData {
  name: string;
  order: number;
  elements: string[];
  conjugacyClasses: { label: string; elements: string[]; size: number; representative: string }[];
  characterTable: number[][];
  irrepNames: string[];
  description: string;
}

const GROUPS: GroupData[] = [
  {
    name: 'Z/2Z',
    order: 2,
    elements: ['e', 'a'],
    conjugacyClasses: [
      { label: '{e}', elements: ['e'], size: 1, representative: 'e' },
      { label: '{a}', elements: ['a'], size: 1, representative: 'a' },
    ],
    characterTable: [
      [1, 1],
      [1, -1],
    ],
    irrepNames: ['trivial', 'sign'],
    description: 'The cyclic group of order 2. Two conjugacy classes, two irreducible representations.',
  },
  {
    name: 'S₃',
    order: 6,
    elements: ['e', '(12)', '(13)', '(23)', '(123)', '(132)'],
    conjugacyClasses: [
      { label: '{e}', elements: ['e'], size: 1, representative: 'e' },
      { label: '(ab)', elements: ['(12)', '(13)', '(23)'], size: 3, representative: '(12)' },
      { label: '(abc)', elements: ['(123)', '(132)'], size: 2, representative: '(123)' },
    ],
    characterTable: [
      [1, 1, 1],
      [1, -1, 1],
      [2, 0, -1],
    ],
    irrepNames: ['trivial', 'sign', 'standard'],
    description: 'The symmetric group on 3 elements. The smallest non-abelian group. Three conjugacy classes yield three irreducible representations.',
  },
  {
    name: 'Z/2Z x Z/2Z',
    order: 4,
    elements: ['(0,0)', '(1,0)', '(0,1)', '(1,1)'],
    conjugacyClasses: [
      { label: '{(0,0)}', elements: ['(0,0)'], size: 1, representative: '(0,0)' },
      { label: '{(1,0)}', elements: ['(1,0)'], size: 1, representative: '(1,0)' },
      { label: '{(0,1)}', elements: ['(0,1)'], size: 1, representative: '(0,1)' },
      { label: '{(1,1)}', elements: ['(1,1)'], size: 1, representative: '(1,1)' },
    ],
    characterTable: [
      [1, 1, 1, 1],
      [1, 1, -1, -1],
      [1, -1, 1, -1],
      [1, -1, -1, 1],
    ],
    irrepNames: ['trivial', 'χ_1', 'χ_2', 'χ_3'],
    description: 'The Klein four-group. Abelian, so every element is its own conjugacy class and all irreps are 1-dimensional.',
  },
  {
    name: 'D₄',
    order: 8,
    elements: ['e', 'r', 'r²', 'r³', 's', 'rs', 'r²s', 'r³s'],
    conjugacyClasses: [
      { label: '{e}', elements: ['e'], size: 1, representative: 'e' },
      { label: '{r²}', elements: ['r²'], size: 1, representative: 'r²' },
      { label: '{r, r³}', elements: ['r', 'r³'], size: 2, representative: 'r' },
      { label: '{s, r²s}', elements: ['s', 'r²s'], size: 2, representative: 's' },
      { label: '{rs, r³s}', elements: ['rs', 'r³s'], size: 2, representative: 'rs' },
    ],
    characterTable: [
      [1, 1, 1, 1, 1],
      [1, 1, 1, -1, -1],
      [1, 1, -1, 1, -1],
      [1, 1, -1, -1, 1],
      [2, -2, 0, 0, 0],
    ],
    irrepNames: ['trivial', 'sign', 'χ_2', 'χ_3', 'standard'],
    description: 'The dihedral group of the square. 8 elements, 5 conjugacy classes, and a 2-dimensional irreducible representation.',
  },
];

function getCellColor(value: number): string {
  if (value > 1) return 'bg-rose-200 dark:bg-rose-800/50 text-rose-800 dark:text-rose-200';
  if (value > 0) return 'bg-primary/10 text-module';
  if (value < -1) return 'bg-blue-200 dark:bg-blue-800/50 text-blue-800 dark:text-blue-200';
  if (value < 0) return 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300';
  return 'bg-gray-100 dark:bg-gray-800/60 text-muted-foreground';
}

function formatValue(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(2);
}

export function InteractiveCharacterTableDemo() {
  const [selectedGroup, setSelectedGroup] = useState(1); // S3 by default
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);
  const [showOrthogonality, setShowOrthogonality] = useState(false);

  const group = GROUPS[selectedGroup];

  const orthogonalityCheck = useMemo(() => {
    const results: { i: number; j: number; dotProduct: number }[] = [];
    for (let i = 0; i < group.characterTable.length; i++) {
      for (let j = i; j < group.characterTable.length; j++) {
        let dot = 0;
        for (let k = 0; k < group.conjugacyClasses.length; k++) {
          dot += group.conjugacyClasses[k].size * group.characterTable[i][k] * group.characterTable[j][k];
        }
        dot /= group.order;
        results.push({ i, j, dotProduct: dot });
      }
    }
    return results;
  }, [group]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-6">
        {/* Group selector */}
        <div className="flex items-center gap-3 mb-6 flex-wrap">
          {GROUPS.map((g, idx) => (
            <ToggleButton
              pressed={selectedGroup === idx}
              onPressedChange={() => {
                setSelectedGroup(idx);
                setHoveredRow(null);
                setHoveredCol(null);
              }}
              size="default"
              key={g.name}
              className="font-mono"
            >
              <MathText>{g.name}</MathText>
            </ToggleButton>
          ))}
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          <MathText>{group.description}</MathText>
        </p>

        {/* Character table */}
        <div className="overflow-x-auto mb-6">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="px-3 py-2 text-left text-muted-foreground font-mono text-xs">
                  <MathText>{group.name}</MathText>
                </th>
                {group.conjugacyClasses.map((cc, j) => (
                  <th
                    key={j}
                    className={`px-3 py-2 text-center font-mono text-xs transition-colors cursor-default ${
                      hoveredCol === j
                        ? 'text-module bg-rose-50/50 dark:bg-rose-900/10'
                        : 'text-muted-foreground'
                    }`}
                    onMouseEnter={() => setHoveredCol(j)}
                    onMouseLeave={() => setHoveredCol(null)}
                  >
                    <div><MathText>{cc.label}</MathText></div>
                    <div className="text-[10px] text-muted-foreground">
                      |C| = {cc.size}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {group.characterTable.map((row, i) => (
                <tr
                  key={i}
                  className={`transition-colors ${
                    hoveredRow === i ? 'bg-rose-50/30 dark:bg-rose-900/10' : ''
                  }`}
                  onMouseEnter={() => setHoveredRow(i)}
                  onMouseLeave={() => setHoveredRow(null)}
                >
                  <td className="px-3 py-2 font-mono text-xs text-foreground/80 font-medium">
                    <MathText>{group.irrepNames[i]}</MathText>
                    <span className="text-[10px] text-gray-400 ml-1">
                      (dim {row[0]})
                    </span>
                  </td>
                  {row.map((value, j) => (
                    <td
                      key={j}
                      className={`px-3 py-2 text-center font-mono font-semibold text-sm transition-all ${getCellColor(value)} ${
                        hoveredRow === i || hoveredCol === j
                          ? 'ring-1 ring-rose-300 dark:ring-rose-600'
                          : ''
                      }`}
                      onMouseEnter={() => setHoveredCol(j)}
                      onMouseLeave={() => setHoveredCol(null)}
                    >
                      <MathText>{formatValue(value)}</MathText>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Dimension formula verification */}
        <div className="bg-primary/10 rounded-lg p-4 mb-4">
          <p className="text-sm text-foreground/80">
            <strong>Dimension check:</strong>{' '}
            {group.characterTable.map((row, i) => (
              <span key={i}>
                {i > 0 && ' + '}
                {row[0]}<sup>2</sup>
              </span>
            ))}
            {' = '}
            {group.characterTable.reduce((sum, row) => sum + row[0] * row[0], 0)}
            {' = |G| = '}
            {group.order}
            {group.characterTable.reduce((sum, row) => sum + row[0] * row[0], 0) === group.order
              ? ' ✓'
              : ' ✗'}
          </p>
        </div>

        {/* Orthogonality toggle */}
        <ActionButton onClick={() => setShowOrthogonality(!showOrthogonality)} size="default">
          {showOrthogonality ? 'Hide' : 'Show'} Orthogonality Relations
        </ActionButton>

        {showOrthogonality && (
          <div className="mt-4 space-y-2">
            <p className="text-xs text-muted-foreground mb-2">
              Row orthogonality: (1/|G|) · sum over classes C of |C| * χ<sub>i</sub>(C) · conj(χ<sub>j</sub>(C)) = δ<sub>ij</sub>
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {orthogonalityCheck.map(({ i, j, dotProduct }) => (
                <div
                  key={`${i}-${j}`}
                  className={`px-3 py-2 rounded text-xs font-mono ${
                    Math.abs(dotProduct - (i === j ? 1 : 0)) < 0.01
                      ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                      : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
                  }`}
                >
                  &lt;<MathText>{group.irrepNames[i]}</MathText>, <MathText>{group.irrepNames[j]}</MathText>&gt; = <MathText>{dotProduct.toFixed(2)}</MathText>
                  {i === j ? ' = 1' : ' = 0'}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
