'use client';

import React, { useState } from 'react';
import { cyclicGroup, dihedralGroup, symmetricGroup3, klein4, buildCayleyTable, toCycleNotation, type Permutation } from '@/lib/galois/groups';
import { elementColorMap, isTableSymmetric, isLatinSquare } from '@/lib/group-theory/cayley-table';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const GROUPS: { label: string; getElements: () => Permutation[] }[] = [
  { label: 'Z4', getElements: () => cyclicGroup(4) },
  { label: 'Z6', getElements: () => cyclicGroup(6) },
  { label: 'V4', getElements: () => klein4() },
  { label: 'S3', getElements: () => symmetricGroup3() },
  { label: 'D4', getElements: () => dihedralGroup(4) },
];

type ColorMode = 'element' | 'diagonal' | 'none';

export function TableColoring() {
  const [groupIdx, setGroupIdx] = useState(0);
  const [colorMode, setColorMode] = useState<ColorMode>('element');

  const elements = GROUPS[groupIdx].getElements();
  const table = buildCayleyTable(elements);
  const colors = elementColorMap(elements.length);
  const labels = elements.map((e, i) => i === 0 ? 'e' : toCycleNotation(e));
  const symmetric = isTableSymmetric(table);
  const latin = isLatinSquare(table);

  const getCellStyle = (i: number, j: number, val: number) => {
    switch (colorMode) {
      case 'element':
        return { backgroundColor: colors[val] + '30', color: colors[val] };
      case 'diagonal':
        return {
          backgroundColor: i === j ? '#0d948830' : table[i][j] === table[j][i] ? '#10b98120' : '#ef444420',
          color: '#374151',
        };
      default:
        return {};
    }
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <select value={groupIdx} onChange={e => setGroupIdx(Number(e.target.value))} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {GROUPS.map((g, i) => <option key={i} value={i}>{g.label}</option>)}
        </select>

        <div className="flex gap-2">
          {(['element', 'diagonal', 'none'] as ColorMode[]).map(mode => (
            <ToggleButton
              pressed={colorMode === mode}
              onPressedChange={() => setColorMode(mode)}
              size="default"
              key={mode}
            >
              <MathText>{mode}</MathText>
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="border-collapse mx-auto">
          <thead>
            <tr>
              <th className="w-10 h-8 text-[10px] font-mono text-gray-500">*</th>
              {labels.map((l, j) => (
                <th key={j} className="w-10 h-8 text-[10px] font-mono text-center" style={{ color: colors[j] }}><MathText>{l}</MathText></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((row, i) => (
              <tr key={i}>
                <td className="w-10 h-8 text-[10px] font-mono text-center font-semibold" style={{ color: colors[i] }}><MathText>{labels[i]}</MathText></td>
                {row.map((val, j) => (
                  <td key={j} className="w-10 h-8 text-[10px] font-mono text-center border border-border" style={getCellStyle(i, j, val)}>
                    <MathText>{labels[val]}</MathText>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-4 mt-4 text-xs text-muted-foreground">
        <span>Latin square: <strong className={latin ? 'text-module' : 'text-red-500'}>{latin ? 'Yes' : 'No'}</strong></span>
        <span>Symmetric (abelian): <strong className={symmetric ? 'text-module' : 'text-amber-500'}>{symmetric ? 'Yes' : 'No'}</strong></span>
      </div>
    </div>
  );
}
