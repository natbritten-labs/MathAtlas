'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Candidate {
  label: string;
  description: string;
  isModel: boolean;
  failedAxiom: string | null;
  edges?: [number, number][];
  table?: number[][];
}

interface AxiomSystem {
  label: string;
  axioms: string[];
  domain: string;
  candidates: Candidate[];
}

const SYSTEMS: AxiomSystem[] = [
  {
    label: 'Total Order axioms',
    axioms: ['Reflexive: a ≤ a', 'Antisymmetric: a ≤ b ∧ b ≤ a → a = b', 'Transitive: a ≤ b ∧ b ≤ c → a ≤ c', 'Total: a ≤ b ∨ b ≤ a'],
    domain: '{1, 2, 3}',
    candidates: [
      { label: '1 ≤ 2 ≤ 3', description: 'Standard order', isModel: true, failedAxiom: null, edges: [[0, 1], [1, 2], [0, 2]] },
      { label: '3 ≤ 2 ≤ 1', description: 'Reverse order', isModel: true, failedAxiom: null, edges: [[2, 1], [1, 0], [2, 0]] },
      { label: '1 ≤ 2, 1 ≤ 3', description: '2 and 3 incomparable', isModel: false, failedAxiom: 'Total: 2 ≤ 3 or 3 ≤ 2 fails', edges: [[0, 1], [0, 2]] },
      { label: '1 ≤ 2 ≤ 3 ≤ 1', description: 'Cyclic order', isModel: false, failedAxiom: 'Antisymmetric: 1 ≤ 3 ∧ 3 ≤ 1 but 1 ≠ 3', edges: [[0, 1], [1, 2], [2, 0]] },
      { label: '2 ≤ 1 ≤ 3', description: 'Order 2,1,3', isModel: true, failedAxiom: null, edges: [[1, 0], [0, 2], [1, 2]] },
    ],
  },
  {
    label: 'Simple Graph axioms',
    axioms: ['Symmetric: edge(a,b) → edge(b,a)', 'Irreflexive: ¬edge(a,a)', 'At most one edge per pair'],
    domain: 'Vertices {1, 2, 3}',
    candidates: [
      { label: 'Triangle', description: '1-2, 2-3, 1-3', isModel: true, failedAxiom: null, edges: [[0, 1], [1, 2], [0, 2]] },
      { label: 'Path', description: '1-2, 2-3', isModel: true, failedAxiom: null, edges: [[0, 1], [1, 2]] },
      { label: 'Self-loop', description: '1-1, 1-2', isModel: false, failedAxiom: 'Irreflexive: edge(1,1) exists', edges: [[0, 0], [0, 1]] },
      { label: 'Directed', description: '1→2 only', isModel: false, failedAxiom: 'Symmetric: edge(1,2) but not edge(2,1)', edges: [[0, 1]] },
      { label: 'Empty graph', description: 'No edges', isModel: true, failedAxiom: null, edges: [] },
      { label: 'Single edge', description: '1-2', isModel: true, failedAxiom: null, edges: [[0, 1]] },
    ],
  },
  {
    label: 'Abelian Group axioms',
    axioms: ['Closure: a*b in G', 'Associative: (a*b)*c = a*(b*c)', 'Identity: e*a = a', 'Inverse: a*a⁻¹ = e', 'Commutative: a*b = b*a'],
    domain: '{0, 1} with operation *',
    candidates: [
      { label: 'Z₂ (XOR)', description: '0*0=0, 0*1=1, 1*0=1, 1*1=0', isModel: true, failedAxiom: null, table: [[0, 1], [1, 0]] },
      { label: 'AND', description: '0*0=0, 0*1=0, 1*0=0, 1*1=1', isModel: false, failedAxiom: 'Inverse: 0 has no inverse (0*x=0 for all x, never 1)', table: [[0, 0], [0, 1]] },
      { label: 'OR', description: '0*0=0, 0*1=1, 1*0=1, 1*1=1', isModel: false, failedAxiom: 'Inverse: 1 has no inverse (1*x ≥ 1, never 0)', table: [[0, 1], [1, 1]] },
      { label: 'Constant 0', description: '0*0=0, 0*1=0, 1*0=0, 1*1=0', isModel: false, failedAxiom: 'Identity: no e with e*1=1', table: [[0, 0], [0, 0]] },
      { label: 'XNOR', description: '0*0=1, 0*1=0, 1*0=0, 1*1=1', isModel: true, failedAxiom: null, table: [[1, 0], [0, 1]] },
    ],
  },
];

