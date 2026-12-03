'use client';

import React, { useState } from 'react';
import { buildCayleyDiagram, forceDirectedLayout } from '@/lib/group-theory/cayley-diagram';
import { type Permutation } from '@/lib/galois/groups';
import { MathText, SvgMathText } from '@/components/shared/MathText';

const EXAMPLES = [
  {
    label: 'Z6 → Z3 (mod 3)',
    gens: [[1, 2, 3, 4, 5, 0]] as Permutation[],
    genLabels: ['r'],
    targetOrder: 3,
    mapping: [0, 1, 2, 0, 1, 2],
  },
  {
    label: 'Z6 → Z2 (mod 2)',
    gens: [[1, 2, 3, 4, 5, 0]] as Permutation[],
    genLabels: ['r'],
    targetOrder: 2,
    mapping: [0, 1, 0, 1, 0, 1],
  },
];

export function KernelVisualizer() {
  const [exIdx, setExIdx] = useState(0);
  const ex = EXAMPLES[exIdx];

  const raw = buildCayleyDiagram(ex.gens, ex.genLabels);
  const diagram = forceDirectedLayout(raw, 150, 400, 400);

  // Kernel = elements mapping to identity (index 0)
  const kernelIndices = new Set(ex.mapping.map((t, i) => t === 0 ? i : -1).filter(i => i >= 0));

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-3 mb-4">
        <select value={exIdx} onChange={e => setExIdx(Number(e.target.value))} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {EXAMPLES.map((e, i) => <option key={i} value={i}>{e.label}</option>)}
        </select>
      </div>

      <svg width={400} height={400} className="bg-muted/50 rounded-lg mx-auto block">
        {diagram.edges.map((edge, i) => {
          const from = diagram.nodes[edge.from];
          const to = diagram.nodes[edge.to];
          if (edge.from === edge.to) return null;
          return (
            <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#d1d5db" strokeWidth={1} opacity={0.3} />
          );
        })}
        {diagram.nodes.map(node => {
          const inKernel = kernelIndices.has(node.id);
          return (
            <g key={node.id}>
              {inKernel && <circle cx={node.x} cy={node.y} r={20} fill="none" stroke="#0d9488" strokeWidth={3} strokeDasharray="4,2" />}
              <circle cx={node.x} cy={node.y} r={13} fill={inKernel ? '#0d9488' : '#9ca3af'} stroke="#fff" strokeWidth={2} />
              <text x={node.x} y={node.y + 1} textAnchor="middle" dominantBaseline="central" className="text-[10px] font-mono fill-white"><SvgMathText>{node.label}</SvgMathText></text>
            </g>
          );
        })}
      </svg>

      <p className="mt-3 text-sm text-center text-muted-foreground">
        <span className="text-module font-semibold">Kernel</span> = elements that map to identity = <MathText>{'{' + Array.from(kernelIndices).map(i => diagram.nodes[i].label).join(', ') + '}'}</MathText>
        <br />
        <span className="text-xs">The kernel is always a normal subgroup.</span>
      </p>
    </div>
  );
}
