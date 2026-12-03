'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { buildCayleyDiagram, bfsTraversalOrder, forceDirectedLayout } from '@/lib/group-theory/cayley-diagram';
import { type Permutation } from '@/lib/galois/groups';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const GROUP_PRESETS: { label: string; generators: () => { gens: Permutation[]; labels: string[] } }[] = [
  { label: 'Z3', generators: () => ({ gens: [[1, 2, 0]], labels: ['r'] }) },
  { label: 'Z4', generators: () => ({ gens: [[1, 2, 3, 0]], labels: ['r'] }) },
  { label: 'Z6', generators: () => ({ gens: [[1, 2, 3, 4, 5, 0]], labels: ['r'] }) },
  { label: 'V4 (Klein)', generators: () => ({ gens: [[1, 0, 3, 2], [2, 3, 0, 1]], labels: ['a', 'b'] }) },
  { label: 'D3 (S3)', generators: () => ({ gens: [[1, 2, 0], [0, 2, 1]], labels: ['r', 's'] }) },
  { label: 'D4', generators: () => ({ gens: [[1, 2, 3, 0], [0, 3, 2, 1]], labels: ['r', 's'] }) },
  { label: 'Q8', generators: () => ({ gens: [[2, 3, 1, 0, 6, 7, 5, 4], [4, 5, 7, 6, 1, 0, 2, 3]], labels: ['i', 'j'] }) },
];

export function CayleyDiagramBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(4); // D3 default
  const [playing, setPlaying] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const animFrameRef = useRef<number | null>(null);
  const lastStepTimeRef = useRef(0);

  const preset = GROUP_PRESETS[presetIdx];
  const { gens, labels } = preset.generators();
  const rawDiagram = buildCayleyDiagram(gens, labels);
  const diagram = forceDirectedLayout(rawDiagram, 150, 400, 400);
  const { nodeOrder, edgeOrder } = bfsTraversalOrder(diagram);

  const totalSteps = nodeOrder.length + edgeOrder.length;

  const draw = useCallback((ctx: CanvasRenderingContext2D, step: number, all: boolean) => {
    const dpr = window.devicePixelRatio || 1;
    const w = 400, h = 400;
    ctx.clearRect(0, 0, w * dpr, h * dpr);
    ctx.save();
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = getComputedStyle(canvasRef.current!).getPropertyValue('--bg') || '#f9fafb';
    ctx.fillRect(0, 0, w, h);

    const visibleNodes = all ? new Set(nodeOrder) : new Set(nodeOrder.slice(0, Math.min(step + 1, nodeOrder.length)));
    const visibleEdgeCount = all ? edgeOrder.length : Math.max(0, step - nodeOrder.length + 1);
    const visibleEdges = edgeOrder.slice(0, visibleEdgeCount);

    // Draw edges
    for (const ei of visibleEdges) {
      const edge = diagram.edges[ei];
      if (!visibleNodes.has(edge.from) || !visibleNodes.has(edge.to)) continue;
      const from = diagram.nodes[edge.from];
      const to = diagram.nodes[edge.to];
      const color = diagram.generators[edge.generator]?.color ?? '#6b7280';

      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.6;

      // Curved edge if self-loop or bidirectional
      if (edge.from === edge.to) {
        // Self-loop
        ctx.arc(from.x, from.y - 15, 12, 0, Math.PI * 2);
      } else {
        // Arrow
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        const nx = dx / len, ny = dy / len;
        const startX = from.x + nx * 14;
        const startY = from.y + ny * 14;
        const endX = to.x - nx * 14;
        const endY = to.y - ny * 14;

        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);

        // Arrowhead
        const headLen = 8;
        const angle = Math.atan2(endY - startY, endX - startX);
        ctx.moveTo(endX, endY);
        ctx.lineTo(endX - headLen * Math.cos(angle - 0.3), endY - headLen * Math.sin(angle - 0.3));
        ctx.moveTo(endX, endY);
        ctx.lineTo(endX - headLen * Math.cos(angle + 0.3), endY - headLen * Math.sin(angle + 0.3));
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Draw nodes
    for (const ni of visibleNodes) {
      const node = diagram.nodes[ni];
      const isNew = !all && ni === nodeOrder[Math.min(step, nodeOrder.length - 1)];

      ctx.beginPath();
      ctx.arc(node.x, node.y, isNew ? 16 : 12, 0, Math.PI * 2);
      ctx.fillStyle = ni === 0 ? '#0d9488' : '#374151';
      ctx.fill();
      ctx.strokeStyle = isNew ? '#f59e0b' : '#ffffff';
      ctx.lineWidth = isNew ? 3 : 2;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#ffffff';
      ctx.font = `${ni === 0 ? 'bold ' : ''}10px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      fillMathText(ctx, node.label, node.x, node.y);
    }

    ctx.restore();
  }, [diagram, nodeOrder, edgeOrder]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = 400 * dpr;
    canvas.height = 400 * dpr;
    canvas.style.width = '400px';
    canvas.style.height = '400px';
    const ctx = canvas.getContext('2d');
    if (ctx) draw(ctx, stepIndex, showAll);
  }, [stepIndex, showAll, draw, presetIdx]);

  useEffect(() => {
    if (!playing) {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    const step = (time: number) => {
      if (time - lastStepTimeRef.current > 400) {
        lastStepTimeRef.current = time;
        setStepIndex(prev => {
          if (prev >= totalSteps - 1) {
            setPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }
      animFrameRef.current = requestAnimationFrame(step);
    };
    animFrameRef.current = requestAnimationFrame(step);

    return () => { if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current); };
  }, [playing, totalSteps]);

  const handlePresetChange = (idx: number) => {
    setPresetIdx(idx);
    setStepIndex(0);
    setPlaying(false);
    setShowAll(false);
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <label className="text-sm font-medium text-foreground/80">Group:</label>
        <select
          value={presetIdx}
          onChange={e => handlePresetChange(Number(e.target.value))}
          className="px-3 py-1.5 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground"
        >
          {GROUP_PRESETS.map((p, i) => <option key={i} value={i}>{p.label}</option>)}
        </select>

        <div className="flex gap-2 ml-auto">
          <ActionButton
            primary
            size="default"
            onClick={() => { setPlaying(!playing); setShowAll(false); }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => { setStepIndex(prev => Math.min(prev + 1, totalSteps - 1)); setShowAll(false); setPlaying(false); }}
            size="default"
          >
            Step
          </ActionButton>
          <ActionButton onClick={() => { setShowAll(true); setPlaying(false); }} size="default">
            Show All
          </ActionButton>
          <ActionButton
            onClick={() => { setStepIndex(0); setPlaying(false); setShowAll(false); }}
            size="default"
          >
            Reset
          </ActionButton>
        </div>
      </div>

      <div className="flex justify-center">
        <canvas
          ref={canvasRef}
          className="rounded-lg bg-muted/50"
          style={{ width: 400, height: 400, ['--bg' as string]: '' }}
        />
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mt-3 justify-center">
        {diagram.generators.map((g, i) => (
          <div key={i} className="flex items-center gap-1.5 text-xs">
            <div className="w-4 h-0.5 rounded" style={{ backgroundColor: g.color }} />
            <span className="font-mono text-muted-foreground"><MathText>{g.label}</MathText></span>
          </div>
        ))}
      </div>

      <p className="mt-2 text-center text-xs text-muted-foreground">
        <MathText>{showAll ? `${diagram.nodes.length} nodes, ${diagram.edges.length} edges` : `Step ${stepIndex + 1} / ${totalSteps}`}</MathText>
      </p>
    </div>
  );
}