export function ModelsTheoriesDemo() {
  const [sysIdx, setSysIdx] = useState(0);
  const [selectedCandidate, setSelectedCandidate] = useState<number | null>(null);

  const system = SYSTEMS[sysIdx];
  const selectSystem = useCallback((i: number) => { setSysIdx(i); setSelectedCandidate(null); }, []);
  const modelCount = useMemo(() => system.candidates.filter(c => c.isModel).length, [system]);

  const cardW = 100; const cardH = 100; const gap = 12; const pad = 20;
  const cols = Math.min(system.candidates.length, 3);
  const rowCount = Math.ceil(system.candidates.length / cols);
  const gridW = cols * (cardW + gap) - gap;
  const gridH = rowCount * (cardH + gap) - gap;
  const axiomH = 20 + system.axioms.length * 18;
  const svgW = Math.max(gridW + pad * 2, 500);
  const svgH = pad + axiomH + 16 + gridH + 60;
  const gridOx = (svgW - gridW) / 2;
  const gridOy = pad + axiomH + 16;

  const nodePos = [[30, 30], [70, 30], [50, 75]];

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto" style={{ maxWidth: '100%' }}>
        <rect width={svgW} height={svgH} fill="#0a0a1a" />
        {/* Axioms */}
        <text x={svgW / 2} y={pad + 14} textAnchor="middle" fill="#93c5fd" fontSize="13" fontWeight="bold">
          {system.label} on {system.domain}
        </text>
        {system.axioms.map((ax, i) => (
          <text key={i} x={pad + 10} y={pad + 34 + i * 18} fill="#94a3b8" fontSize="11" fontFamily="monospace">{ax}</text>
        ))}
        {/* Candidate cards */}
        {system.candidates.map((cand, i) => {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const cx = gridOx + col * (cardW + gap);
          const cy = gridOy + row * (cardH + gap);
          const isSel = selectedCandidate === i;
          const borderColor = cand.isModel ? '#3b82f6' : '#4b5563';
          const bgColor = cand.isModel ? '#0f2744' : '#1a1a2e';
          return (
            <g key={i} onClick={() => setSelectedCandidate(isSel ? null : i)} style={{ cursor: 'pointer' }}>
              <rect x={cx} y={cy} width={cardW} height={cardH} rx={6}
                fill={bgColor} stroke={isSel ? '#f59e0b' : borderColor} strokeWidth={isSel ? 2.5 : 1.5} />
              {/* Mini diagram */}
              {cand.edges !== undefined && (
                <g>
                  {cand.edges.map(([a, b], ei) => (
                    <line key={ei}
                      x1={cx + nodePos[a][0] * cardW / 100} y1={cy + 10 + nodePos[a][1] * 0.5}
                      x2={cx + nodePos[b][0] * cardW / 100} y2={cy + 10 + nodePos[b][1] * 0.5}
                      stroke={cand.isModel ? '#3b82f6' : '#4b5563'} strokeWidth={1.5} />
                  ))}
                  {nodePos.map(([nx, ny], ni) => (
                    <circle key={ni} cx={cx + nx * cardW / 100} cy={cy + 10 + ny * 0.5} r={4}
                      fill={cand.isModel ? '#60a5fa' : '#6b7280'} />
                  ))}
                </g>
              )}
              {/* Mini table */}
              {cand.table && (
                <g>
                  {cand.table.map((trow, ri) =>
                    trow.map((val, ci) => (
                      <text key={`${ri}-${ci}`} x={cx + 30 + ci * 22} y={cy + 26 + ri * 16}
                        fill={cand.isModel ? '#60a5fa' : '#6b7280'} fontSize="10" fontFamily="monospace" textAnchor="middle">{val}</text>
                    ))
                  )}
                </g>
              )}
              {/* Label */}
              <text x={cx + cardW / 2} y={cy + cardH - 18} textAnchor="middle" fill="#e2e8f0" fontSize="9" fontWeight="bold">
                {cand.label}
              </text>
              {/* Model / Non-model badge */}
              {cand.isModel ? (
                <text x={cx + cardW / 2} y={cy + cardH - 6} textAnchor="middle" fill="#22c55e" fontSize="9" fontWeight="bold">
                  ✓ Model
                </text>
              ) : (
                <g>
                  <line x1={cx + 4} y1={cy + 4} x2={cx + cardW - 4} y2={cy + cardH - 4} stroke="#ef444480" strokeWidth={1.5} />
                  <text x={cx + cardW / 2} y={cy + cardH - 6} textAnchor="middle" fill="#ef4444" fontSize="9" fontWeight="bold">
                    ✗ Not a model
                  </text>
                </g>
              )}
            </g>
          );
        })}
        {/* Selected info */}
        {selectedCandidate !== null && !system.candidates[selectedCandidate].isModel && (
          <text x={svgW / 2} y={gridOy + gridH + 20} textAnchor="middle" fill="#f59e0b" fontSize="11">
            Fails: {system.candidates[selectedCandidate].failedAxiom}
          </text>
        )}
        {selectedCandidate !== null && system.candidates[selectedCandidate].isModel && (
          <text x={svgW / 2} y={gridOy + gridH + 20} textAnchor="middle" fill="#22c55e" fontSize="11">
            {system.candidates[selectedCandidate].description} — satisfies all axioms
          </text>
        )}
        {/* Summary */}
        <text x={svgW / 2} y={svgH - 10} textAnchor="middle" fill="#94a3b8" fontSize="12" fontWeight="bold">
          Models found: {modelCount} out of {system.candidates.length} candidates
        </text>
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">Axiom System</label>
          <div className="flex flex-wrap gap-1.5">
            {SYSTEMS.map((s, i) => (
              <ToggleButton pressed={sysIdx === i} onPressedChange={() => selectSystem(i)} key={i}>
                {s.label}
              </ToggleButton>
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Click a candidate structure to see which axiom it fails (if any). Blue-bordered structures are models that satisfy all axioms.</p>
      </div>
    </div>
  );
}
