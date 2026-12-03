'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface ProofLine {
  line: number;
  formula: string;
  justification: string;
}

interface ClassicProof {
  label: string;
  insight: string;
  lines: ProofLine[];
}

const PROOFS: ClassicProof[] = [
  {
    label: 'Identity: p → p',
    insight: 'The simplest conditional proof: assume the antecedent and you already have it.',
    lines: [
      { line: 1, formula: 'p', justification: 'Assume (1)' },
      { line: 2, formula: 'p → p', justification: '→I, discharge (1)' },
    ],
  },
  {
    label: 'Double Negation: ¬¬p → p',
    insight: 'Classical logic lets us eliminate double negation via proof by contradiction.',
    lines: [
      { line: 1, formula: '¬¬p', justification: 'Assume (1)' },
      { line: 2, formula: '¬p', justification: 'Assume (2) for RAA' },
      { line: 3, formula: '⊥', justification: '¬E on 1, 2' },
      { line: 4, formula: 'p', justification: 'RAA, discharge (2)' },
      { line: 5, formula: '¬¬p → p', justification: '→I, discharge (1)' },
    ],
  },
  {
    label: 'Contrapositive: (p→q) → (¬q→¬p)',
    insight: 'If p implies q, then denying q forces us to deny p — the logical backbone of proof by contradiction.',
    lines: [
      { line: 1, formula: 'p → q', justification: 'Assume (1)' },
      { line: 2, formula: '¬q', justification: 'Assume (2)' },
      { line: 3, formula: 'p', justification: 'Assume (3) for RAA' },
      { line: 4, formula: 'q', justification: '→E on 1, 3' },
      { line: 5, formula: '⊥', justification: '¬E on 2, 4' },
      { line: 6, formula: '¬p', justification: '¬I, discharge (3)' },
      { line: 7, formula: '¬q → ¬p', justification: '→I, discharge (2)' },
      { line: 8, formula: '(p→q) → (¬q→¬p)', justification: '→I, discharge (1)' },
    ],
  },
  {
    label: 'De Morgan: ¬(p∧q) → ¬p∨¬q',
    insight: 'Denying a conjunction means at least one conjunct fails — proved by assuming neither fails and reaching contradiction.',
    lines: [
      { line: 1, formula: '¬(p ∧ q)', justification: 'Assume (1)' },
      { line: 2, formula: '¬(¬p ∨ ¬q)', justification: 'Assume (2) for RAA' },
      { line: 3, formula: '¬p', justification: 'Assume (3) for RAA' },
      { line: 4, formula: '¬p ∨ ¬q', justification: '∨I on 3' },
      { line: 5, formula: '⊥', justification: '¬E on 2, 4' },
      { line: 6, formula: 'p', justification: 'RAA, discharge (3)' },
      { line: 7, formula: '¬q', justification: 'Assume (4) for RAA' },
      { line: 8, formula: '¬p ∨ ¬q', justification: '∨I on 7' },
      { line: 9, formula: '⊥', justification: '¬E on 2, 8' },
      { line: 10, formula: 'q', justification: 'RAA, discharge (4)' },
      { line: 11, formula: 'p ∧ q', justification: '∧I on 6, 10' },
      { line: 12, formula: '⊥', justification: '¬E on 1, 11' },
      { line: 13, formula: '¬p ∨ ¬q', justification: 'RAA, discharge (2)' },
      { line: 14, formula: '¬(p∧q) → ¬p∨¬q', justification: '→I, discharge (1)' },
    ],
  },
  {
    label: 'Excluded Middle: p ∨ ¬p',
    insight: 'A cornerstone of classical logic, proved by assuming its negation leads to contradiction with itself.',
    lines: [
      { line: 1, formula: '¬(p ∨ ¬p)', justification: 'Assume (1) for RAA' },
      { line: 2, formula: 'p', justification: 'Assume (2) for RAA' },
      { line: 3, formula: 'p ∨ ¬p', justification: '∨I on 2' },
      { line: 4, formula: '⊥', justification: '¬E on 1, 3' },
      { line: 5, formula: '¬p', justification: '¬I, discharge (2)' },
      { line: 6, formula: 'p ∨ ¬p', justification: '∨I on 5' },
      { line: 7, formula: '⊥', justification: '¬E on 1, 6' },
      { line: 8, formula: 'p ∨ ¬p', justification: 'RAA, discharge (1)' },
    ],
  },
];

