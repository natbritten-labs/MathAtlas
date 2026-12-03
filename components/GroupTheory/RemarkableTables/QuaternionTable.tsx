'use client';

import React, { useState } from 'react';
import { quaternionGroup } from '@/lib/group-theory/group-zoo';
import { buildCayleyTable, compose, permEqual, identity, type Permutation } from '@/lib/galois/groups';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Named labels for Q8 elements: {1, -1, i, -i, j, -j, k, -k}
 * We identify elements by matching against the known generators.
 */
function labelQ8Elements(elements: Permutation[]): string[] {
  const i_gen: Permutation = [2, 3, 1, 0, 6, 7, 5, 4];
  const j_gen: Permutation = [4, 5, 7, 6, 1, 0, 2, 3];
  const id = identity(8);

  // Build a map by computing products
  const namedMap = new Map<string, string>();
  const iEl = elements.find(e => permEqual(e, i_gen));
  const jEl = elements.find(e => permEqual(e, j_gen));

  if (!iEl || !jEl) return elements.map((_, idx) => `e${idx}`);

  // -1 = i^2
  const neg1El = compose(iEl, iEl);
  // k = i*j
  const kEl = compose(iEl, jEl);
  // -i = (-1)*i
  const negI = compose(neg1El, iEl);
  // -j = (-1)*j
  const negJ = compose(neg1El, jEl);
  // -k = (-1)*k
  const negK = compose(neg1El, kEl);

  const names: [Permutation, string][] = [
    [id, '1'],
    [neg1El, '-1'],
    [iEl, 'i'],
    [negI, '-i'],
    [jEl, 'j'],
    [negJ, '-j'],
    [kEl, 'k'],
    [negK, '-k'],
  ];

  for (const [perm, name] of names) {
    namedMap.set(perm.join(','), name);
  }

  return elements.map(e => namedMap.get(e.join(',')) ?? '?');
}

// Color palette specifically chosen for Q8 to visually separate ±pairs
const Q8_COLORS: Record<string, string> = {
  '1':  '#3b82f6', // blue
  '-1': '#1e40af', // dark blue
  'i':  '#ef4444', // red
  '-i': '#991b1b', // dark red
  'j':  '#10b981', // green
  '-j': '#065f46', // dark green
  'k':  '#f59e0b', // amber
  '-k': '#92400e', // dark amber
};

type HighlightMode = 'element' | 'pairs' | 'rules';

export function QuaternionTable() {
  const [highlight, setHighlight] = useState<HighlightMode>('element');
  const [hoveredCell, setHoveredCell] = useState<[number, number] | null>(null);

  const elements = quaternionGroup();
  const table = buildCayleyTable(elements);
  const labels = labelQ8Elements(elements);
  const getColor = (label: string) => Q8_COLORS[label] ?? '#6b7280';

  const getCellStyle = (i: number, j: number, val: number) => {
    const label = labels[val];
    const color = getColor(label);
    const isHovered = hoveredCell && (hoveredCell[0] === i || hoveredCell[1] === j);

    if (highlight === 'element') {
      return {
        backgroundColor: color + '25',
        color: color,
        fontWeight: isHovered ? 700 : 500 as number | undefined,
        outline: isHovered ? `2px solid ${color}` : 'none',
      };
    }

    if (highlight === 'pairs') {
      // Show ± pairs: positive bright, negative muted
      const isNeg = label.startsWith('-');
      return {
        backgroundColor: (isNeg ? color + '40' : color + '20'),
        color: color,
        fontWeight: isHovered ? 700 : 500 as number | undefined,
        outline: isHovered ? `2px solid ${color}` : 'none',
      };
    }

    // 'rules' mode: highlight the famous quaternion identities
    // ij=k, jk=i, ki=j and their negatives
    const rowLabel = labels[i];
    const colLabel = labels[j];
    const isIdentityRule = isQuaternionRule(rowLabel, colLabel, label);
    return {
      backgroundColor: isIdentityRule ? '#8b5cf630' : color + '15',
      color: isIdentityRule ? '#7c3aed' : color,
      fontWeight: (isIdentityRule || isHovered) ? 700 : 500 as number | undefined,
      outline: isIdentityRule ? '2px solid #8b5cf6' : isHovered ? `2px solid ${color}` : 'none',
    };
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <span className="text-sm font-medium text-foreground/80">Highlight:</span>
        {(['element', 'pairs', 'rules'] as HighlightMode[]).map(mode => (
          <ToggleButton
            pressed={highlight === mode}
            onPressedChange={() => setHighlight(mode)}
            size="default"
            key={mode}
          >
            <MathText>{mode === 'rules' ? 'ij = k rules' : mode}</MathText>
          </ToggleButton>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="border-collapse mx-auto">
          <thead>
            <tr>
              <th className="w-11 h-9 text-xs font-mono text-muted-foreground">*</th>
              {labels.map((l, j) => (
                <th key={j} className="w-11 h-9 text-xs font-mono text-center font-semibold" style={{ color: getColor(l) }}><MathText>{l}</MathText></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((row, i) => (
              <tr key={i}>
                <td className="w-11 h-9 text-xs font-mono text-center font-bold" style={{ color: getColor(labels[i]) }}><MathText>{labels[i]}</MathText></td>
                {row.map((val, j) => (
                  <td
                    key={j}
                    className="w-11 h-9 text-xs font-mono text-center border border-border cursor-default transition-all"
                    style={getCellStyle(i, j, val)}
                    onMouseEnter={() => setHoveredCell([i, j])}
                    onMouseLeave={() => setHoveredCell(null)}
                  >
                    <MathText>{labels[val]}</MathText>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-3 justify-center">
        {['1', '-1', 'i', '-i', 'j', '-j', 'k', '-k'].map(name => (
          <span key={name} className="flex items-center gap-1.5 text-xs">
            <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: getColor(name) }} />
            <span className="font-mono font-medium" style={{ color: getColor(name) }}><MathText>{name}</MathText></span>
          </span>
        ))}
      </div>

      {highlight === 'rules' && (
        <div className="mt-3 text-center text-xs text-purple-600 dark:text-purple-400">
          Purple cells show the famous quaternion multiplication rules: <span className="font-mono font-bold">ij = k</span>, <span className="font-mono font-bold">jk = i</span>, <span className="font-mono font-bold">ki = j</span> and their negations
        </div>
      )}
    </div>
  );
}

/** Check if a product matches one of the famous quaternion rules */
function isQuaternionRule(a: string, b: string, result: string): boolean {
  const rules = [
    ['i', 'j', 'k'], ['j', 'k', 'i'], ['k', 'i', 'j'],
    ['j', 'i', '-k'], ['k', 'j', '-i'], ['i', 'k', '-j'],
    ['-i', 'j', '-k'], ['i', '-j', '-k'],
    ['-j', 'k', '-i'], ['j', '-k', '-i'],
    ['-k', 'i', '-j'], ['k', '-i', '-j'],
    ['-i', '-j', 'k'], ['-j', '-k', 'i'], ['-k', '-i', 'j'],
  ];
  return rules.some(([ra, rb, rc]) => a === ra && b === rb && result === rc);
}
