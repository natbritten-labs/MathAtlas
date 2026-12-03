'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface TreeNode {
  formula: string;
  rule: string;
  isAssumption: boolean;
  discharged: boolean;
  children: number[];
  depth: number;
}

interface ProofGoal {
  label: string;
  nodes: TreeNode[];
  revealOrder: number[];
}

const PROOFS: ProofGoal[] = [
  {
    label: 'p → p',
    nodes: [
      { formula: 'p → p', rule: '→I (1)', isAssumption: false, discharged: false, children: [1], depth: 0 },
      { formula: 'p', rule: 'Assume (1)', isAssumption: true, discharged: true, children: [], depth: 1 },
    ],
    revealOrder: [0, 1],
  },
  {
    label: 'p ∧ q → q ∧ p',
    nodes: [
      { formula: 'p ∧ q → q ∧ p', rule: '→I (1)', isAssumption: false, discharged: false, children: [1], depth: 0 },
      { formula: 'q ∧ p', rule: '∧I', isAssumption: false, discharged: false, children: [2, 3], depth: 1 },
      { formula: 'q', rule: '∧E₂', isAssumption: false, discharged: false, children: [4], depth: 2 },
      { formula: 'p', rule: '∧E₁', isAssumption: false, discharged: false, children: [5], depth: 2 },
      { formula: 'p ∧ q', rule: 'Assume (1)', isAssumption: true, discharged: true, children: [], depth: 3 },
      { formula: 'p ∧ q', rule: 'Assume (1)', isAssumption: true, discharged: true, children: [], depth: 3 },
    ],
    revealOrder: [0, 1, 2, 3, 4, 5],
  },
  {
    label: 'p → ¬¬p',
    nodes: [
      { formula: 'p → ¬¬p', rule: '→I (1)', isAssumption: false, discharged: false, children: [1], depth: 0 },
      { formula: '¬¬p', rule: '¬I (2)', isAssumption: false, discharged: false, children: [2], depth: 1 },
      { formula: '⊥', rule: '¬E', isAssumption: false, discharged: false, children: [3, 4], depth: 2 },
      { formula: '¬p', rule: 'Assume (2)', isAssumption: true, discharged: true, children: [], depth: 3 },
      { formula: 'p', rule: 'Assume (1)', isAssumption: true, discharged: true, children: [], depth: 3 },
    ],
    revealOrder: [0, 1, 2, 3, 4],
  },
  {
    label: '(p→q) → (¬q→¬p)',
    nodes: [
      { formula: '(p→q) → (¬q→¬p)', rule: '→I (1)', isAssumption: false, discharged: false, children: [1], depth: 0 },
      { formula: '¬q → ¬p', rule: '→I (2)', isAssumption: false, discharged: false, children: [2], depth: 1 },
      { formula: '¬p', rule: '¬I (3)', isAssumption: false, discharged: false, children: [3], depth: 2 },
      { formula: '⊥', rule: '¬E', isAssumption: false, discharged: false, children: [4, 5], depth: 3 },
      { formula: '¬q', rule: 'Assume (2)', isAssumption: true, discharged: true, children: [], depth: 4 },
      { formula: 'q', rule: '→E', isAssumption: false, discharged: false, children: [6, 7], depth: 4 },
      { formula: 'p → q', rule: 'Assume (1)', isAssumption: true, discharged: true, children: [], depth: 5 },
      { formula: 'p', rule: 'Assume (3)', isAssumption: true, discharged: true, children: [], depth: 5 },
    ],
    revealOrder: [0, 1, 2, 3, 4, 5, 6, 7],
  },
];

