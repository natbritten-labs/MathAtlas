'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Argument {
  label: string;
  premises: string[];
  conclusion: string;
  valid: boolean;
  counterexample: Record<string, boolean> | null;
  conjunction: string;
  explanation: string;
}

const ARGUMENTS: Argument[] = [
  {
    label: 'Modus Ponens',
    premises: ['p → q', 'p'],
    conclusion: 'q',
    valid: true,
    counterexample: null,
    conjunction: '(p → q) ∧ p ∧ ¬q',
    explanation: 'p → q forces q when p is true. Adding ¬q creates a contradiction. Unsatisfiable, so the argument is valid.',
  },
  {
    label: 'Affirming Consequent',
    premises: ['p → q', 'q'],
    conclusion: 'p',
    valid: false,
    counterexample: { p: false, q: true },
    conjunction: '(p → q) ∧ q ∧ ¬p',
    explanation: 'With p=F, q=T: p→q is T (vacuously), q is T, ¬p is T. All satisfied — the argument is invalid.',
  },
  {
    label: 'Hypothetical Syllogism',
    premises: ['p → q', 'q → r'],
    conclusion: 'p → r',
    valid: true,
    counterexample: null,
    conjunction: '(p → q) ∧ (q → r) ∧ ¬(p → r)',
    explanation: '¬(p → r) means p ∧ ¬r. Then p→q gives q, and q→r gives r, contradicting ¬r. Unsatisfiable.',
  },
  {
    label: 'Disjunctive Syllogism',
    premises: ['p ∨ q', '¬p'],
    conclusion: 'q',
    valid: true,
    counterexample: null,
    conjunction: '(p ∨ q) ∧ ¬p ∧ ¬q',
    explanation: '¬p rules out p, and ¬q rules out q, but p∨q requires at least one. Contradiction — valid.',
  },
];

function PremiseList({ premises, conclusion }: { premises: string[]; conclusion: string }) {
  return (
    <div className="space-y-1">
      {premises.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="text-xs text-gray-400 w-4">{i + 1}.</span>
          <span className="font-mono text-sm text-module">{p}</span>
        </div>
      ))}
      <div className="border-t border-border my-1" />
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-400 w-4">∴</span>
        <span className="font-mono text-sm font-bold text-blue-800 dark:text-blue-200">{conclusion}</span>
      </div>
    </div>
  );
}

export function ArgumentValidatorDemo() {
  const [argIdx, setArgIdx] = useState(0);
  const arg = useMemo(() => ARGUMENTS[argIdx], [argIdx]);

  const svgWidth = 400;
  const svgHeight = 140;

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4">
        {ARGUMENTS.map((a, i) => (
          <ToggleButton
            pressed={argIdx === i}
            onPressedChange={() => setArgIdx(i)}
            size="default"
            key={i}
          >
            {a.label}
          </ToggleButton>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        {/* Argument structure */}
        <div className="bg-muted/50 rounded-lg p-4">
          <h4 className="font-semibold text-foreground mb-3 text-sm">{arg.label}</h4>
          <PremiseList premises={arg.premises} conclusion={arg.conclusion} />
        </div>

        {/* Tableau check visualization */}
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-lg p-3">
          <h4 className="font-semibold text-foreground mb-1 text-sm">Satisfiability Check</h4>
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto">
            {/* Conjunction formula */}
            <rect x={50} y={10} width={300} height={28} rx={6}
              className="fill-white dark:fill-gray-800 stroke-blue-400" strokeWidth="1" />
            <text x={200} y={28} textAnchor="middle"
              className="fill-blue-800 dark:fill-blue-200 text-[9px] font-mono">
              {arg.conjunction}
            </text>
            <text x={200} y={8} textAnchor="middle"
              className="fill-gray-500 text-[8px]">premises ∧ ¬conclusion</text>

            <line x1={200} y1={38} x2={200} y2={60}
              className="stroke-blue-400" strokeWidth="1.5" />

            {arg.valid ? (
              <g>
                <rect x={120} y={65} width={160} height={28} rx={6}
                  className="fill-red-100 dark:fill-red-900/40 stroke-red-400" strokeWidth="1.5" />
                <text x={200} y={83} textAnchor="middle"
                  className="fill-red-600 dark:fill-red-400 text-[11px] font-bold">
                  ✗ Unsatisfiable
                </text>
                <text x={200} y={110} textAnchor="middle"
                  className="fill-red-500 text-[9px]">All branches close → Argument is VALID</text>
              </g>
            ) : (
              <g>
                <rect x={120} y={65} width={160} height={28} rx={6}
                  className="fill-green-100 dark:fill-green-900/40 stroke-green-400" strokeWidth="1.5" />
                <text x={200} y={83} textAnchor="middle"
                  className="fill-green-600 dark:fill-green-400 text-[11px] font-bold">
                  ○ Satisfiable
                </text>
                <text x={200} y={110} textAnchor="middle"
                  className="fill-green-500 text-[9px]">Open branch exists → Argument is INVALID</text>
              </g>
            )}
          </svg>
        </div>
      </div>

      {/* Verdict */}
      <div className={`rounded-lg border p-4 mb-4 ${
        arg.valid
          ? 'bg-primary/10 border-primary/30'
          : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800'
      }`}>
        <div className="flex items-center gap-2 mb-2">
          <span className={`text-lg ${arg.valid ? 'text-blue-600' : 'text-amber-600'}`}>
            {arg.valid ? '✓' : '✗'}
          </span>
          <h4 className={`font-bold text-sm ${
            arg.valid ? 'text-blue-800 dark:text-blue-200' : 'text-amber-800 dark:text-amber-200'
          }`}>
            {arg.valid ? 'Valid Argument' : 'Invalid Argument'}
          </h4>
        </div>

        {arg.counterexample && (
          <div className="mb-3">
            <span className="text-xs text-amber-700 dark:text-amber-300 font-semibold">Counterexample: </span>
            <span className="font-mono text-xs">
              {Object.entries(arg.counterexample).map(([v, val]) => (
                <span key={v} className="mr-2">
                  {v}={val ? 'T' : 'F'}
                </span>
              ))}
            </span>
          </div>
        )}

        <p className="text-xs text-muted-foreground">{arg.explanation}</p>
      </div>

      <div className="bg-muted/50 rounded-lg p-3">
        <p className="text-xs text-muted-foreground">
          <strong>Method:</strong> An argument is valid iff the conjunction of premises with the negation
          of the conclusion is unsatisfiable. If satisfiable, the satisfying assignment is a counterexample.
        </p>
      </div>
    </>
  );
}
