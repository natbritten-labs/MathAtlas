'use client';

import React, { useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface BasisElement {
  label: string;
  latex: string;
}

interface AutoAction {
  autoName: string;
  /** For each basis element, true if fixed by this automorphism */
  fixes: boolean[];
}

interface SubgroupExample {
  id: string;
  subgroupName: string;
  elements: string[];
  basisElements: BasisElement[];
  actions: AutoAction[];
  fixedField: string;
  fixedFieldLatex: string;
}

const EXAMPLES: SubgroupExample[] = [
  {
    id: 'σ',
    subgroupName: '<σ>',
    elements: ['e', 'σ'],
    basisElements: [
      { label: '1', latex: '1' },
      { label: '√2', latex: '\\sqrt{2}' },
      { label: '√3', latex: '\\sqrt{3}' },
      { label: '√6', latex: '\\sqrt{6}' },
    ],
    actions: [
      { autoName: 'e', fixes: [true, true, true, true] },
      { autoName: 'σ', fixes: [true, false, true, false] },
    ],
    fixedField: 'Q(√3)',
    fixedFieldLatex: '\\mathbb{Q}(\\sqrt{3})',
  },
  {
    id: 'τ',
    subgroupName: '<τ>',
    elements: ['e', 'τ'],
    basisElements: [
      { label: '1', latex: '1' },
      { label: '√2', latex: '\\sqrt{2}' },
      { label: '√3', latex: '\\sqrt{3}' },
      { label: '√6', latex: '\\sqrt{6}' },
    ],
    actions: [
      { autoName: 'e', fixes: [true, true, true, true] },
      { autoName: 'τ', fixes: [true, true, false, false] },
    ],
    fixedField: 'Q(√2)',
    fixedFieldLatex: '\\mathbb{Q}(\\sqrt{2})',
  },
  {
    id: 'σ-τ',
    subgroupName: '<σ·τ>',
    elements: ['e', 'σ·τ'],
    basisElements: [
      { label: '1', latex: '1' },
      { label: '√2', latex: '\\sqrt{2}' },
      { label: '√3', latex: '\\sqrt{3}' },
      { label: '√6', latex: '\\sqrt{6}' },
    ],
    actions: [
      { autoName: 'e', fixes: [true, true, true, true] },
      { autoName: 'σ·τ', fixes: [true, false, false, true] },
    ],
    fixedField: 'Q(√6)',
    fixedFieldLatex: '\\mathbb{Q}(\\sqrt{6})',
  },
  {
    id: 'full',
    subgroupName: 'G (full group)',
    elements: ['e', 'σ', 'τ', 'σ·τ'],
    basisElements: [
      { label: '1', latex: '1' },
      { label: '√2', latex: '\\sqrt{2}' },
      { label: '√3', latex: '\\sqrt{3}' },
      { label: '√6', latex: '\\sqrt{6}' },
    ],
    actions: [
      { autoName: 'e', fixes: [true, true, true, true] },
      { autoName: 'σ', fixes: [true, false, true, false] },
      { autoName: 'τ', fixes: [true, true, false, false] },
      { autoName: 'σ·τ', fixes: [true, false, false, true] },
    ],
    fixedField: 'Q',
    fixedFieldLatex: '\\mathbb{Q}',
  },
];

export function FixedFieldCalculator() {
  const [exampleIdx, setExampleIdx] = useState(0);
  const [revealedRows, setRevealedRows] = useState<Set<number>>(new Set());
  const [showResult, setShowResult] = useState(false);

  const example = EXAMPLES[exampleIdx];

  // An element is fixed by H iff it's fixed by every automorphism in H
  const fixedByAll = example.basisElements.map((_, bIdx) =>
    example.actions.every((action) => action.fixes[bIdx])
  );

  const revealRow = (rowIdx: number) => {
    setRevealedRows((prev) => {
      const next = new Set(prev);
      next.add(rowIdx);
      return next;
    });
  };

  const revealAll = () => {
    const all = new Set<number>();
    for (let i = 0; i < example.actions.length; i++) all.add(i);
    setRevealedRows(all);
    setShowResult(true);
  };

  const reset = () => {
    setRevealedRows(new Set());
    setShowResult(false);
  };

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <p className="text-xs text-muted-foreground mb-3">
          Extension: Q(√2, √3) / Q with basis {'{'}1, √2, √3, √6{'}'}.
          Pick a subgroup H and test which elements it fixes.
        </p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex, i) => (
            <ToggleButton
              pressed={i === exampleIdx}
              onPressedChange={() => { setExampleIdx(i); reset(); }}
              key={ex.id}
            >
              H = {ex.subgroupName}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="p-4 overflow-x-auto">
        <table className="border-collapse w-full">
          <thead>
            <tr>
              <th className="text-left text-xs font-mono text-muted-foreground py-2 pr-4">
                Automorphism
              </th>
              {example.basisElements.map((b, i) => (
                <th
                  key={i}
                  className="text-center text-xs font-mono text-foreground/80 py-2 px-3"
                >
                  {b.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {example.actions.map((action, rowIdx) => (
              <tr
                key={rowIdx}
                onClick={() => revealRow(rowIdx)}
                className="cursor-pointer hover:bg-muted transition-colors"
              >
                <td className="text-xs font-mono text-foreground/80 py-2 pr-4 font-semibold">
                  {action.autoName}
                </td>
                {action.fixes.map((fixed, colIdx) => (
                  <td key={colIdx} className="text-center py-2 px-3">
                    {revealedRows.has(rowIdx) ? (
                      fixed ? (
                        <span className="text-emerald-500 font-bold text-sm">&#10003;</span>
                      ) : (
                        <span className="text-red-400 font-bold text-sm">&#10007;</span>
                      )
                    ) : (
                      <span className="text-gray-300 dark:text-gray-600 text-sm">-</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {showResult && (
            <tfoot>
              <tr className="border-t border-border">
                <td className="text-xs font-semibold text-foreground/80 py-2 pr-4">
                  Fixed by all
                </td>
                {fixedByAll.map((fixed, i) => (
                  <td key={i} className="text-center py-2 px-3">
                    {fixed ? (
                      <span className="text-module font-bold text-sm">&#9679;</span>
                    ) : (
                      <span className="text-gray-300 dark:text-gray-600 text-sm">&#9675;</span>
                    )}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <div className="p-4 border-t border-border flex items-center justify-between">
        {showResult ? (
          <div className="text-sm">
            <span className="text-muted-foreground">Fixed field of </span>
            <span className="font-mono font-semibold text-foreground/80">
              {example.subgroupName}
            </span>
            <span className="text-muted-foreground"> = </span>
            <span className="font-mono font-semibold text-module">
              {example.fixedField}
            </span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">
            Click rows to test, or reveal all
          </span>
        )}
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
