'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { buildCayleyDiagram, forceDirectedLayout } from '@/lib/group-theory/cayley-diagram';
import { type Permutation } from '@/lib/galois/groups';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

export function PathTracer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [word, setWord] = useState('rrs');
  const [traceStep, setTraceStep] = useState(-1);

  const gens: Permutation[] = [[1, 2, 0], [0, 2, 1]];
  const genLabels = ['r', 's'];
  const raw = buildCayleyDiagram(gens, genLabels);
  const diagram = forceDirectedLayout(raw, 150, 400, 400);

  // Parse word into generator indices
  const genMap: Record<string, number> = {};
  genLabels.forEach((l, i) => genMap[l] = i);
  const wordIndices = word.split('').map(c => genMap[c]).filter(i => i !== undefined);

  // Compute path
  const path: number[] = [0]; // start at identity (node 0)
  let current = 0;
  for (const gi of wordIndices) {
    const edge = diagram.edges.find(e => e.from === current && e.generator === gi);
    if (edge) {
      current = edge.to;
      path.push(current);
    }
  }

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    const dpr = window.devicePixelRatio || 1;
    ctx.clearRect(0, 0, 400 * dpr, 400 * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#f9fafb';
    ctx.fillRect(0, 0, 400, 400);

    const highlightedEdges = new Set<string>();
    const visiblePath = traceStep >= 0 ? path.slice(0, traceStep + 2) : [];
    for (let i = 0; i < visiblePath.length - 1; i++) {
      highlightedEdges.add(`${visiblePath[i]}-${visiblePath[i + 1]}-${wordIndices[i]}`);
    }

    // Edges
    for (const edge of diagram.edges) {
      const from = diagram.nodes[edge.from];
      const to = diagram.nodes[edge.to];
      const key = `${edge.from}-${edge.to}-${edge.generator}`;
      const highlighted = highlightedEdges.has(key);

      ctx.beginPath();
      ctx.strokeStyle = highlighted ? '#f59e0b' : (diagram.generators[edge.generator]?.color ?? '#6b7280');
      ctx.lineWidth = highlighted ? 4 : 1.5;
      ctx.globalAlpha = highlighted ? 1 : 0.3;

      if (edge.from !== edge.to) {
        const dx = to.x - from.x, dy = to.y - from.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        const nx = dx / len, ny = dy / len;
        ctx.moveTo(from.x + nx * 14, from.y + ny * 14);
        ctx.lineTo(to.x - nx * 14, to.y - ny * 14);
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
      const isOnPath = visiblePath.includes(node.id);
      const isCurrent = visiblePath.length > 0 && node.id === visiblePath[visiblePath.length - 1];
      ctx.beginPath();
      ctx.arc(node.x, node.y, isCurrent ? 16 : 12, 0, Math.PI * 2);
      ctx.fillStyle = isCurrent ? '#f59e0b' : node.id === 0 ? '#0d9488' : isOnPath ? '#0d9488' : '#374151';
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
  }, [diagram, traceStep, path, wordIndices]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = 400 * dpr;
    canvas.height = 400 * dpr;
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx);
  }, [draw]);

  const traceAll = () => {
    setTraceStep(-1);
    let step = 0;
    const interval = setInterval(() => {
      if (step >= wordIndices.length) {
        clearInterval(interval);
        return;
      }
      setTraceStep(step);
      step++;
    }, 500);
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <p className="text-sm text-muted-foreground mb-3">
        Type a word using generators <span className="font-mono text-module">r</span> and <span className="font-mono text-amber-600 dark:text-amber-400">s</span> for S3, then trace the path through the Cayley diagram.
      </p>

      <div className="flex items-center gap-3 mb-4">
        <input
          value={word}
          onChange={e => { setWord(e.target.value.replace(/[^rs]/g, '')); setTraceStep(-1); }}
          className="px-3 py-2 text-sm font-mono rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground w-40"
          placeholder="e.g. rrs"
        />
        <ActionButton primary size="default" onClick={traceAll}>
          Trace
        </ActionButton>
        <ActionButton onClick={() => setTraceStep(-1)} size="default">
          Reset
        </ActionButton>
      </div>

      <div className="flex justify-center">
        <canvas ref={canvasRef} className="rounded-lg bg-muted/50" style={{ width: 400, height: 400 }} />
      </div>

      {traceStep >= 0 && path.length > traceStep + 1 && (
        <p className="mt-3 text-sm text-center font-mono text-muted-foreground">
          After &quot;<MathText>{word.slice(0, traceStep + 1)}</MathText>&quot;: at node <span className="text-amber-600 dark:text-amber-400 font-semibold"><MathText>{diagram.nodes[path[traceStep + 1]]?.label}</MathText></span>
        </p>
      )}
    </div>
  );
}
