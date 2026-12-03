'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Play } from 'lucide-react';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
}

interface Edge {
  source: string;
  target: string;
  weight: number;
}

/**
 * Demo 2: Spanning Tree Finder
 * Animate Prim's algorithm to find a spanning tree
 */
export function SpanningTreeFinder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices] = useState<Vertex[]>([
    { id: 'a', x: 80, y: 60, label: 'A' },
    { id: 'b', x: 200, y: 40, label: 'B' },
    { id: 'c', x: 320, y: 60, label: 'C' },
    { id: 'd', x: 80, y: 160, label: 'D' },
    { id: 'e', x: 200, y: 180, label: 'E' },
    { id: 'f', x: 320, y: 160, label: 'F' },
  ]);

  const [allEdges] = useState<Edge[]>([
    { source: 'a', target: 'b', weight: 4 },
    { source: 'a', target: 'd', weight: 2 },
    { source: 'b', target: 'c', weight: 3 },
    { source: 'b', target: 'd', weight: 5 },
    { source: 'b', target: 'e', weight: 6 },
    { source: 'c', target: 'e', weight: 4 },
    { source: 'c', target: 'f', weight: 2 },
    { source: 'd', target: 'e', weight: 3 },
    { source: 'e', target: 'f', weight: 5 },
  ]);

  const [spanningEdges, setSpanningEdges] = useState<Edge[]>([]);
  const [visitedVertices, setVisitedVertices] = useState<Set<string>>(new Set());
  const [currentEdge, setCurrentEdge] = useState<Edge | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const canvasWidth = 400;
  const canvasHeight = 220;
  const vertexRadius = 22;

  // Find crossing edges (edges from visited to unvisited)
  const findCrossingEdges = useCallback(
    (visited: Set<string>): Edge[] => {
      return allEdges.filter(
        (e) =>
          (visited.has(e.source) && !visited.has(e.target)) ||
          (visited.has(e.target) && !visited.has(e.source))
      );
    },
    [allEdges]
  );

  // Run Prim's algorithm with animation
  const runPrim = async () => {
    setIsAnimating(true);
    setIsComplete(false);
    setSpanningEdges([]);
    setCurrentEdge(null);

    const visited = new Set<string>([vertices[0].id]);
    setVisitedVertices(new Set(visited));
    const tree: Edge[] = [];

    await new Promise((r) => setTimeout(r, 500));

    while (visited.size < vertices.length) {
      const crossingEdges = findCrossingEdges(visited);

      if (crossingEdges.length === 0) break;

      // Find minimum weight crossing edge
      const minEdge = crossingEdges.reduce((min, e) => (e.weight < min.weight ? e : min));

      setCurrentEdge(minEdge);
      await new Promise((r) => setTimeout(r, 600));

      // Add edge to tree
      tree.push(minEdge);
      setSpanningEdges([...tree]);

      // Add new vertex to visited
      const newVertex = visited.has(minEdge.source) ? minEdge.target : minEdge.source;
      visited.add(newVertex);
      setVisitedVertices(new Set(visited));

      setCurrentEdge(null);
      await new Promise((r) => setTimeout(r, 400));
    }

    setIsComplete(true);
    setIsAnimating(false);
  };

  // Reset
  const handleReset = () => {
    setSpanningEdges([]);
    setVisitedVertices(new Set());
    setCurrentEdge(null);
    setIsAnimating(false);
    setIsComplete(false);
  };

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw all edges (faded)
    allEdges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      const isSpanning = spanningEdges.some(
        (e) =>
          (e.source === edge.source && e.target === edge.target) ||
          (e.source === edge.target && e.target === edge.source)
      );
      const isCurrent =
        currentEdge &&
        ((currentEdge.source === edge.source && currentEdge.target === edge.target) ||
          (currentEdge.source === edge.target && currentEdge.target === edge.source));

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);

      if (isCurrent) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 5;
      } else if (isSpanning) {
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 4;
      } else {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
      }
      ctx.stroke();

      // Draw weight
      const midX = (source.x + target.x) / 2;
      const midY = (source.y + target.y) / 2;
      ctx.fillStyle = isSpanning ? '#10B981' : isCurrent ? '#F59E0B' : '#94A3B8';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(edge.weight), midX, midY - 8);
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const isVisited = visitedVertices.has(vertex.id);

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (isVisited) {
        ctx.fillStyle = '#10B981';
        ctx.strokeStyle = '#059669';
      } else {
        ctx.fillStyle = '#94A3B8';
        ctx.strokeStyle = '#64748B';
      }
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, allEdges, spanningEdges, visitedVertices, currentEdge]);

  const totalWeight = spanningEdges.reduce((sum, e) => sum + e.weight, 0);

  return (
    <div>
      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="bg-card rounded w-full"
            aria-label="Spanning tree visualization"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-foreground/80">
            {visitedVertices.size}/{vertices.length}
          </div>
          <div className="text-xs text-muted-foreground">Vertices Visited</div>
        </div>
        <div className="p-3 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
            {spanningEdges.length}/{vertices.length - 1}
          </div>
          <div className="text-xs text-emerald-700 dark:text-emerald-300">Tree Edges</div>
        </div>
        <div className="p-3 bg-amber-50 dark:bg-amber-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400">{totalWeight}</div>
          <div className="text-xs text-amber-700 dark:text-amber-300">Total Weight</div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center mb-6">
        <button
          onClick={runPrim}
          disabled={isAnimating}
          className="flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
        >
          <Play className="w-5 h-5" />
          Run Prim&apos;s Algorithm
        </button>
        <button
          onClick={handleReset}
          disabled={isAnimating}
          className="flex items-center gap-2 px-4 py-3 bg-secondary hover:bg-secondary/80 disabled:opacity-50 rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset
        </button>
      </div>

      {/* Result */}
      {isComplete && (
        <div className="p-4 bg-green-50 dark:bg-green-900/30 rounded-lg border border-green-200 dark:border-green-800 mb-6 text-center">
          <div className="text-lg font-bold text-green-700 dark:text-green-300">
            Minimum Spanning Tree Found!
          </div>
          <div className="text-sm text-green-600 dark:text-green-400">
            Total weight: {totalWeight} (using {spanningEdges.length} edges)
          </div>
        </div>
      )}

    </div>
  );
}
