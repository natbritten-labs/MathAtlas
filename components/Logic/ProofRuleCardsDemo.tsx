'use client';

import React, { useState, useMemo } from 'react';

interface RuleCard {
  name: string;
  symbol: string;
  premises: string[];
  conclusion: string;
  intuition: string;
  example: { premises: string[]; conclusion: string; note: string };
}

const RULES: RuleCard[] = [
  {
    name: '→I', symbol: 'Conditional Proof',
    premises: ['[A] ... B'], conclusion: 'A → B',
    intuition: 'Assume A, derive B, discharge assumption.',
    example: { premises: ['[p] ... p'], conclusion: 'p → p', note: 'Assume p, immediately have p.' },
  },
  {
    name: '→E', symbol: 'Modus Ponens',
    premises: ['A → B', 'A'], conclusion: 'B',
    intuition: 'From implication and its antecedent, get the consequent.',
    example: { premises: ['p → q', 'p'], conclusion: 'q', note: 'If p then q; p; therefore q.' },
  },
  {
    name: '∧I', symbol: 'Conjunction Intro',
    premises: ['A', 'B'], conclusion: 'A ∧ B',
    intuition: 'Combine two truths into one conjunction.',
    example: { premises: ['p', 'q'], conclusion: 'p ∧ q', note: 'Both hold, so their conjunction holds.' },
  },
  {
    name: '∧E', symbol: 'Conjunction Elim',
    premises: ['A ∧ B'], conclusion: 'A  (or B)',
    intuition: 'Extract either component from a conjunction.',
    example: { premises: ['p ∧ q'], conclusion: 'p', note: 'From p and q together, extract p.' },
  },
  {
    name: '∨I', symbol: 'Disjunction Intro',
    premises: ['A'], conclusion: 'A ∨ B',
    intuition: 'Weaken a truth to a disjunction.',
    example: { premises: ['p'], conclusion: 'p ∨ q', note: 'p is true, so p or q is true.' },
  },
  {
    name: '∨E', symbol: 'Case Analysis',
    premises: ['A ∨ B', '[A]...C', '[B]...C'], conclusion: 'C',
    intuition: 'Prove C from each disjunct separately.',
    example: { premises: ['p ∨ p', '[p]...p', '[p]...p'], conclusion: 'p', note: 'Either way, we get p.' },
  },
  {
    name: '¬I', symbol: 'Negation Intro',
    premises: ['[A] ... ⊥'], conclusion: '¬A',
    intuition: 'Assume A, derive contradiction, conclude ¬A.',
    example: { premises: ['[p ∧ ¬p] ... ⊥'], conclusion: '¬(p ∧ ¬p)', note: 'A contradiction refutes itself.' },
  },
  {
    name: '¬E', symbol: 'Negation Elim',
    premises: ['A', '¬A'], conclusion: '⊥',
    intuition: 'A statement and its negation give a contradiction.',
    example: { premises: ['p', '¬p'], conclusion: '⊥', note: 'p and not-p cannot both hold.' },
  },
  {
    name: 'RAA', symbol: 'Reductio (Double Negation Elim)',
    premises: ['[¬A] ... ⊥'], conclusion: 'A',
    intuition: 'Assume ¬A, derive contradiction, conclude A (classical logic).',
    example: { premises: ['[¬p] ... ⊥'], conclusion: 'p', note: 'Equivalent to ¬¬p ⊢ p; this rule is what makes the logic classical.' },
  },
  {
    name: '⊥E', symbol: 'Ex Falso',
    premises: ['⊥'], conclusion: 'A',
    intuition: 'From falsehood, anything follows.',
    example: { premises: ['⊥'], conclusion: 'q', note: 'Contradiction lets you derive any q.' },
  },
];