export function ClassicProofsDemo() {
  const [proofIdx, setProofIdx] = useState(0);
  const [step, setStep] = useState(0);

  const proof = PROOFS[proofIdx];
  const maxStep = proof.lines.length - 1;

  const visibleLines = useMemo(
    () => proof.lines.slice(0, step + 1),
    [proof, step]
  );

  const handleSelect = useCallback((i: number) => {
    setProofIdx(i);
    setStep(0);
  }, []);

  const W = 520;
  const lineH = 24;
  const headerH = 70;
  const footerH = 40;
  const H = headerH + proof.lines.length * lineH + footerH + 20;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2">
          {PROOFS.map((p, i) => (
            <ToggleButton
              pressed={i === proofIdx}
              onPressedChange={() => handleSelect(i)}
              key={p.label}
            >
              {p.label}
            </ToggleButton>
          ))}
        </div>
      </div>
      <div className="p-4 flex justify-center">
        <svg width={W} height={H} className="block" style={{ maxWidth: '100%' }}>
          <rect width={W} height={H} fill="#0a0a1a" rx={4} />
          {/* Title */}
          <text x={W / 2} y={24} textAnchor="middle" fill="#e2e8f0" fontSize={14} fontFamily="monospace" fontWeight="bold">
            {proof.label}
          </text>
          {/* Insight */}
          <text x={W / 2} y={46} textAnchor="middle" fill="#64748b" fontSize={9} fontFamily="monospace">
            {proof.insight.length > 80 ? proof.insight.slice(0, 78) + '...' : proof.insight}
          </text>
          {/* Column headers */}
          <text x={24} y={headerH} fill="#475569" fontSize={9} fontFamily="monospace">#</text>
          <text x={50} y={headerH} fill="#475569" fontSize={9} fontFamily="monospace">Formula</text>
          <text x={300} y={headerH} fill="#475569" fontSize={9} fontFamily="monospace">Justification</text>
          <line x1={14} y1={headerH + 6} x2={W - 14} y2={headerH + 6} stroke="#334155" strokeWidth={1} />
          {/* Proof lines */}
          {visibleLines.map((ln, i) => {
            const y = headerH + 20 + i * lineH;
            const isCurrent = i === step;
            return (
              <g key={ln.line}>
                {isCurrent && (
                  <rect x={14} y={y - 12} width={W - 28} height={lineH - 2} rx={3}
                    fill="#1e3a5f" stroke="#3b82f6" strokeWidth={1} />
                )}
                <text x={24} y={y} fill={isCurrent ? '#93c5fd' : '#64748b'}
                  fontSize={11} fontFamily="monospace">
                  {ln.line}.
                </text>
                <text x={50} y={y} fill={isCurrent ? '#e2e8f0' : '#cbd5e1'}
                  fontSize={12} fontFamily="monospace" fontWeight={isCurrent ? 'bold' : 'normal'}>
                  {ln.formula}
                </text>
                <text x={300} y={y} fill={isCurrent ? '#fbbf24' : '#64748b'}
                  fontSize={10} fontFamily="monospace">
                  {ln.justification}
                </text>
              </g>
            );
          })}
          {/* Completion message */}
          {step >= maxStep && (
            <text x={W / 2} y={H - 16} textAnchor="middle" fill="#4ade80" fontSize={11} fontFamily="monospace">
              QED — Proof complete
            </text>
          )}
        </svg>
      </div>
      <div className="p-4 border-t border-border flex gap-2">
        <ActionButton
          primary
          size="default"
          onClick={() => setStep((s) => Math.min(s + 1, maxStep))}
          disabled={step >= maxStep}
        >
          Next Step
        </ActionButton>
        <ActionButton onClick={() => setStep(0)} size="default">
          Reset
        </ActionButton>
        <span className="ml-auto text-xs text-muted-foreground self-center">
          Line {step + 1} / {maxStep + 1}
        </span>
      </div>
    </div>
  );
}
