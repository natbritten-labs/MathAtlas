'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface ConversionStep {
  formula: string;
  rule: string;
}

interface PrenexExample {
  label: string;
  steps: ConversionStep[];
}

const EXAMPLES: PrenexExample[] = [
  {
    label: '¬∀x P(x)',
    steps: [
      { formula: '¬∀x P(x)', rule: 'Original formula' },
      { formula: '∃x ¬P(x)', rule: '¬∀x φ  ≡  ∃x ¬φ' },
    ],
  },
  {
    label: '∀x P(x) → ∃y Q(y)',
    steps: [
      { formula: '∀x P(x) → ∃y Q(y)', rule: 'Original formula' },
      { formula: '¬∀x P(x) ∨ ∃y Q(y)', rule: 'A → B  ≡  ¬A ∨ B' },
      { formula: '∃x ¬P(x) ∨ ∃y Q(y)', rule: '¬∀x φ  ≡  ∃x ¬φ' },
      { formula: '∃x (¬P(x) ∨ ∃y Q(y))', rule: 'Pull ∃x out (y not in scope of x)' },
      { formula: '∃x ∃y (¬P(x) ∨ Q(y))', rule: 'Pull ∃y out' },
    ],
  },
  {
    label: '¬(∃x P(x) ∧ ∀y Q(y))',
    steps: [
      { formula: '¬(∃x P(x) ∧ ∀y Q(y))', rule: 'Original formula' },
      { formula: '¬∃x P(x) ∨ ¬∀y Q(y)', rule: 'De Morgan: ¬(A ∧ B) ≡ ¬A ∨ ¬B' },
      { formula: '∀x ¬P(x) ∨ ¬∀y Q(y)', rule: '¬∃x φ  ≡  ∀x ¬φ' },
      { formula: '∀x ¬P(x) ∨ ∃y ¬Q(y)', rule: '¬∀y φ  ≡  ∃y ¬φ' },
      { formula: '∀x (¬P(x) ∨ ∃y ¬Q(y))', rule: 'Pull ∀x out' },
      { formula: '∀x ∃y (¬P(x) ∨ ¬Q(y))', rule: 'Pull ∃y out — Prenex form!' },
    ],
  },
  {
    label: '∀x P(x) ∨ ∃x Q(x)',
    steps: [
      { formula: '∀x P(x) ∨ ∃x Q(x)', rule: 'Original formula' },
      { formula: '∀x P(x) ∨ ∃z Q(z)', rule: 'Rename: x → z in ∃x Q(x) to avoid capture' },
      { formula: '∀x (P(x) ∨ ∃z Q(z))', rule: 'Pull ∀x out' },
      { formula: '∀x ∃z (P(x) ∨ Q(z))', rule: 'Pull ∃z out — Prenex form!' },
    ],
  },
];

export function PrenexNormalFormDemo() {
  const [exIdx, setExIdx] = useState(0);
  const [step, setStep] = useState(0);

  const example = EXAMPLES[exIdx];
  const maxStep = example.steps.length - 1;
  const isFinal = step >= maxStep;

  const visibleSteps = useMemo(
    () => example.steps.slice(0, step + 1),
    [example, step]
  );

  const handleSelect = useCallback((i: number) => {
    setExIdx(i);
    setStep(0);
  }, []);

  const handleNext = useCallback(() => {
    setStep((s) => Math.min(s + 1, maxStep));
  }, [maxStep]);

  const handleReset = useCallback(() => {
    setStep(0);
  }, []);

  const W = 520;
  const H = 340;
  const rowH = 44;
  const startY = 50;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex, i) => (
            <ToggleButton
              pressed={i === exIdx}
              onPressedChange={() => handleSelect(i)}
              key={ex.label}
              className="font-mono"
            >
              {ex.label}
            </ToggleButton>
          ))}
        </div>
      </div>
      <div className="p-4 flex justify-center">
        <svg width={W} height={H} className="block" style={{ maxWidth: '100%' }}>
          <rect width={W} height={H} fill="#0a0a1a" rx={4} />
          <text x={W / 2} y={28} textAnchor="middle" fill="#94a3b8" fontSize={12} fontFamily="monospace">
            Prenex Normal Form Conversion
          </text>
          {visibleSteps.map((s, i) => {
            const y = startY + i * rowH;
            const isLast = i === visibleSteps.length - 1;
            const isFinalStep = i === maxStep;
            return (
              <g key={i}>
                {/* Step number */}
                <text x={16} y={y + 4} fill="#64748b" fontSize={11} fontFamily="monospace">
                  {i + 1}.
                </text>
                {/* Formula */}
                {isFinalStep && (
                  <rect x={32} y={y - 14} width={W - 64} height={26} rx={4}
                    fill="#1e3a5f" stroke="#3b82f6" strokeWidth={1.5} />
                )}
                <text x={40} y={y + 4} fill={isLast ? '#e2e8f0' : '#94a3b8'}
                  fontSize={isFinalStep ? 14 : 13} fontFamily="monospace"
                  fontWeight={isLast ? 'bold' : 'normal'}>
                  {s.formula}
                </text>
                {/* Rule */}
                {i > 0 && (
                  <text x={40} y={y + 18} fill="#fbbf24" fontSize={9} fontFamily="monospace">
                    {s.rule}
                  </text>
                )}
                {/* Arrow between steps */}
                {i < visibleSteps.length - 1 && (
                  <text x={W / 2} y={y + rowH - 14} textAnchor="middle" fill="#475569" fontSize={14}>↓</text>
                )}
              </g>
            );
          })}
          {isFinal && (
            <text x={W / 2} y={H - 16} textAnchor="middle" fill="#4ade80" fontSize={11} fontFamily="monospace">
              Prenex normal form achieved — all quantifiers at the front
            </text>
          )}
        </svg>
      </div>
      <div className="p-4 border-t border-border flex gap-2">
        <ActionButton primary size="default" onClick={handleNext} disabled={isFinal}>
          Next Step
        </ActionButton>
        <ActionButton onClick={handleReset} size="default">
          Reset
        </ActionButton>
        <span className="ml-auto text-xs text-muted-foreground self-center">
          Step {step + 1} / {maxStep + 1}
        </span>
      </div>
    </div>
  );
}
