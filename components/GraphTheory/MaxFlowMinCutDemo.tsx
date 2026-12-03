'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, RotateCcw, Scissors } from 'lucide-react';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
  type: 'source' | 'sink' | 'intermediate';
}

interface FlowEdge {
  id: string;
  source: string;
  target: string;
  capacity: number;
  flow: number;
}

const INITIAL_VERTICES: Vertex[] = [
  { id: 's', x: 50, y: 140, label: 'S', type: 'source' },
  { id: 'a', x: 150, y: 60, label: 'A', type: 'intermediate' },
  { id: 'b', x: 150, y: 220, label: 'B', type: 'intermediate' },
  { id: 'c', x: 280, y: 60, label: 'C', type: 'intermediate' },
  { id: 'd', x: 280, y: 220, label: 'D', type: 'intermediate' },
  { id: 't', x: 350, y: 140, label: 'T', type: 'sink' },
];

const INITIAL_EDGES: FlowEdge[] = [
  { id: 'e1', source: 's', target: 'a', capacity: 10, flow: 0 },
  { id: 'e2', source: 's', target: 'b', capacity: 10, flow: 0 },
  { id: 'e3', source: 'a', target: 'c', capacity: 4, flow: 0 },
  { id: 'e4', source: 'a', target: 'b', capacity: 2, flow: 0 },
  { id: 'e5', source: 'a', target: 'd', capacity: 8, flow: 0 },
  { id: 'e6', source: 'b', target: 'd', capacity: 9, flow: 0 },
  { id: 'e7', source: 'c', target: 't', capacity: 10, flow: 0 },
  { id: 'e8', source: 'd', target: 'c', capacity: 6, flow: 0 },
  { id: 'e9', source: 'd', target: 't', capacity: 10, flow: 0 },
];

/**
 * Demo 3: Max-Flow Min-Cut Theorem
 * Visual demonstration that max flow = min cut capacity
 */
