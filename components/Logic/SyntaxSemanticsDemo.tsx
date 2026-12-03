'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface FormulaPreset {
  label: string;
  formula: string;
  variables: string[];
  evaluate: (vals: Record<string, boolean>) => boolean;
  proofSteps: string[];
}

const PRESETS: FormulaPreset[] = [
  {
    label: 'p → p',
    formula: 'p → p',
    variables: ['p'],
    evaluate: (v) => !v.p || v.p,
    proofSteps: [
      '1. p → ((p→p) → p)              [Axiom 1]',
      '2. (p→((p→p)→p)) → ((p→(p→p)) → (p→p)) [Axiom 2]',
      '3. (p → (p → p)) → (p → p)      [MP 1,2]',
      '4. p → (p → p)                  [Axiom 1]',
      '5. p → p                        [MP 4,3]',
    ],
  },
  {
    label: 'p ∨ ¬p',
    formula: 'p ∨ ¬p',
    variables: ['p'],
    evaluate: (v) => v.p || !v.p,
    proofSteps: [
      '1. ¬(p ∨ ¬p) → ¬p       [Axiom schema]',
      '2. ¬p → (p ∨ ¬p)        [∨-intro right]',
      '3. ¬(p ∨ ¬p) → (p ∨ ¬p) [Chain 1,2]',
      '4. p ∨ ¬p                [Contradiction]',
    ],
  },
  {
    label: '(p ∧ q) → p',
    formula: '(p ∧ q) → p',
    variables: ['p', 'q'],
    evaluate: (v) => !(v.p && v.q) || v.p,
    proofSteps: [
      '1. (p ∧ q) ⊢ p          [∧-elim left]',
      '2. ⊢ (p ∧ q) → p        [Deduction thm]',
    ],
  },
  {
    label: 'p → (q → (p ∧ q))',
    formula: 'p → (q → (p ∧ q))',
    variables: ['p', 'q'],
    evaluate: (v) => !v.p || (!v.q || (v.p && v.q)),
    proofSteps: [
      '1. p, q ⊢ p ∧ q         [∧-intro]',
      '2. p ⊢ q → (p ∧ q)      [Deduction thm]',
      '3. ⊢ p → (q → (p ∧ q))  [Deduction thm]',
    ],
  },
];

function generateRows(vars: string[]): Record<string, boolean>[] {
  const n = vars.length;
  const rows: Record<string, boolean>[] = [];
  for (let i = 0; i < (1 << n); i++) {
    const row: Record<string, boolean> = {};
    for (let j = 0; j < n; j++) {
      row[vars[j]] = Boolean((i >> (n - 1 - j)) & 1);
    }
    rows.push(row);
  }
  return rows;
}

