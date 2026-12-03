'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Play, Target } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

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
 * Demo 4: Dijkstra's Shortest Path Algorithm
 * Animate finding shortest paths in a weighted graph
 */
export function DijkstraShortestPath() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices] = useState<Vertex[]>([
    { id: 'a', x: 60, y: 80, label: 'A' },
    { id: 'b', x: 160, y: 40, label: 'B' },
    { id: 'c', x: 280, y: 40, label: 'C' },
    { id: 'd', x: 360, y: 100, label: 'D' },
    { id: 'e', x: 60, y: 180, label: 'E' },
    { id: 'f', x: 160, y: 200, label: 'F' },
    { id: 'g', x: 280, y: 180, label: 'G' },
  ]);

  const [edges] = useState<Edge[]>([
    { source: 'a', target: 'b', weight: 4 },
    { source: 'a', target: 'e', weight: 3 },
    { source: 'b', target: 'c', weight: 2 },
    { source: 'b', target: 'f', weight: 5 },
    { source: 'c', target: 'd', weight: 3 },
    { source: 'c', target: 'g', weight: 4 },
    { source: 'd', target: 'g', weight: 2 },
    { source: 'e', target: 'f', weight: 6 },
    { source: 'f', target: 'g', weight: 3 },
  ]);

  const [sourceVertex, setSourceVertex] = useState<string>('a');
  const [targetVertex, setTargetVertex] = useState<string>('d');
  const [distances, setDistances] = useState<Map<string, number>>(new Map());
  const [visited, setVisited] = useState<Set<string>>(new Set());
  const [currentVertex, setCurrentVertex] = useState<string | null>(null);
  const [shortestPath, setShortestPath] = useState<string[]>([]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [selectionMode, setSelectionMode] = useState<'source' | 'target' | null>(null);

  const canvasWidth = 420;
  const canvasHeight = 240;
  const vertexRadius = 24;

  // Get edge weight
  const getWeight = useCallback(
    (v1: string, v2: string): number | null => {
      const edge = edges.find(
        (e) =>
          (e.source === v1 && e.target === v2) || (e.source === v2 && e.target === v1)
      );
      return edge ? edge.weight : null;
    },
    [edges]
  );

  // Get neighbors with weights
  const getNeighbors = useCallback(
    (vertexId: string): { id: string; weight: number }[] => {
      return edges
        .filter((e) => e.source === vertexId || e.target === vertexId)
        .map((e) => ({
          id: e.source === vertexId ? e.target : e.source,
          weight: e.weight,
        }));
    },
    [edges]
  );

  // Run Dijkstra's algorithm with animation
  const runDijkstra = async () => {
    setIsAnimating(true);
    setShortestPath([]);

    // Initialize
    const dist = new Map<string, number>();
    const prev = new Map<string, string | null>();
    const unvisited = new Set<string>(vertices.map((v) => v.id));

    vertices.forEach((v) => {
      dist.set(v.id, v.id === sourceVertex ? 0 : Infinity);
      prev.set(v.id, null);
    });

    setDistances(new Map(dist));
    setVisited(new Set());

    await new Promise((r) => setTimeout(r, 500));

    while (unvisited.size > 0) {
      // Find unvisited vertex with minimum distance
      let minDist = Infinity;
      let current: string | null = null;

      for (const v of unvisited) {
        const d = dist.get(v)!;
        if (d < minDist) {
          minDist = d;
          current = v;
        }
      }

      if (current === null || minDist === Infinity) break;

      setCurrentVertex(current);
      await new Promise((r) => setTimeout(r, 400));

      unvisited.delete(current);
      setVisited((prev) => new Set([...prev, current!]));

      // Update distances to neighbors
      for (const neighbor of getNeighbors(current)) {
        if (unvisited.has(neighbor.id)) {
          const alt = dist.get(current)! + neighbor.weight;

          if (alt < dist.get(neighbor.id)!) {
            dist.set(neighbor.id, alt);
            prev.set(neighbor.id, current);
            setDistances(new Map(dist));
          }
        }
      }

      await new Promise((r) => setTimeout(r, 300));

      // Early exit if we reached target
      if (current === targetVertex) break;
    }

    setCurrentVertex(null);

    // Reconstruct path to target
    const path: string[] = [];
    let node: string | null = targetVertex;

    while (node !== null) {
      path.unshift(node);
      node = prev.get(node) ?? null;
    }

    if (path[0] === sourceVertex) {
      setShortestPath(path);
    }

    setIsAnimating(false);
  };

  // Reset
  const handleReset = () => {
    setDistances(new Map());
    setVisited(new Set());
    setCurrentVertex(null);
    setShortestPath([]);
    setSelectionMode(null);
  };

  // Find vertex at position
  const findVertexAt = useCallback(
    (x: number, y: number): Vertex | undefined => {
      return vertices.find((v) => {
        const dx = v.x - x;
        const dy = v.y - y;
        return Math.sqrt(dx * dx + dy * dy) <= vertexRadius;
      });
    },
    [vertices]
  );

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

      // Check if edge is in shortest path
      let isPathEdge = false;
      for (let i = 0; i < shortestPath.length - 1; i++) {
        if (
          (shortestPath[i] === edge.source && shortestPath[i + 1] === edge.target) ||
          (shortestPath[i] === edge.target && shortestPath[i + 1] === edge.source)
        ) {
          isPathEdge = true;
          break;
        }
      }

      // Check if edge connects current vertex
      const isActiveEdge =
        currentVertex &&
        (edge.source === currentVertex || edge.target === currentVertex);

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);

      if (isPathEdge) {
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 5;
      } else if (isActiveEdge) {
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 4;
      } else {
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
      }
      ctx.stroke();

      // Draw weight
      const midX = (source.x + target.x) / 2;
      const midY = (source.y + target.y) / 2;

      ctx.fillStyle = isPathEdge ? '#059669' : '#64748B';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Offset based on edge direction
      const dx = target.x - source.x;
      const dy = target.y - source.y;
      const len = Math.sqrt(dx * dx + dy * dy);
      const offsetX = (-dy / len) * 12;
      const offsetY = (dx / len) * 12;

      ctx.fillText(String(edge.weight), midX + offsetX, midY + offsetY);
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const isSource = vertex.id === sourceVertex;
      const isTarget = vertex.id === targetVertex;
      const isVisited = visited.has(vertex.id);
      const isCurrent = vertex.id === currentVertex;
      const isInPath = shortestPath.includes(vertex.id);
      const dist = distances.get(vertex.id);

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (isCurrent) {
        ctx.fillStyle = '#F59E0B';
      } else if (isInPath) {
        ctx.fillStyle = '#10B981';
      } else if (isSource) {
        ctx.fillStyle = '#0EA5E9';
      } else if (isTarget) {
        ctx.fillStyle = '#8B5CF6';
      } else if (isVisited) {
        ctx.fillStyle = '#14B8A6';
      } else {
        ctx.fillStyle = '#94A3B8';
      }
      ctx.fill();

      ctx.strokeStyle = isCurrent
        ? '#D97706'
        : isSource
          ? '#0284C7'
          : isTarget
            ? '#7C3AED'
            : isVisited
              ? '#0D9488'
              : '#64748B';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);

      // Distance label
      if (dist !== undefined) {
        ctx.font = 'bold 11px system-ui';
        ctx.fillStyle = '#1F2937';

        const distText = dist === Infinity ? '∞' : String(dist);

        // Background for distance
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(vertex.x + vertexRadius - 8, vertex.y - vertexRadius - 8, 20, 14);
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1;
        ctx.strokeRect(vertex.x + vertexRadius - 8, vertex.y - vertexRadius - 8, 20, 14);

        ctx.fillStyle = dist === Infinity ? '#94A3B8' : '#059669';
        ctx.fillText(distText, vertex.x + vertexRadius + 2, vertex.y - vertexRadius);
      }
    });
  }, [
    vertices,
    edges,
    sourceVertex,
    targetVertex,
    distances,
    visited,
    currentVertex,
    shortestPath,
  ]);

  // Handle canvas click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isAnimating) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const vertex = findVertexAt(x, y);

    if (vertex && selectionMode) {
      if (selectionMode === 'source') {
        setSourceVertex(vertex.id);
      } else {
        setTargetVertex(vertex.id);
      }
      setSelectionMode(null);
      handleReset();
    }
  };

  const finalDistance = distances.get(targetVertex);

  return (
    <div>
      {/* Source/Target Selection */}
      <div className="flex flex-wrap gap-3 mb-6 justify-center">
        <button
          onClick={() => setSelectionMode(selectionMode === 'source' ? null : 'source')}
          disabled={isAnimating}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
            selectionMode === 'source'
              ? 'bg-sky-500 text-white'
              : 'bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300'
          }`}
        >
          <div className="w-3 h-3 rounded-full bg-sky-500" />
          Source: {vertices.find((v) => v.id === sourceVertex)?.label}
        </button>
        <ToggleButton
          pressed={selectionMode === 'target'}
          onPressedChange={() => setSelectionMode(selectionMode === 'target' ? null : 'target')}
          tone="violet"
          size="default"
          disabled={isAnimating}
          className="gap-2"
        >
          <Target className="w-4 h-4" />
          Target: {vertices.find((v) => v.id === targetVertex)?.label}
        </ToggleButton>
      </div>

      {selectionMode && (
        <div className="p-3 bg-amber-50 dark:bg-amber-900/30 rounded-lg border border-amber-200 dark:border-amber-800 mb-4 text-center text-sm text-amber-700 dark:text-amber-300">
          Click a vertex to select it as {selectionMode}
        </div>
      )}

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onClick={handleCanvasClick}
            className="cursor-pointer bg-card rounded w-full"
            aria-label="Dijkstra algorithm visualization"
          />
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 justify-center mb-6 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-sky-500" />
          <span className="text-muted-foreground">Source</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-violet-500" />
          <span className="text-muted-foreground">Target</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-amber-500" />
          <span className="text-muted-foreground">Current</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-teal-500" />
          <span className="text-muted-foreground">Visited</span>
        </div>
      </div>

      {/* Result */}
      {shortestPath.length > 0 && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6">
          <h4 className="font-semibold text-emerald-900 dark:text-emerald-200 mb-2">
            Shortest Path Found!
          </h4>
          <div className="flex flex-wrap items-center gap-1 mb-2">
            {shortestPath.map((id, i) => {
              const vertex = vertices.find((v) => v.id === id);
              return (
                <span key={i} className="flex items-center">
                  <span className="px-2 py-1 bg-emerald-200 dark:bg-emerald-700 text-emerald-800 dark:text-emerald-100 rounded font-mono text-sm">
                    {vertex?.label}
                  </span>
                  {i < shortestPath.length - 1 && (
                    <span className="mx-1 text-emerald-500">
                      ({getWeight(shortestPath[i], shortestPath[i + 1])}) →
                    </span>
                  )}
                </span>
              );
            })}
          </div>
          <div className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
            Total Distance: {finalDistance}
          </div>
        </div>
      )}

      {/* Distance Table */}
      {distances.size > 0 && (
        <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg mb-6">
          <h4 className="font-semibold text-foreground mb-3">
            Distances from {vertices.find((v) => v.id === sourceVertex)?.label}
          </h4>
          <div className="flex flex-wrap gap-3">
            {vertices.map((v) => {
              const dist = distances.get(v.id);
              const isTarget = v.id === targetVertex;
              return (
                <div
                  key={v.id}
                  className={`px-3 py-2 rounded-lg text-center ${
                    isTarget
                      ? 'bg-violet-100 dark:bg-violet-900/30 border border-violet-300 dark:border-violet-700'
                      : 'bg-white dark:bg-gray-600'
                  }`}
                >
                  <div className="font-bold text-foreground">{v.label}</div>
                  <div
                    className={`text-sm ${
                      dist === Infinity
                        ? 'text-gray-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {dist === undefined ? '—' : dist === Infinity ? '∞' : dist}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center">
        <button
          onClick={runDijkstra}
          disabled={isAnimating || sourceVertex === targetVertex}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
        >
          <Play className="w-5 h-5" />
          Run Dijkstra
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
    </div>
  );
}
