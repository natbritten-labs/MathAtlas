'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Step { formula: string; rule: string }
interface Conversion { cnfSteps: Step[]; dnfSteps: Step[]; cnf: string; dnf: string }

const PRESETS = [
  { label: 'p → q', formula: 'p → q' },
  { label: '(p ∧ q) ∨ r', formula: '(p ∧ q) ∨ r' },
  { label: '¬(p ∨ q)', formula: '¬(p ∨ q)' },
  { label: 'p ↔ q', formula: 'p ↔ q' },
];

function convert(idx: number): Conversion {
  if (idx === 0) {
    return {
      cnfSteps: [
        { formula: 'p → q', rule: 'Original formula' },
        { formula: '¬p ∨ q', rule: 'Eliminate →: (A → B) ≡ (¬A ∨ B)' },
      ],
      dnfSteps: [
        { formula: 'p → q', rule: 'Original formula' },
        { formula: '¬p ∨ q', rule: 'Eliminate →: (A → B) ≡ (¬A ∨ B)' },
      ],
      cnf: '¬p ∨ q',
      dnf: '¬p ∨ q',
    };
  }
  if (idx === 1) {
    return {
      cnfSteps: [
        { formula: '(p ∧ q) ∨ r', rule: 'Original formula' },
        { formula: '(p ∨ r) ∧ (q ∨ r)', rule: 'Distribute ∨ over ∧' },
      ],
      dnfSteps: [
        { formula: '(p ∧ q) ∨ r', rule: 'Original formula' },
      ],
      cnf: '(p ∨ r) ∧ (q ∨ r)',
      dnf: '(p ∧ q) ∨ r',
    };
  }
  if (idx === 2) {
    return {
      cnfSteps: [
        { formula: '¬(p ∨ q)', rule: 'Original formula' },
        { formula: '¬p ∧ ¬q', rule: "De Morgan's Law: ¬(A ∨ B) ≡ ¬A ∧ ¬B" },
      ],
      dnfSteps: [
        { formula: '¬(p ∨ q)', rule: 'Original formula' },
        { formula: '¬p ∧ ¬q', rule: "De Morgan's Law: ¬(A ∨ B) ≡ ¬A ∧ ¬B" },
      ],
      cnf: '¬p ∧ ¬q',
      dnf: '¬p ∧ ¬q',
    };
  }
  return {
    cnfSteps: [
      { formula: 'p ↔ q', rule: 'Original formula' },
      { formula: '(p → q) ∧ (q → p)', rule: 'Eliminate ↔: (A ↔ B) ≡ (A → B) ∧ (B → A)' },
      { formula: '(¬p ∨ q) ∧ (¬q ∨ p)', rule: 'Eliminate →: (A → B) ≡ (¬A ∨ B)' },
    ],
    dnfSteps: [
      { formula: 'p ↔ q', rule: 'Original formula' },
      { formula: '(p → q) ∧ (q → p)', rule: 'Eliminate ↔' },
      { formula: '(¬p ∨ q) ∧ (¬q ∨ p)', rule: 'Eliminate →' },
      { formula: '(¬p ∧ ¬q) ∨ (¬p ∧ p) ∨ (q ∧ ¬q) ∨ (q ∧ p)', rule: 'Distribute ∧ over ∨' },
      { formula: '(¬p ∧ ¬q) ∨ (p ∧ q)', rule: 'Simplify contradictions' },
    ],
    cnf: '(¬p ∨ q) ∧ (¬q ∨ p)',
    dnf: '(¬p ∧ ¬q) ∨ (p ∧ q)',
  };
}

