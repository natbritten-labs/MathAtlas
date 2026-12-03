'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { buildCayleyDiagram, forceDirectedLayout } from '@/lib/group-theory/cayley-diagram';
import { symmetricGroup3, dihedralGroup, findSubgroups, isNormalSubgroup, type Permutation } from '@/lib/galois/groups';
import { cosetPartitionColoring } from '@/lib/group-theory/subgroups';
import { quotientGroup, collapseMap } from '@/lib/group-theory/quotients';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const GROUPS: { label: string; gens: Permutation[]; genLabels: string[]; getElements: () => Permutation[] }[] = [
  { label: 'S3', gens: [[1, 0, 2], [1, 2, 0]], genLabels: ['s', 'r'], getElements: symmetricGroup3 },
  { label: 'D4', gens: [[1, 2, 3, 0], [0, 3, 2, 1]], genLabels: ['r', 's'], getElements: () => dihedralGroup(4) },
];

export function QuotientCollapse() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [groupIdx, setGroupIdx] = useState(0);
  const [collapseT, setCollapseT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const animRef = useRef<number | null>(null);

  const g = GROUPS[groupIdx];
  const elements = g.getElements();
  const subgroups = findSubgroups(elements);
  const normalSubgroups = subgroups.filter(sg => sg.length > 1 && sg.length < elements.length && isNormalSubgroup(elements, sg));
  const [normalIdx, setNormalIdx] = useState(0);
  const N = normalSubgroups[normalIdx] || subgroups[0];

  const raw = buildCayleyDiagram(g.gens, g.genLabels);
  const diagram = forceDirectedLayout(raw, 150, 400, 400);
  const partition = cosetPartitionColoring(elements, N);
  const positions = diagram.nodes.map(n => ({ x: n.x, y: n.y }));
  const qg = quotientGroup(elements, N, positions);
  const cMap = qg ? collapseMap(qg.cosets, qg.centroids) : new Map();

  // Color each node by coset
  const nodeColor = new Map<number, string>();
  partition.cosets.forEach((coset, ci) => {
    for (const idx of coset) nodeColor.set(idx, partition.colors[ci]);
  });

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, 400 * dpr, 400 * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0, 0, 400, 400);

    // Interpolated node positions
    const interpolated = diagram.nodes.map(node => {
      const target = cMap.get(node.id);
      if (!target) return { x: node.x, y: node.y };
      const t = 1 - Math.pow(1 - collapseT, 3); // ease out
      return {
        x: node.x + (target.x - node.x) * t,
        y: node.y + (target.y - node.y) * t,
      };
    });

    // Edges (fade out during collapse)
    ctx.globalAlpha = Math.max(0, 1 - collapseT * 1.5);
    for (const edge of diagram.edges) {
      const from = interpolated[edge.from];
      const to = interpolated[edge.to];
      ctx.beginPath();
      ctx.strokeStyle = '#d1d5db';
      ctx.lineWidth = 1;
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Nodes
    for (const node of diagram.nodes) {
      const pos = interpolated[node.id];
      const color = nodeColor.get(node.id) || '#6b7280';
      const radius = 12 + (collapseT > 0.8 ? (collapseT - 0.8) * 20 : 0);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = collapseT > 0.9 ? 1 - (collapseT - 0.9) * 5 : 1; // fade duplicates
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fillMathText(ctx, node.label, pos.x, pos.y);
      ctx.globalAlpha = 1;
    }

    // Draw quotient labels when collapsed
    if (collapseT > 0.8 && qg) {
      ctx.globalAlpha = (collapseT - 0.8) * 5;
      for (let i = 0; i < qg.centroids.length; i++) {
        const c = qg.centroids[i];
        ctx.fillStyle = partition.colors[i];
        ctx.beginPath();
        ctx.arc(c.x, c.y, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        fillMathText(ctx, qg.cosetLabels[i], c.x, c.y);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }, [diagram, collapseT, cMap, nodeColor, qg, partition]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = 400 * dpr;
    canvas.height = 400 * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx);
  }, [draw]);

  useEffect(() => {
    if (!playing) return;
    const start = performance.now();
    const duration = 2000;
    const animate = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      setCollapseT(t);
      if (t < 1) animRef.current = requestAnimationFrame(animate);
      else setPlaying(false);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [playing]);

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <select value={groupIdx} onChange={e => { setGroupIdx(Number(e.target.value)); setCollapseT(0); setNormalIdx(0); }} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
          {GROUPS.map((g, i) => <option key={i} value={i}>{g.label}</option>)}
        </select>
        {normalSubgroups.length > 0 && (
          <select value={normalIdx} onChange={e => { setNormalIdx(Number(e.target.value)); setCollapseT(0); }} className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground">
            {normalSubgroups.map((sg, i) => <option key={i} value={i}>N of order {sg.length}</option>)}
          </select>
        )}
        <ActionButton
          primary
          size="default"
          onClick={() => { setCollapseT(0); setTimeout(() => setPlaying(true), 50); }}
        >
          Collapse!
        </ActionButton>
        <ActionButton onClick={() => { setCollapseT(0); setPlaying(false); }} size="default">
          Reset
        </ActionButton>
      </div>
      <div className="flex justify-center">
        <canvas ref={canvasRef} className="rounded-lg bg-muted/50" style={{ width: 400, height: 400 }} />
      </div>
      {qg && collapseT >= 1 && (
        <p className="mt-3 text-sm text-center text-module font-semibold">
          Quotient group <MathText>{GROUPS[groupIdx].label}</MathText>/N has order {qg.cosets.length}
        </p>
      )}
    </div>
  );
}
