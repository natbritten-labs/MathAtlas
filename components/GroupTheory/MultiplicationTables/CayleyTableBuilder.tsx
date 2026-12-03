'use client';

import React, { useState } from 'react';
import { cyclicGroup, symmetricGroup3, klein4, buildCayleyTable, toCycleNotation, type Permutation } from '@/lib/galois/groups';
import { elementColorMap } from '@/lib/group-theory/cayley-table';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const GROUPS: { label: string; getElements: () => Permutation[] }[] = [
  { label: 'Z3', getElements: () => cyclicGroup(3) },
  { label: 'Z4', getElements: () => cyclicGroup(4) },
  { label: 'V4', getElements: () => klein4() },
  { label: 'S3', getElements: () => symmetricGroup3() },
];

export function CayleyTableBuilder() {
  const [groupIdx, setGroupIdx] = useState(0);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());

  const elements = GROUPS[groupIdx].getElements();
  const table = buildCayleyTable(elements);
  const colors = elementColorMap(elements.length);
  const labels = elements.map((e, i) => i === 0 ? 'e' : toCycleNotation(e));

  const reveal = (r: number, c: number) => {
    setRevealed(prev => new Set(prev).add(`${r},${c}`));
  };

  const revealAll = () => {
    const all = new Set<string>();
    for (let i = 0; i < elements.length; i++)
      for (let j = 0; j < elements.length; j++)
        all.add(`${i},${j}`);
    setRevealed(all);
  };

  const reset = () => setRevealed(new Set());

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-3 mb-4">
        <label className="text-sm font-medium text-foreground/80">Group:</label>
        <select value={groupIdx} onChange={e => { setGroupIdx(Number(e.target.value)); reset(); }} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {GROUPS.map((g, i) => <option key={i} value={i}>{g.label}</option>)}
        </select>
        <ActionButton primary size="default" onClick={revealAll} className="ml-auto">Reveal All</ActionButton>
        <ActionButton onClick={reset} size="default">Reset</ActionButton>
      </div>

      <div className="overflow-x-auto">
        <table className="border-collapse mx-auto">
          <thead>
            <tr>
              <th className="w-12 h-10 text-xs font-mono text-muted-foreground">*</th>
              {labels.map((l, j) => (
                <th key={j} className="w-12 h-10 text-xs font-mono text-center" style={{ color: colors[j] }}><MathText>{l}</MathText></th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.map((row, i) => (
              <tr key={i}>
                <td className="w-12 h-10 text-xs font-mono text-center font-semibold" style={{ color: colors[i] }}><MathText>{labels[i]}</MathText></td>
                {row.map((val, j) => {
                  const isRevealed = revealed.has(`${i},${j}`);
                  return (
                    <td
                      key={j}
                      onClick={() => reveal(i, j)}
                      className={`w-12 h-10 text-xs font-mono text-center border border-border cursor-pointer transition-all duration-200 ${
                        isRevealed ? '' : 'hover:bg-muted/50'
                      }`}
                      style={isRevealed ? { backgroundColor: colors[val] + '20', color: colors[val] } : {}}
                    >
                      <MathText>{isRevealed ? labels[val] : '?'}</MathText>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-center text-muted-foreground">
        Click cells to reveal products. {revealed.size} / {elements.length * elements.length} revealed.
      </p>
    </div>
  );
}
