'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Play, Shuffle } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
}

interface Edge {
  source: string;
  target: string;
}

const COLORS = ['#EF4444', '#3B82F6', '#22C55E', '#F59E0B', '#8B5CF6', '#EC4899'];

/**
 * Demo 2: Greedy Coloring Algorithm
 * Shows how vertex ordering affects the result
 */
export function GreedyColoringDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices] = useState<Vertex[]>([
    { id: 'a', x: 200, y: 40, label: 'A' },
    { id: 'b', x: 320, y: 100, label: 'B' },
    { id: 'c', x: 280, y: 200, label: 'C' },
    { id: 'd', x: 120, y: 200, label: 'D' },
    { id: 'e', x: 80, y: 100, label: 'E' },
    { id: 'f', x: 200, y: 130, label: 'F' },
  ]);

  const [edges] = useState<Edge[]>([
    { source: 'a', target: 'b' },
    { source: 'b', target: 'c' },
    { source: 'c', target: 'd' },
    { source: 'd', target: 'e' },
    { source: 'e', target: 'a' },
    { source: 'a', target: 'f' },
    { source: 'b', target: 'f' },
    { source: 'c', target: 'f' },
    { source: 'd', target: 'f' },
    { source: 'e', target: 'f' },
  ]);

  const [ordering, setOrdering] = useState<string[]>(['a', 'b', 'c', 'd', 'e', 'f']);
  const [colorAssignment, setColorAssignment] = useState<Map<string, number>>(new Map());
  const [currentStep, setCurrentStep] = useState(-1);
  const [isAnimating, setIsAnimating] = useState(false);

  const canvasWidth = 400;
  const canvasHeight = 250;
  const vertexRadius = 22;
  const chromaticNumber = 4; // Wheel on an odd cycle: χ(C₅) = 3, plus the hub forces a 4th color

  // Get neighbors
  const getNeighbors = useCallback(
    (vertexId: string): string[] => {
      return edges
        .filter((e) => e.source === vertexId || e.target === vertexId)
        .map((e) => (e.source === vertexId ? e.target : e.source));
    },
    [edges]
  );

  // Greedy coloring step by step
  const runGreedyColoring = async () => {
    setIsAnimating(true);
    setColorAssignment(new Map());
    setCurrentStep(-1);

    const colors = new Map<string, number>();

    for (let i = 0; i < ordering.length; i++) {
      const vertexId = ordering[i];
      setCurrentStep(i);
      await new Promise((r) => setTimeout(r, 600));

      // Find colors used by neighbors
      const neighborColors = new Set<number>();
      for (const neighbor of getNeighbors(vertexId)) {
        const c = colors.get(neighbor);
        if (c !== undefined) {
          neighborColors.add(c);
        }
      }

      // Find smallest available color
      let color = 0;
      while (neighborColors.has(color)) {
        color++;
      }

      colors.set(vertexId, color);
      setColorAssignment(new Map(colors));
      await new Promise((r) => setTimeout(r, 400));
    }

    setCurrentStep(ordering.length);
    setIsAnimating(false);
  };

  // Shuffle ordering
  const shuffleOrdering = () => {
    const shuffled = [...ordering];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setOrdering(shuffled);
    setColorAssignment(new Map());
    setCurrentStep(-1);
  };

  // Reset
  const handleReset = () => {
    setOrdering(['a', 'b', 'c', 'd', 'e', 'f']);
    setColorAssignment(new Map());
    setCurrentStep(-1);
  };

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const color = colorAssignment.get(vertex.id);
      const orderIndex = ordering.indexOf(vertex.id);
      const isCurrent = orderIndex === currentStep;
      const isProcessed = currentStep >= 0 && orderIndex <= currentStep;

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (color !== undefined) {
        ctx.fillStyle = COLORS[color];
      } else {
        ctx.fillStyle = '#94A3B8';
      }
      ctx.fill();

      if (isCurrent) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 5;
      } else {
        ctx.strokeStyle = isProcessed ? '#1F2937' : '#64748B';
        ctx.lineWidth = 3;
      }
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);

      // Order number
      ctx.font = 'bold 10px system-ui';
      ctx.fillStyle = '#1F2937';
      ctx.fillText(
        String(orderIndex + 1),
        vertex.x + vertexRadius - 2,
        vertex.y - vertexRadius + 2
      );
    });
  }, [vertices, edges, colorAssignment, currentStep, ordering]);

  const colorsUsed = new Set(colorAssignment.values()).size;
  const isComplete = colorAssignment.size === vertices.length;

  return (
    <div>
      {/* Ordering Display */}
      <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg mb-6">
        <h4 className="font-semibold text-foreground mb-3">
          Vertex Ordering
        </h4>
        <div className="flex flex-wrap gap-2 items-center">
          {ordering.map((id, i) => {
            const vertex = vertices.find((v) => v.id === id);
            const color = colorAssignment.get(id);
            const isCurrent = i === currentStep;
            const isProcessed = currentStep >= 0 && i <= currentStep;

            return (
              <div
                key={id}
                className={`flex items-center gap-1 px-3 py-2 rounded-lg font-mono text-sm transition-all ${
                  isCurrent
                    ? 'bg-amber-100 dark:bg-amber-900/50 ring-2 ring-amber-500'
                    : isProcessed
                      ? 'bg-violet-100 dark:bg-violet-900/30'
                      : 'bg-white dark:bg-gray-600'
                }`}
              >
                <span className="text-xs text-gray-500 mr-1">{i + 1}.</span>
                <span
                  className="font-bold"
                  style={{ color: color !== undefined ? COLORS[color] : undefined }}
                >
                  {vertex?.label}
                </span>
                {color !== undefined && (
                  <span
                    className="w-3 h-3 rounded-full ml-1"
                    style={{ backgroundColor: COLORS[color] }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-950 dark:to-purple-950 rounded-lg p-3 border-2 border-violet-200 dark:border-violet-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="bg-card rounded w-full"
            aria-label="Greedy coloring visualization"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-foreground/80">
            {Math.max(0, currentStep + 1)} / {vertices.length}
          </div>
          <div className="text-xs text-muted-foreground">Vertices Colored</div>
        </div>
        <div className="p-3 bg-violet-50 dark:bg-violet-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-violet-600 dark:text-violet-400">
            {colorsUsed || '—'}
          </div>
          <div className="text-xs text-violet-700 dark:text-violet-300">Colors Used</div>
        </div>
        <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {chromaticNumber}
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-300">χ(G) Optimal</div>
        </div>
      </div>

      {/* Result */}
      {isComplete && (
        <div
          className={`p-4 rounded-lg border mb-6 text-center ${
            colorsUsed === chromaticNumber
              ? 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800'
              : 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800'
          }`}
        >
          <div
            className={`font-bold text-lg ${
              colorsUsed === chromaticNumber
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-amber-700 dark:text-amber-300'
            }`}
          >
            {colorsUsed === chromaticNumber
              ? 'Optimal result!'
              : 'Greedy used more colors than optimal'}
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            Greedy used {colorsUsed} colors, optimal is {chromaticNumber}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center">
        <ActionButton
          onClick={shuffleOrdering}
          size="default"
          disabled={isAnimating}
          className="gap-2"
        >
          <Shuffle className="w-4 h-4" />
          Shuffle Order
        </ActionButton>
        <button
          onClick={runGreedyColoring}
          disabled={isAnimating}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
        >
          <Play className="w-5 h-5" />
          Run Greedy
        </button>
        <ActionButton onClick={handleReset} size="default" disabled={isAnimating} className="gap-2">
          <RotateCcw className="w-4 h-4" />
          Reset
        </ActionButton>
      </div>
    </div>
  );
}