export function SyntaxSemanticsDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const preset = PRESETS[presetIdx];

  const rows = useMemo(() => generateRows(preset.variables), [preset.variables]);
  const results = useMemo(() => rows.map(r => preset.evaluate(r)), [rows, preset]);
  const allTrue = results.every(Boolean);

  const tableW = 220;
  const proofW = 280;
  const svgWidth = tableW + proofW + 40;
  const headerH = 50;
  const rowH = 24;
  const tableH = headerH + rows.length * rowH + 10;
  const proofH = 30 + preset.proofSteps.length * 22 + 10;
  const svgHeight = Math.max(tableH, proofH) + 80;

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

      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto" style={{ minHeight: 200 }}>
          {/* Left panel: Proof (Syntactic) */}
          <rect x={5} y={5} width={proofW} height={svgHeight - 55} rx={8}
            className="fill-white/50 dark:fill-gray-900/50 stroke-blue-300 dark:stroke-blue-700" strokeWidth="1" />
          <text x={proofW / 2 + 5} y={25} textAnchor="middle"
            className="fill-blue-800 dark:fill-blue-200 text-[11px] font-bold">
            Syntactic: Proof ⊢ {preset.formula}
          </text>

          {preset.proofSteps.map((step, i) => (
            <text key={i} x={15} y={headerH + i * 22}
              className="fill-blue-700 dark:fill-blue-300 text-[9px] font-mono">
              {step}
            </text>
          ))}

          <text x={proofW / 2 + 5} y={headerH + preset.proofSteps.length * 22 + 15} textAnchor="middle"
            className="fill-green-600 dark:fill-green-400 text-[10px] font-bold">
            ✓ Provable (⊢ {preset.formula})
          </text>

          {/* Right panel: Truth Table (Semantic) */}
          <rect x={proofW + 15} y={5} width={tableW + 10} height={svgHeight - 55} rx={8}
            className="fill-white/50 dark:fill-gray-900/50 stroke-blue-300 dark:stroke-blue-700" strokeWidth="1" />
          <text x={proofW + 15 + (tableW + 10) / 2} y={25} textAnchor="middle"
            className="fill-blue-800 dark:fill-blue-200 text-[11px] font-bold">
            Semantic: Truth Table ⊨ {preset.formula}
          </text>

          {/* Table header */}
          {preset.variables.map((v, j) => (
            <text key={v} x={proofW + 30 + j * 35} y={headerH}
              className="fill-blue-600 dark:fill-blue-400 text-[10px] font-bold font-mono">
              {v}
            </text>
          ))}
          <text x={proofW + 30 + preset.variables.length * 35 + 10} y={headerH}
            className="fill-blue-800 dark:fill-blue-200 text-[10px] font-bold font-mono">
            Result
          </text>

          {/* Table rows */}
          {rows.map((row, i) => {
            const y = headerH + 8 + i * rowH;
            return (
              <g key={i}>
                {preset.variables.map((v, j) => (
                  <text key={v} x={proofW + 33 + j * 35} y={y + rowH / 2}
                    className={`text-[10px] font-mono ${row[v] ? 'fill-green-600 dark:fill-green-400' : 'fill-red-500 dark:fill-red-400'}`}>
                    {row[v] ? 'T' : 'F'}
                  </text>
                ))}
                <text x={proofW + 33 + preset.variables.length * 35 + 15} y={y + rowH / 2}
                  className={`text-[10px] font-mono font-bold ${results[i] ? 'fill-green-600 dark:fill-green-400' : 'fill-red-600 dark:fill-red-400'}`}>
                  {results[i] ? 'T' : 'F'}
                </text>
              </g>
            );
          })}

          {allTrue && (
            <text x={proofW + 15 + (tableW + 10) / 2} y={headerH + 12 + rows.length * rowH + 15} textAnchor="middle"
              className="fill-green-600 dark:fill-green-400 text-[10px] font-bold">
              ✓ All T — Tautology (⊨ {preset.formula})
            </text>
          )}

          {/* Connection arrow */}
          <line x1={proofW / 2 + 5} y1={svgHeight - 42} x2={proofW + 15 + (tableW + 10) / 2} y2={svgHeight - 42}
            className="stroke-blue-500" strokeWidth="2" strokeDasharray="6,3"
            markerEnd="url(#connArrow)" markerStart="url(#connArrow)" />
          <defs>
            <marker id="connArrow" viewBox="0 0 10 7" refX="5" refY="3.5"
              markerWidth="6" markerHeight="5" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-blue-500" />
            </marker>
          </defs>

          {/* Soundness and Completeness labels */}
          <text x={svgWidth / 2} y={svgHeight - 28} textAnchor="middle"
            className="fill-blue-700 dark:fill-blue-300 text-[10px] font-bold">
            Soundness: ⊢ φ ⟹ ⊨ φ     |     Completeness: ⊨ φ ⟹ ⊢ φ
          </text>
          <text x={svgWidth / 2} y={svgHeight - 14} textAnchor="middle"
            className="fill-blue-500 dark:fill-blue-400 text-[9px]">
            Every provable formula is true, and every tautology is provable.
          </text>
        </svg>
      </div>

      <div className="bg-primary/10 rounded-lg border border-primary/30 p-3">
        <p className="text-xs text-module">
          <strong>Soundness</strong> says the proof system never proves a falsehood (if ⊢ φ then ⊨ φ).{' '}
          <strong>Completeness</strong> says every semantic truth has a proof (if ⊨ φ then ⊢ φ).
          Together they mean the syntactic and semantic notions of validity coincide.
        </p>
      </div>
    </>
  );
}
