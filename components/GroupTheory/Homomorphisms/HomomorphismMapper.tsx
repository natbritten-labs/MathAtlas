'use client';

import React, { useState } from 'react';
import { buildCayleyDiagram, forceDirectedLayout } from '@/lib/group-theory/cayley-diagram';
import { type Permutation } from '@/lib/galois/groups';
import { elementColorMap } from '@/lib/group-theory/cayley-table';
import { MathText, SvgMathText } from '@/components/shared/MathText';

// Example: natural map S3 -> Z2 (sign of permutation)
// Another: Z6 -> Z3 (mod 3)
const EXAMPLES = [
  {
    label: 'Z6 → Z3 (mod 3)',
    source: { label: 'Z6', gens: [[1, 2, 3, 4, 5, 0]] as Permutation[], genLabels: ['r'] },
    target: { label: 'Z3', gens: [[1, 2, 0]] as Permutation[], genLabels: ['r'] },
    mapping: [0, 1, 2, 0, 1, 2], // Z6[i] maps to Z3[mapping[i]]
  },
  {
    label: 'Z4 → Z2 (mod 2)',
    source: { label: 'Z4', gens: [[1, 2, 3, 0]] as Permutation[], genLabels: ['r'] },
    target: { label: 'Z2', gens: [[1, 0]] as Permutation[], genLabels: ['a'] },
    mapping: [0, 1, 0, 1],
  },
];

export function HomomorphismMapper() {
  const [exIdx, setExIdx] = useState(0);
  const ex = EXAMPLES[exIdx];

  const srcRaw = buildCayleyDiagram(ex.source.gens, ex.source.genLabels);
  const srcDiagram = forceDirectedLayout(srcRaw, 100, 250, 250);
  const tgtRaw = buildCayleyDiagram(ex.target.gens, ex.target.genLabels);
  const tgtDiagram = forceDirectedLayout(tgtRaw, 100, 250, 250);

  const tgtColors = elementColorMap(tgtDiagram.nodes.length);

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center gap-3 mb-4">
        <select value={exIdx} onChange={e => setExIdx(Number(e.target.value))} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {EXAMPLES.map((e, i) => <option key={i} value={i}>{e.label}</option>)}
        </select>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4">
        {/* Source diagram */}
        <div className="text-center">
          <h4 className="text-sm font-semibold text-foreground/80 mb-1"><MathText>{ex.source.label}</MathText></h4>
          <svg width={250} height={250} className="bg-muted/50 rounded-lg">
            {srcDiagram.nodes.map(node => (
              <g key={node.id}>
                <circle cx={node.x} cy={node.y} r={12} fill={tgtColors[ex.mapping[node.id]]} stroke="#fff" strokeWidth={2} />
                <text x={node.x} y={node.y + 1} textAnchor="middle" dominantBaseline="central" className="text-[10px] font-mono fill-white"><SvgMathText>{node.label}</SvgMathText></text>
              </g>
            ))}
          </svg>
        </div>

        {/* Arrow */}
        <div className="text-2xl text-gray-400">-&gt;</div>

        {/* Target diagram */}
        <div className="text-center">
          <h4 className="text-sm font-semibold text-foreground/80 mb-1"><MathText>{ex.target.label}</MathText></h4>
          <svg width={250} height={250} className="bg-muted/50 rounded-lg">
            {tgtDiagram.nodes.map(node => (
              <g key={node.id}>
                <circle cx={node.x} cy={node.y} r={16} fill={tgtColors[node.id]} stroke="#fff" strokeWidth={2} />
                <text x={node.x} y={node.y + 1} textAnchor="middle" dominantBaseline="central" className="text-xs font-mono font-bold fill-white"><SvgMathText>{node.label}</SvgMathText></text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      <p className="mt-3 text-sm text-center text-muted-foreground">
        Elements with the same color in the source map to the same target element.
      </p>
    </div>
  );
}