export function CNFDNFConverterDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);

  const data = useMemo(() => convert(presetIdx), [presetIdx]);
  const allSteps = useMemo(() => {
    const combined: { formula: string; rule: string; type: 'cnf' | 'dnf' }[] = [];
    for (const s of data.cnfSteps) combined.push({ ...s, type: 'cnf' });
    for (let i = 1; i < data.dnfSteps.length; i++) combined.push({ ...data.dnfSteps[i], type: 'dnf' });
    return combined;
  }, [data]);
  const visibleCount = Math.min(stepIdx + 1, allSteps.length);
  const done = visibleCount >= allSteps.length;

  const selectPreset = useCallback((i: number) => { setPresetIdx(i); setStepIdx(0); }, []);
  const nextStep = useCallback(() => { setStepIdx(prev => Math.min(prev + 1, allSteps.length - 1)); }, [allSteps.length]);

  const rowH = 48;
  const headerH = 36;
  const padding = 16;
  const svgW = 680;
  const resultH = done ? 80 : 0;
  const svgH = headerH + visibleCount * rowH + resultH + padding * 2 + 10;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto" style={{ maxWidth: '100%' }}>
        <rect width={svgW} height={svgH} fill="#0a0a1a" />
        <text x={svgW / 2} y={padding + 14} textAnchor="middle" fill="#93c5fd" fontSize="14" fontWeight="bold">
          Step-by-step conversion
        </text>
        {allSteps.slice(0, visibleCount).map((step, i) => {
          const y = headerH + padding + i * rowH;
          const isCnf = step.type === 'cnf';
          const highlight = i === visibleCount - 1;
          return (
            <g key={i}>
              <rect x={padding} y={y} width={svgW - padding * 2} height={rowH - 4} rx={6}
                fill={highlight ? (isCnf ? '#1e3a5f' : '#2d1b4e') : '#111827'}
                stroke={highlight ? (isCnf ? '#3b82f6' : '#8b5cf6') : '#1e293b'} strokeWidth={highlight ? 2 : 1} />
              <text x={padding + 10} y={y + 16} fill={isCnf ? '#60a5fa' : '#a78bfa'} fontSize="10" fontWeight="bold">
                {isCnf ? 'CNF' : 'DNF'} step {i + 1}
              </text>
              <text x={padding + 10} y={y + 32} fill="#e2e8f0" fontSize="13" fontFamily="monospace">
                {step.formula}
              </text>
              <text x={svgW - padding - 10} y={y + 32} textAnchor="end" fill="#94a3b8" fontSize="10" fontStyle="italic">
                {step.rule}
              </text>
            </g>
          );
        })}
        {done && (
          <g>
            <rect x={padding} y={svgH - resultH - padding + 4} width={(svgW - padding * 3) / 2} height={resultH - 12} rx={8}
              fill="#0f2744" stroke="#3b82f6" strokeWidth={2} />
            <text x={padding + (svgW - padding * 3) / 4} y={svgH - resultH - padding + 26} textAnchor="middle" fill="#60a5fa" fontSize="11" fontWeight="bold">CNF</text>
            <text x={padding + (svgW - padding * 3) / 4} y={svgH - resultH - padding + 50} textAnchor="middle" fill="#e2e8f0" fontSize="14" fontFamily="monospace" fontWeight="bold">{data.cnf}</text>
            <rect x={svgW / 2 + padding / 2} y={svgH - resultH - padding + 4} width={(svgW - padding * 3) / 2} height={resultH - 12} rx={8}
              fill="#1f0f3a" stroke="#8b5cf6" strokeWidth={2} />
            <text x={svgW / 2 + padding / 2 + (svgW - padding * 3) / 4} y={svgH - resultH - padding + 26} textAnchor="middle" fill="#a78bfa" fontSize="11" fontWeight="bold">DNF</text>
            <text x={svgW / 2 + padding / 2 + (svgW - padding * 3) / 4} y={svgH - resultH - padding + 50} textAnchor="middle" fill="#e2e8f0" fontSize="14" fontFamily="monospace" fontWeight="bold">{data.dnf}</text>
          </g>
        )}
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">Formula</label>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p, i) => (
              <ToggleButton
                pressed={presetIdx === i}
                onPressedChange={() => selectPreset(i)}
                key={i}
                className="font-mono"
              >{p.label}</ToggleButton>
            ))}
          </div>
        </div>
        <ActionButton primary size="default" onClick={nextStep} disabled={done}>
          {done ? 'All steps shown' : 'Next Step'}
        </ActionButton>
        <p className="text-xs text-muted-foreground">Watch the step-by-step conversion to Conjunctive Normal Form (CNF) and Disjunctive Normal Form (DNF).</p>
      </div>
    </div>
  );
}
