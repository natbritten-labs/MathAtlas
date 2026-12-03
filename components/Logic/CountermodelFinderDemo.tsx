'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Preset {
  label: string;
  formula: string;
  negation: string;
  isTautology: boolean;
  countermodel: Record<string, boolean> | null;
  explanation: string;
}

const PRESETS: Preset[] = [
  {
    label: 'p → q', formula: 'p → q', negation: '¬(p → q) ≡ p ∧ ¬q',
    isTautology: false, countermodel: { p: true, q: false },
    explanation: 'Negation gives p ∧ ¬q. Open branch: p=T, q=F makes the original false.',
  },
  {
    label: 'p ∨ q', formula: 'p ∨ q', negation: '¬(p ∨ q) ≡ ¬p ∧ ¬q',
    isTautology: false, countermodel: { p: false, q: false },
    explanation: 'Negation gives ¬p ∧ ¬q. Open branch: p=F, q=F makes the original false.',
  },
  {
    label: 'p → (q → r)', formula: 'p → (q → r)', negation: '¬(p → (q → r)) ≡ p ∧ q ∧ ¬r',
    isTautology: false, countermodel: { p: true, q: true, r: false },
    explanation: 'Negation gives p ∧ q ∧ ¬r. Open branch: p=T, q=T, r=F.',
  },
  {
    label: 'p ∨ ¬p', formula: 'p ∨ ¬p', negation: '¬(p ∨ ¬p) ≡ ¬p ∧ ¬¬p ≡ ¬p ∧ p',
    isTautology: true, countermodel: null,
    explanation: 'Negation gives ¬p ∧ p — a contradiction. All branches close. No countermodel exists!',
  },
];

function TableauMini({ negation, isTautology }: { negation: string; isTautology: boolean }) {
  const nodeY = 30;
  const branchY = 80;

  return (
    <svg viewBox="0 0 300 130" className="w-full h-auto">
      <rect x={75} y={nodeY - 12} width={150} height={24} rx={4}
        className="fill-white dark:fill-gray-800 stroke-blue-400" strokeWidth="1" />
      <text x={150} y={nodeY + 4} textAnchor="middle"
        className="fill-blue-800 dark:fill-blue-200 text-[9px] font-mono">
        {negation.length > 25 ? negation.slice(0, 25) + '…' : negation}
      </text>
      <line x1={150} y1={nodeY + 12} x2={150} y2={branchY - 12}
        className="stroke-blue-400" strokeWidth="1.5" />
      {isTautology ? (
        <g>
          <rect x={100} y={branchY - 12} width={100} height={24} rx={4}
            className="fill-red-100 dark:fill-red-900/40 stroke-red-400" strokeWidth="1" />
          <text x={150} y={branchY + 4} textAnchor="middle"
            className="fill-red-600 dark:fill-red-400 text-[10px] font-bold">✗ closed</text>
        </g>
      ) : (
        <g>
          <rect x={100} y={branchY - 12} width={100} height={24} rx={4}
            className="fill-green-100 dark:fill-green-900/40 stroke-green-400" strokeWidth="1" />
          <text x={150} y={branchY + 4} textAnchor="middle"
            className="fill-green-600 dark:fill-green-400 text-[10px] font-bold">○ open</text>
        </g>
      )}
    </svg>
  );
}

export function CountermodelFinderDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const preset = useMemo(() => PRESETS[presetIdx], [presetIdx]);

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={presetIdx === i}
            onPressedChange={() => setPresetIdx(i)}
            size="default"
            key={i}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        {/* Formula and negation */}
        <div className="bg-muted/50 rounded-lg p-4">
          <h4 className="font-semibold text-foreground mb-3 text-sm">Formula</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground w-16">Original:</span>
              <span className="font-mono text-module text-sm">{preset.formula}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground w-16">Negation:</span>
              <span className="font-mono text-red-600 dark:text-red-400 text-sm">{preset.negation}</span>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            To find a countermodel, we negate the formula and look for a satisfying assignment.
          </p>
        </div>

        {/* Simplified tableau */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-lg p-3">
          <h4 className="font-semibold text-foreground mb-1 text-sm">Tableau of Negation</h4>
          <TableauMini negation={preset.negation} isTautology={preset.isTautology} />
        </div>
      </div>

      {/* Result */}
      {preset.countermodel ? (
        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800 p-4 mb-4">
          <h4 className="font-semibold text-green-800 dark:text-green-200 mb-2 text-sm">
            Countermodel Found
          </h4>
          <div className="flex flex-wrap gap-3 mb-3">
            {Object.entries(preset.countermodel).map(([v, val]) => (
              <div key={v} className="flex items-center gap-1 px-3 py-1 bg-card rounded-lg border border-green-300 dark:border-green-700">
                <span className="font-mono text-sm font-bold text-module">{v}</span>
                <span className="text-gray-400">=</span>
                <span className={`font-mono text-sm font-bold ${val ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                  {val ? 'T' : 'F'}
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-green-700 dark:text-green-300">
            Under this assignment, <strong>{preset.formula}</strong> evaluates to <strong>False</strong>.
            Therefore it is <strong>not</strong> a tautology.
          </p>
        </div>
      ) : (
        <div className="bg-primary/10 rounded-lg border border-primary/30 p-4 mb-4">
          <h4 className="font-semibold text-blue-800 dark:text-blue-200 mb-2 text-sm">
            No Countermodel Exists
          </h4>
          <p className="text-xs text-module">
            All branches of the tableau close. The negation is unsatisfiable, so the original formula
            is a <strong>tautology</strong> — true under every assignment.
          </p>
        </div>
      )}

      <div className="bg-muted/50 rounded-lg p-3">
        <p className="text-xs text-muted-foreground">
          <strong>Method:</strong> {preset.explanation}
        </p>
      </div>
    </>
  );
}