export function ProofTreeBuilderDemo() {
  const [proofIdx, setProofIdx] = useState(0);
  const [step, setStep] = useState(0);

  const proof = PROOFS[proofIdx];
  const maxStep = proof.revealOrder.length - 1;

  const visibleNodes = useMemo(() => {
    const visible = new Set<number>();
    for (let i = 0; i <= step; i++) {
      visible.add(proof.revealOrder[i]);
    }
    return visible;
  }, [proof, step]);

  const handleSelect = useCallback((i: number) => {
    setProofIdx(i);
    setStep(0);
  }, []);

  const maxDepth = useMemo(
    () => Math.max(...proof.nodes.map((n) => n.depth)),
    [proof]
  );

  const W = 520;
  const H = 360;
  const levelH = 52;
  const bottomY = H - 40;

  const nodePositions = useMemo(() => {
    const levels: Map<number, number[]> = new Map();
    for (let i = 0; i < proof.nodes.length; i++) {
      const d = proof.nodes[i].depth;
      if (!levels.has(d)) levels.set(d, []);
      levels.get(d)!.push(i);
    }
    const pos = new Map<number, { x: number; y: number }>();
    for (const [d, indices] of levels) {
      const y = bottomY - d * levelH;
      const count = indices.length;
      for (let j = 0; j < count; j++) {
        const x = (W / (count + 1)) * (j + 1);
        pos.set(indices[j], { x, y });
      }
    }
    return pos;
  }, [proof, W, bottomY]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2">
          {PROOFS.map((p, i) => (
            <ToggleButton
              pressed={i === proofIdx}
              onPressedChange={() => handleSelect(i)}
              key={p.label}
              className="font-mono"
            >
              {p.label}
            </ToggleButton>
          ))}
        </div>
      </div>
      <div className="p-4 flex justify-center">
        <svg width={W} height={H} className="block" style={{ maxWidth: '100%' }}>
          <rect width={W} height={H} fill="#0a0a1a" rx={4} />
          <text x={W / 2} y={20} textAnchor="middle" fill="#64748b" fontSize={10} fontFamily="monospace">
            Proof tree — conclusion at bottom, assumptions at top (depth {maxDepth})
          </text>
          {/* Edges */}
          {proof.nodes.map((node, i) => {
            if (!visibleNodes.has(i)) return null;
            const pos = nodePositions.get(i);
            if (!pos) return null;
            return node.children.map((cIdx) => {
              if (!visibleNodes.has(cIdx)) return null;
              const cPos = nodePositions.get(cIdx);
              if (!cPos) return null;
              return (
                <line key={`${i}-${cIdx}`}
                  x1={pos.x} y1={pos.y - 10} x2={cPos.x} y2={cPos.y + 10}
                  stroke="#475569" strokeWidth={1.5} />
              );
            });
          })}
          {/* Nodes */}
          {proof.nodes.map((node, i) => {
            if (!visibleNodes.has(i)) return null;
            const pos = nodePositions.get(i);
            if (!pos) return null;
            const isLatest = proof.revealOrder[step] === i;
            const isAssump = node.isAssumption;
            return (
              <g key={i}>
                <rect x={pos.x - 58} y={pos.y - 14} width={116} height={28} rx={4}
                  fill={isLatest ? '#1e3a5f' : isAssump ? '#1a1a2e' : '#1e293b'}
                  stroke={isLatest ? '#3b82f6' : isAssump ? '#6366f1' : '#334155'}
                  strokeWidth={isLatest ? 2 : 1} />
                <text x={pos.x} y={pos.y - 1} textAnchor="middle"
                  fill={isLatest ? '#93c5fd' : '#e2e8f0'} fontSize={11} fontFamily="monospace"
                  fontWeight={isLatest ? 'bold' : 'normal'}
                  textDecoration={node.discharged && !isLatest ? 'line-through' : 'none'}>
                  {isAssump ? `[${node.formula}]` : node.formula}
                </text>
                <text x={pos.x} y={pos.y + 11} textAnchor="middle"
                  fill="#fbbf24" fontSize={8} fontFamily="monospace">
                  {node.rule}
                </text>
              </g>
            );
          })}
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
          Step {step + 1} / {maxStep + 1}
        </span>
      </div>
    </div>
  );
}
