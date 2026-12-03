'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface FormulaEntry {
  label: string;
  tokens: string[];
  bindings: { varIdx: number; qIdx: number }[];
  free: string[];
  boundVars: string[];
}

const FORMULAS: FormulaEntry[] = [
  {
    label: '∀x (P(x) → Q(x))',
    tokens: ['∀x', ' ', '(', 'P', '(', 'x', ')', ' ', '→', ' ', 'Q', '(', 'x', ')', ')'],
    bindings: [
      { varIdx: 5, qIdx: 0 },
      { varIdx: 12, qIdx: 0 },
    ],
    free: [],
    boundVars: ['x'],
  },
  {
    label: '∃x P(x) ∧ Q(y)',
    tokens: ['∃x', ' ', 'P', '(', 'x', ')', ' ', '∧', ' ', 'Q', '(', 'y', ')'],
    bindings: [{ varIdx: 4, qIdx: 0 }],
    free: ['y'],
    boundVars: ['x'],
  },
  {
    label: '∀x ∃y (R(x,y) → P(x))',
    tokens: ['∀x', ' ', '∃y', ' ', '(', 'R', '(', 'x', ',', 'y', ')', ' ', '→', ' ', 'P', '(', 'x', ')', ')'],
    bindings: [
      { varIdx: 7, qIdx: 0 },
      { varIdx: 9, qIdx: 2 },
      { varIdx: 16, qIdx: 0 },
    ],
    free: [],
    boundVars: ['x', 'y'],
  },
  {
    label: '∀x P(x) → P(y)',
    tokens: ['∀x', ' ', 'P', '(', 'x', ')', ' ', '→', ' ', 'P', '(', 'y', ')'],
    bindings: [{ varIdx: 4, qIdx: 0 }],
    free: ['y'],
    boundVars: ['x'],
  },
];

const isVar = (t: string) => /^[a-z]$/.test(t);

export function VariableBindingDemo() {
  const [formulaIdx, setFormulaIdx] = useState(0);
  const formula = FORMULAS[formulaIdx];

  const layout = useMemo(() => {
    const positions: { text: string; x: number; isVar: boolean; isBound: boolean; isQuantifier: boolean }[] = [];
    let cx = 30;
    const charW = 14;
    for (let i = 0; i < formula.tokens.length; i++) {
      const t = formula.tokens[i];
      const isQ = /^[∀∃]/.test(t);
      const iv = isVar(t);
      const binding = formula.bindings.find((b) => b.varIdx === i);
      positions.push({ text: t, x: cx, isVar: iv, isBound: iv && !!binding, isQuantifier: isQ });
      cx += t.length * charW;
    }
    return positions;
  }, [formula]);

  const arcs = useMemo(() => {
    return formula.bindings.map((b) => {
      const varPos = layout[b.varIdx];
      const qPos = layout[b.qIdx];
      return { x1: qPos.x + 10, x2: varPos.x + 5, y: 120 };
    });
  }, [formula, layout]);

  const W = 500;
  const H = 280;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2">
          {FORMULAS.map((f, i) => (
            <ToggleButton
              pressed={i === formulaIdx}
              onPressedChange={() => setFormulaIdx(i)}
              key={f.label}
              className="font-mono"
            >
              {f.label}
            </ToggleButton>
          ))}
        </div>
      </div>
      <div className="p-4 flex justify-center">
        <svg width={W} height={H} className="block" style={{ maxWidth: '100%' }}>
          <rect width={W} height={H} fill="#0a0a1a" rx={4} />
          <text x={W / 2} y={28} textAnchor="middle" fill="#94a3b8" fontSize={12} fontFamily="monospace">
            Variable Binding Visualizer
          </text>
          {/* Formula tokens */}
          {layout.map((pos, i) => {
            const isFreeVar = pos.isVar && !pos.isBound;
            const color = pos.isQuantifier ? '#3b82f6' : pos.isBound ? '#3b82f6' : isFreeVar ? '#ef4444' : '#e2e8f0';
            return (
              <text key={i} x={pos.x} y={80} fill={color} fontSize={16}
                fontFamily="monospace" fontWeight={pos.isQuantifier || pos.isVar ? 'bold' : 'normal'}
                textDecoration={pos.isBound ? 'underline' : isFreeVar ? 'underline' : 'none'}>
                {pos.text}
              </text>
            );
          })}
          {/* Binding arcs */}
          {arcs.map((arc, i) => {
            const midX = (arc.x1 + arc.x2) / 2;
            const dist = Math.abs(arc.x2 - arc.x1);
            const arcH = Math.min(20 + dist * 0.15, 40);
            return (
              <path key={i}
                d={`M ${arc.x1} 88 Q ${midX} ${88 + arcH} ${arc.x2} 88`}
                fill="none" stroke="#3b82f6" strokeWidth={1.5} opacity={0.6}
                strokeDasharray="4 2" />
            );
          })}
          {/* Legend */}
          <circle cx={30} cy={155} r={6} fill="#3b82f6" />
          <text x={44} y={159} fill="#93c5fd" fontSize={11} fontFamily="monospace">Bound variable</text>
          <circle cx={200} cy={155} r={6} fill="#ef4444" />
          <text x={214} y={159} fill="#fca5a5" fontSize={11} fontFamily="monospace">Free variable</text>
          {/* Free / Bound lists */}
          <text x={30} y={200} fill="#94a3b8" fontSize={12} fontFamily="monospace">
            Free variables: {'{'}
            {formula.free.length > 0 ? formula.free.join(', ') : '∅'}
            {'}'}
          </text>
          <text x={30} y={225} fill="#94a3b8" fontSize={12} fontFamily="monospace">
            Bound variables: {'{'}
            {formula.boundVars.length > 0 ? formula.boundVars.join(', ') : '∅'}
            {'}'}
          </text>
          {formula.free.length > 0 && (
            <text x={30} y={255} fill="#fbbf24" fontSize={10} fontFamily="monospace">
              ⚠ Formula is open (has free variables) — truth depends on assignment
            </text>
          )}
          {formula.free.length === 0 && (
            <text x={30} y={255} fill="#4ade80" fontSize={10} fontFamily="monospace">
              ✓ Formula is closed (a sentence) — has a definite truth value
            </text>
          )}
        </svg>
      </div>
      <div className="p-3 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground">
          Arcs connect each bound variable to its quantifier. Free variables (red) have no binding quantifier.
        </p>
      </div>
    </div>
  );
}