export function ProofRuleCardsDemo() {
  const [selected, setSelected] = useState<number | null>(null);

  const cols = 3;
  const cardW = 154;
  const cardH = 130;
  const gap = 10;
  const W = cols * cardW + (cols - 1) * gap + 20;
  const expandedH = 90;

  const rows = Math.ceil(RULES.length / cols);
  const baseH = rows * cardH + (rows - 1) * gap + 30;
  const H = selected !== null ? baseH + expandedH : baseH;

  const cardPositions = useMemo(() =>
    RULES.map((_, i) => ({
      x: 10 + (i % cols) * (cardW + gap),
      y: 20 + Math.floor(i / cols) * (cardH + gap),
    })),
    []
  );

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-4 flex justify-center overflow-x-auto">
        <svg width={W} height={H} className="block" style={{ maxWidth: '100%' }}>
          <rect width={W} height={H} fill="#0a0a1a" rx={4} />
          {RULES.map((rule, i) => {
            const pos = cardPositions[i];
            const isSel = selected === i;
            return (
              <g key={rule.name} onClick={() => setSelected(isSel ? null : i)} className="cursor-pointer">
                <rect x={pos.x} y={pos.y} width={cardW} height={cardH} rx={6}
                  fill={isSel ? '#1e3a5f' : '#1e293b'}
                  stroke={isSel ? '#3b82f6' : '#334155'}
                  strokeWidth={isSel ? 2 : 1} />
                {/* Rule name */}
                <text x={pos.x + cardW / 2} y={pos.y + 20} textAnchor="middle"
                  fill={isSel ? '#93c5fd' : '#e2e8f0'} fontSize={14} fontWeight="bold" fontFamily="monospace">
                  {rule.name}
                </text>
                <text x={pos.x + cardW / 2} y={pos.y + 34} textAnchor="middle"
                  fill="#64748b" fontSize={8} fontFamily="monospace">
                  {rule.symbol}
                </text>
                {/* Premises */}
                {rule.premises.map((p, j) => (
                  <text key={j} x={pos.x + cardW / 2} y={pos.y + 52 + j * 12} textAnchor="middle"
                    fill="#cbd5e1" fontSize={9} fontFamily="monospace">
                    {p}
                  </text>
                ))}
                {/* Inference line */}
                <line
                  x1={pos.x + 20} y1={pos.y + 55 + rule.premises.length * 12}
                  x2={pos.x + cardW - 20} y2={pos.y + 55 + rule.premises.length * 12}
                  stroke="#64748b" strokeWidth={1.5} />
                {/* Conclusion */}
                <text x={pos.x + cardW / 2} y={pos.y + 68 + rule.premises.length * 12}
                  textAnchor="middle" fill="#93c5fd" fontSize={10} fontFamily="monospace" fontWeight="bold">
                  {rule.conclusion}
                </text>
                {/* Intuition */}
                <text x={pos.x + cardW / 2} y={pos.y + cardH - 8} textAnchor="middle"
                  fill="#475569" fontSize={7} fontFamily="monospace">
                  {rule.intuition.length > 40 ? rule.intuition.slice(0, 38) + '...' : rule.intuition}
                </text>
              </g>
            );
          })}
          {/* Expanded example */}
          {selected !== null && (
            <g>
              <rect x={10} y={baseH - 10} width={W - 20} height={expandedH - 10} rx={6}
                fill="#172554" stroke="#3b82f6" strokeWidth={1.5} />
              <text x={20} y={baseH + 10} fill="#93c5fd" fontSize={12} fontFamily="monospace" fontWeight="bold">
                Example: {RULES[selected].name}
              </text>
              {RULES[selected].example.premises.map((p, i) => (
                <text key={i} x={30} y={baseH + 28 + i * 14} fill="#cbd5e1" fontSize={11} fontFamily="monospace">
                  {p}
                </text>
              ))}
              <line x1={30} y1={baseH + 32 + RULES[selected].example.premises.length * 14}
                x2={200} y2={baseH + 32 + RULES[selected].example.premises.length * 14}
                stroke="#3b82f6" strokeWidth={1.5} />
              <text x={30} y={baseH + 46 + RULES[selected].example.premises.length * 14}
                fill="#93c5fd" fontSize={11} fontFamily="monospace" fontWeight="bold">
                {RULES[selected].example.conclusion}
              </text>
              <text x={W / 2} y={baseH + expandedH - 18} textAnchor="middle"
                fill="#64748b" fontSize={10} fontFamily="monospace">
                {RULES[selected].example.note}
              </text>
            </g>
          )}
        </svg>
      </div>
      <div className="p-3 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground">
          Click any card to see a concrete example. Premises are above the line; conclusion is below.
        </p>
      </div>
    </div>
  );
}
