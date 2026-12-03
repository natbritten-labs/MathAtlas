'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { buildCayleyDiagram, forceDirectedLayout } from '@/lib/group-theory/cayley-diagram';
import { permOrder, type Permutation } from '@/lib/galois/groups';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const GROUPS: { label: string; gens: Permutation[]; genLabels: string[] }[] = [
  { label: 'Z3', gens: [[1, 2, 0]], genLabels: ['r'] },
  { label: 'Z4', gens: [[1, 2, 3, 0]], genLabels: ['r'] },
  { label: 'Z5', gens: [[1, 2, 3, 4, 0]], genLabels: ['r'] },
  { label: 'Z6', gens: [[1, 2, 3, 4, 5, 0]], genLabels: ['r'] },
  { label: 'V4', gens: [[1, 0, 3, 2], [2, 3, 0, 1]], genLabels: ['a', 'b'] },
  { label: 'S3', gens: [[1, 2, 0], [0, 2, 1]], genLabels: ['r', 's'] },
  { label: 'D4', gens: [[1, 2, 3, 0], [0, 3, 2, 1]], genLabels: ['r', 's'] },
  { label: 'Q8', gens: [[2, 3, 1, 0, 6, 7, 5, 4], [4, 5, 7, 6, 1, 0, 2, 3]], genLabels: ['i', 'j'] },
];

export function CayleyDiagramExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [groupIdx, setGroupIdx] = useState(5); // S3
  const [selectedNode, setSelectedNode] = useState<number | null>(null);

  const g = GROUPS[groupIdx];
  const raw = buildCayleyDiagram(g.gens, g.genLabels);
  const diagram = forceDirectedLayout(raw, 150, 400, 400);

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, 400 * dpr, 400 * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0, 0, 400, 400);

    // Edges
    for (const edge of diagram.edges) {
      const from = diagram.nodes[edge.from];
      const to = diagram.nodes[edge.to];
      const highlighted = selectedNode !== null && edge.from === selectedNode;
      const color = diagram.generators[edge.generator]?.color ?? '#6b7280';

      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = highlighted ? 3 : 1.5;
      ctx.globalAlpha = highlighted ? 1 : selectedNode !== null ? 0.15 : 0.5;

      if (edge.from !== edge.to) {
        const dx = to.x - from.x, dy = to.y - from.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        const nx = dx / len, ny = dy / len;
        ctx.moveTo(from.x + nx * 14, from.y + ny * 14);
        ctx.lineTo(to.x - nx * 14, to.y - ny * 14);
        // Arrowhead
        const ex = to.x - nx * 14, ey = to.y - ny * 14;
        const angle = Math.atan2(dy, dx);
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - 7 * Math.cos(angle - 0.3), ey - 7 * Math.sin(angle - 0.3));
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - 7 * Math.cos(angle + 0.3), ey - 7 * Math.sin(angle + 0.3));
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Nodes
    for (const node of diagram.nodes) {
      const isSelected = selectedNode === node.id;
      ctx.beginPath();
      ctx.arc(node.x, node.y, isSelected ? 15 : 12, 0, Math.PI * 2);
      ctx.fillStyle = node.id === 0 ? '#0d9488' : isSelected ? '#f59e0b' : '#374151';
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
  }, [diagram, selectedNode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = 400 * dpr;
    canvas.height = 400 * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx);
  }, [draw, groupIdx, selectedNode]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const clicked = diagram.nodes.find(n => Math.hypot(n.x - x, n.y - y) < 15);
    setSelectedNode(clicked ? (clicked.id === selectedNode ? null : clicked.id) : null);
  };

  const selectedElement = selectedNode !== null ? diagram.nodes[selectedNode] : null;

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex flex-wrap gap-2 mb-4">
        {GROUPS.map((g, i) => (
          <ToggleButton
            pressed={i === groupIdx}
            onPressedChange={() => { setGroupIdx(i); setSelectedNode(null); }}
            size="default"
            key={i}
            className="font-mono"
          >
            <MathText>{g.label}</MathText>
          </ToggleButton>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <canvas
          ref={canvasRef}
          onClick={handleClick}
          className="rounded-lg bg-muted/50 cursor-pointer"
          style={{ width: 400, height: 400 }}
        />

        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap gap-3">
            {diagram.generators.map((gen, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs">
                <div className="w-4 h-0.5 rounded" style={{ backgroundColor: gen.color }} />
                <span className="font-mono text-muted-foreground"><MathText>{gen.label}</MathText></span>
              </div>
            ))}
          </div>

          {selectedElement && (
            <div className="bg-muted/50 rounded-lg p-3 text-sm">
              <p className="font-mono text-module font-semibold"><MathText>{selectedElement.label}</MathText></p>
              <p className="text-muted-foreground mt-1">
                Order: {permOrder(selectedElement.element)}
              </p>
            </div>
          )}

          <p className="text-xs text-muted-foreground">
            Click a node to highlight its outgoing edges.
            <br />
            Order: {diagram.nodes.length}
          </p>
        </div>
      </div>
    </div>
  );
}
