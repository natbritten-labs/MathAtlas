'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { buildCayleyDiagram, forceDirectedLayout } from '@/lib/group-theory/cayley-diagram';
import { findSubgroups, symmetricGroup3, dihedralGroup, type Permutation } from '@/lib/galois/groups';
import { cosetPartitionColoring } from '@/lib/group-theory/subgroups';
import { fillMathText } from '@/lib/math-text';

const GROUPS: { label: string; gens: Permutation[]; genLabels: string[]; getElements: () => Permutation[] }[] = [
  { label: 'S3', gens: [[1, 0, 2], [1, 2, 0]], genLabels: ['s', 'r'], getElements: symmetricGroup3 },
  { label: 'D4', gens: [[1, 2, 3, 0], [0, 3, 2, 1]], genLabels: ['r', 's'], getElements: () => dihedralGroup(4) },
];

export function CosetPainter() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [groupIdx, setGroupIdx] = useState(0);
  const [subgroupIdx, setSubgroupIdx] = useState(0);

  const g = GROUPS[groupIdx];
  const elements = g.getElements();
  const subgroups = findSubgroups(elements);
  const subgroup = subgroups[subgroupIdx] || [];
  const partition = cosetPartitionColoring(elements, subgroup);

  const raw = buildCayleyDiagram(g.gens, g.genLabels);
  const diagram = forceDirectedLayout(raw, 150, 400, 400);

  // Map element index to coset color
  const nodeColor = new Map<number, string>();
  partition.cosets.forEach((coset, ci) => {
    for (const idx of coset) {
      nodeColor.set(idx, partition.colors[ci]);
    }
  });

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, 400 * dpr, 400 * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0, 0, 400, 400);

    for (const edge of diagram.edges) {
      const from = diagram.nodes[edge.from];
      const to = diagram.nodes[edge.to];
      ctx.beginPath();
      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.3;
      if (edge.from !== edge.to) {
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    for (const node of diagram.nodes) {
      const color = nodeColor.get(node.id) || '#6b7280';
      ctx.beginPath();
      ctx.arc(node.x, node.y, 14, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fillMathText(ctx, node.label, node.x, node.y);
    }
    ctx.restore();
  }, [diagram, nodeColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = 400 * dpr;
    canvas.height = 400 * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx);
  }, [draw]);

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <select value={groupIdx} onChange={e => { setGroupIdx(Number(e.target.value)); setSubgroupIdx(0); }} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {GROUPS.map((g, i) => <option key={i} value={i}>{g.label}</option>)}
        </select>
        <select value={subgroupIdx} onChange={e => setSubgroupIdx(Number(e.target.value))} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {subgroups.map((sg, i) => (
            <option key={i} value={i}>H of order {sg.length}</option>
          ))}
        </select>
      </div>
      <div className="flex justify-center">
        <canvas ref={canvasRef} className="rounded-lg bg-muted/50" style={{ width: 400, height: 400 }} />
      </div>
      <div className="flex flex-wrap gap-2 mt-3 justify-center">
        {partition.cosets.map((coset, i) => (
          <div key={i} className="flex items-center gap-1 text-xs">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: partition.colors[i] }} />
            <span className="text-muted-foreground">Coset {i + 1} ({coset.length} elements)</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-center text-muted-foreground">
        All cosets have equal size ({subgroup.length}). {partition.isNormal ? 'Normal subgroup.' : 'Not a normal subgroup.'}
      </p>
    </div>
  );
}