export function MaxFlowMinCutDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices] = useState<Vertex[]>(INITIAL_VERTICES);
  const [edges, setEdges] = useState<FlowEdge[]>(INITIAL_EDGES);
  const [sourceSet, setSourceSet] = useState<Set<string>>(new Set());
  const [cutEdges, setCutEdges] = useState<string[]>([]);
  const [showCut, setShowCut] = useState(false);
  const [isComputing, setIsComputing] = useState(false);

  const canvasWidth = 400;
  const canvasHeight = 280;
  const vertexRadius = 22;

  // Calculate total flow
  const totalFlow = edges
    .filter((e) => e.source === 's')
    .reduce((sum, e) => sum + e.flow, 0);

  // Calculate min cut capacity
  const minCutCapacity = cutEdges.reduce((sum, edgeId) => {
    const edge = edges.find((e) => e.id === edgeId);
    return sum + (edge?.capacity || 0);
  }, 0);

  // Build residual graph
  const buildResidualGraph = useCallback((): Map<string, Map<string, number>> => {
    const residual = new Map<string, Map<string, number>>();
    vertices.forEach((v) => residual.set(v.id, new Map()));

    edges.forEach((edge) => {
      const forward = edge.capacity - edge.flow;
      const backward = edge.flow;

      if (forward > 0) {
        residual.get(edge.source)!.set(edge.target, forward);
      }
      if (backward > 0) {
        residual.get(edge.target)!.set(edge.source, backward);
      }
    });

    return residual;
  }, [vertices, edges]);

  // Find augmenting path
  const findAugmentingPath = useCallback(
    (
      residual: Map<string, Map<string, number>>
    ): { path: string[]; bottleneck: number } | null => {
      const parent = new Map<string, string>();
      const visited = new Set<string>(['s']);
      const queue = ['s'];

      while (queue.length > 0) {
        const current = queue.shift()!;
        if (current === 't') break;

        const neighbors = residual.get(current);
        if (neighbors) {
          for (const [next, cap] of neighbors) {
            if (!visited.has(next) && cap > 0) {
              visited.add(next);
              parent.set(next, current);
              queue.push(next);
            }
          }
        }
      }

      if (!parent.has('t')) return null;

      const path: string[] = [];
      let current = 't';
      let bottleneck = Infinity;

      while (current !== 's') {
        path.unshift(current);
        const prev = parent.get(current)!;
        const cap = residual.get(prev)?.get(current) || 0;
        bottleneck = Math.min(bottleneck, cap);
        current = prev;
      }
      path.unshift('s');

      return { path, bottleneck };
    },
    []
  );

  // Run Ford-Fulkerson and find min cut
  const computeMaxFlowMinCut = useCallback(async () => {
    setIsComputing(true);
    setShowCut(false);

    // Reset edges
    let currentEdges = INITIAL_EDGES.map((e) => ({ ...e, flow: 0 }));
    setEdges(currentEdges);

    await new Promise((r) => setTimeout(r, 300));

    // Run Ford-Fulkerson
    while (true) {
      const residual = new Map<string, Map<string, number>>();
      vertices.forEach((v) => residual.set(v.id, new Map()));

      currentEdges.forEach((edge) => {
        const forward = edge.capacity - edge.flow;
        const backward = edge.flow;

        if (forward > 0) {
          residual.get(edge.source)!.set(edge.target, forward);
        }
        if (backward > 0) {
          residual.get(edge.target)!.set(edge.source, backward);
        }
      });

      const result = findAugmentingPath(residual);
      if (!result) break;

      // Augment flow
      for (let i = 0; i < result.path.length - 1; i++) {
        const from = result.path[i];
        const to = result.path[i + 1];

        const forwardIdx = currentEdges.findIndex(
          (e) => e.source === from && e.target === to
        );
        if (forwardIdx !== -1) {
          currentEdges[forwardIdx] = {
            ...currentEdges[forwardIdx],
            flow: currentEdges[forwardIdx].flow + result.bottleneck,
          };
        } else {
          const backwardIdx = currentEdges.findIndex(
            (e) => e.source === to && e.target === from
          );
          if (backwardIdx !== -1) {
            currentEdges[backwardIdx] = {
              ...currentEdges[backwardIdx],
              flow: currentEdges[backwardIdx].flow - result.bottleneck,
            };
          }
        }
      }

      currentEdges = [...currentEdges];
      setEdges(currentEdges);
      await new Promise((r) => setTimeout(r, 200));
    }

    // Find min cut using final residual graph
    const finalResidual = buildResidualGraph();

    // BFS from source in residual graph
    const reachable = new Set<string>(['s']);
    const queue = ['s'];

    while (queue.length > 0) {
      const current = queue.shift()!;
      const neighbors = finalResidual.get(current);
      if (neighbors) {
        for (const [next, cap] of neighbors) {
          if (!reachable.has(next) && cap > 0) {
            reachable.add(next);
            queue.push(next);
          }
        }
      }
    }

    setSourceSet(reachable);

    // Find cut edges (from reachable to non-reachable in original graph)
    const cut: string[] = [];
    currentEdges.forEach((edge) => {
      if (reachable.has(edge.source) && !reachable.has(edge.target)) {
        cut.push(edge.id);
      }
    });

    setCutEdges(cut);

    await new Promise((r) => setTimeout(r, 500));
    setShowCut(true);
    setIsComputing(false);
  }, [vertices, findAugmentingPath, buildResidualGraph]);

  // Reset
  const handleReset = () => {
    setEdges(INITIAL_EDGES.map((e) => ({ ...e, flow: 0 })));
    setSourceSet(new Set());
    setCutEdges([]);
    setShowCut(false);
  };

  // Draw arrowhead
  const drawArrow = (
    ctx: CanvasRenderingContext2D,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number,
    radius: number
  ) => {
    const angle = Math.atan2(toY - fromY, toX - fromX);
    const endX = toX - radius * Math.cos(angle);
    const endY = toY - radius * Math.sin(angle);

    const arrowLength = 10;
    const arrowAngle = Math.PI / 6;

    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(
      endX - arrowLength * Math.cos(angle - arrowAngle),
      endY - arrowLength * Math.sin(angle - arrowAngle)
    );
    ctx.lineTo(
      endX - arrowLength * Math.cos(angle + arrowAngle),
      endY - arrowLength * Math.sin(angle + arrowAngle)
    );
    ctx.closePath();
    ctx.fill();
  };

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw cut line if showing
    if (showCut && sourceSet.size > 0) {
      // Draw shaded region for source set
      ctx.fillStyle = 'rgba(14, 165, 233, 0.1)';
      ctx.beginPath();

      // Find bounding box of source set
      const sourceVertices = vertices.filter((v) => sourceSet.has(v.id));
      if (sourceVertices.length > 0) {
        const minX = Math.min(...sourceVertices.map((v) => v.x)) - 40;
        const maxX = Math.max(...sourceVertices.map((v) => v.x)) + 40;
        const minY = 10;
        const maxY = canvasHeight - 10;

        ctx.moveTo(minX, minY);
        ctx.lineTo(maxX, minY);
        ctx.lineTo(maxX, maxY);
        ctx.lineTo(minX, maxY);
        ctx.closePath();
        ctx.fill();

        // Draw cut line
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 4]);
        ctx.beginPath();
        ctx.moveTo(maxX, minY);
        ctx.lineTo(maxX, maxY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      const isCutEdge = cutEdges.includes(edge.id) && showCut;
      const isSaturated = edge.flow === edge.capacity && edge.flow > 0;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isCutEdge
        ? '#EF4444'
        : isSaturated
          ? '#10B981'
          : '#94A3B8';
      ctx.lineWidth = isCutEdge ? 5 : 3;
      ctx.stroke();

      ctx.fillStyle = ctx.strokeStyle;
      drawArrow(ctx, source.x, source.y, target.x, target.y, vertexRadius);

      // Flow/capacity label
      const midX = (source.x + target.x) / 2;
      const midY = (source.y + target.y) / 2;
      const angle = Math.atan2(target.y - source.y, target.x - source.x);
      const offsetX = -12 * Math.sin(angle);
      const offsetY = 12 * Math.cos(angle);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.fillRect(midX + offsetX - 18, midY + offsetY - 9, 36, 18);

      ctx.fillStyle = isCutEdge ? '#DC2626' : isSaturated ? '#059669' : '#64748B';
      ctx.font = 'bold 11px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${edge.flow}/${edge.capacity}`, midX + offsetX, midY + offsetY);
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const inSourceSet = sourceSet.has(vertex.id) && showCut;

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (vertex.type === 'source') {
        ctx.fillStyle = '#0EA5E9';
      } else if (vertex.type === 'sink') {
        ctx.fillStyle = '#8B5CF6';
      } else {
        ctx.fillStyle = inSourceSet ? '#0EA5E9' : '#64748B';
      }
      ctx.fill();

      ctx.strokeStyle = inSourceSet ? '#0369A1' : '#374151';
      ctx.lineWidth = inSourceSet ? 3 : 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, sourceSet, cutEdges, showCut]);

  return (
    <div>
      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950 dark:to-orange-950 rounded-lg p-3 border-2 border-amber-200 dark:border-amber-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="bg-card rounded w-full"
            aria-label="Max-flow min-cut visualization"
          />
        </div>
        {showCut && (
          <p className="text-xs text-center text-muted-foreground mt-2">
            Blue region = Source set (S) | Red dashed line = Min cut | Red edges = Cut edges
          </p>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="p-4 bg-sky-50 dark:bg-sky-900/30 rounded-lg text-center border-2 border-sky-200 dark:border-sky-800">
          <div className="text-3xl font-bold text-sky-600 dark:text-sky-400">{totalFlow}</div>
          <div className="text-sm text-sky-700 dark:text-sky-300 font-semibold">Max Flow</div>
        </div>
        <div
          className={`p-4 rounded-lg text-center border-2 ${
            showCut
              ? 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800'
              : 'bg-gray-50 dark:bg-gray-700 border-border'
          }`}
        >
          <div
            className={`text-3xl font-bold ${
              showCut ? 'text-red-600 dark:text-red-400' : 'text-gray-400'
            }`}
          >
            {showCut ? minCutCapacity : '?'}
          </div>
          <div
            className={`text-sm font-semibold ${
              showCut ? 'text-red-700 dark:text-red-300' : 'text-gray-500'
            }`}
          >
            Min Cut Capacity
          </div>
        </div>
      </div>

      {/* Theorem verification */}
      {showCut && totalFlow === minCutCapacity && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6 text-center">
          <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300 mb-1">
            Max Flow = Min Cut = {totalFlow}
          </div>
          <div className="text-sm text-emerald-600 dark:text-emerald-400">
            The theorem is verified! The maximum flow equals the minimum cut capacity.
          </div>
        </div>
      )}

      {/* Cut details */}
      {showCut && cutEdges.length > 0 && (
        <div className="p-4 bg-red-50 dark:bg-red-900/30 rounded-lg border border-red-200 dark:border-red-800 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Scissors className="w-5 h-5 text-red-600 dark:text-red-400" />
            <span className="font-semibold text-red-900 dark:text-red-200">Min Cut Edges</span>
          </div>
          <div className="text-sm text-red-700 dark:text-red-300">
            {cutEdges.map((edgeId) => {
              const edge = edges.find((e) => e.id === edgeId);
              if (!edge) return null;
              const source = vertices.find((v) => v.id === edge.source);
              const target = vertices.find((v) => v.id === edge.target);
              return (
                <span key={edgeId} className="mr-3">
                  {source?.label}→{target?.label} (cap: {edge.capacity})
                </span>
              );
            })}
          </div>
          <div className="text-sm text-red-600 dark:text-red-400 mt-1">
            Source set: {'{'}
            {Array.from(sourceSet)
              .map((id) => vertices.find((v) => v.id === id)?.label)
              .join(', ')}
            {'}'}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center mb-6">
        <button
          onClick={computeMaxFlowMinCut}
          disabled={isComputing}
          className="flex items-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors"
        >
          <Play className="w-5 h-5" />
          {isComputing ? 'Computing...' : 'Find Max Flow & Min Cut'}
        </button>
        <button
          onClick={handleReset}
          disabled={isComputing}
          className="flex items-center gap-2 px-4 py-3 bg-secondary hover:bg-secondary/80 text-foreground/80 font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>

    </div>
  );
}
