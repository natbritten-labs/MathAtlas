'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Play } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
}

interface Edge {
  id: string;
  source: string;
  target: string;
}

/**
 * Demo 2: Eulerian Path Finder
 * Check for and find Eulerian paths/circuits
 */
export function EulerianPathFinder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices, setVertices] = useState<Vertex[]>([
    { id: 'a', x: 80, y: 100, label: 'A' },
    { id: 'b', x: 200, y: 50, label: 'B' },
    { id: 'c', x: 320, y: 100, label: 'C' },
    { id: 'd', x: 200, y: 180, label: 'D' },
  ]);

  const [edges, setEdges] = useState<Edge[]>([
    { id: 'e1', source: 'a', target: 'b' },
    { id: 'e2', source: 'b', target: 'c' },
    { id: 'e3', source: 'c', target: 'd' },
    { id: 'e4', source: 'd', target: 'a' },
  ]);

  const [selectedVertex, setSelectedVertex] = useState<string | null>(null);
  const [eulerianPath, setEulerianPath] = useState<string[]>([]);
  const [currentPathIndex, setCurrentPathIndex] = useState(-1);
  const [isAnimating, setIsAnimating] = useState(false);

  const canvasWidth = 400;
  const canvasHeight = 230;
  const vertexRadius = 22;

  // Get degree of a vertex
  const getDegree = useCallback(
    (vertexId: string): number => {
      return edges.filter((e) => e.source === vertexId || e.target === vertexId).length;
    },
    [edges]
  );

  // Get neighbors
  const getNeighbors = useCallback(
    (vertexId: string): string[] => {
      return edges
        .filter((e) => e.source === vertexId || e.target === vertexId)
        .map((e) => (e.source === vertexId ? e.target : e.source));
    },
    [edges]
  );

  // Check connectivity using BFS
  const isConnected = useCallback((): boolean => {
    if (vertices.length === 0) return true;

    // Only check vertices with at least one edge
    const verticesWithEdges = vertices.filter((v) => getDegree(v.id) > 0);
    if (verticesWithEdges.length === 0) return true;

    const visited = new Set<string>();
    const queue = [verticesWithEdges[0].id];
    visited.add(verticesWithEdges[0].id);

    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const neighbor of getNeighbors(current)) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }

    return verticesWithEdges.every((v) => visited.has(v.id));
  }, [vertices, getDegree, getNeighbors]);

  // Count odd-degree vertices
  const getOddDegreeCount = useCallback((): number => {
    return vertices.filter((v) => getDegree(v.id) % 2 !== 0).length;
  }, [vertices, getDegree]);

  // Check for Eulerian path existence
  const hasEulerianPath = useCallback((): boolean => {
    if (!isConnected()) return false;
    const oddCount = getOddDegreeCount();
    return oddCount === 0 || oddCount === 2;
  }, [isConnected, getOddDegreeCount]);

  // Check for Eulerian circuit existence
  const hasEulerianCircuit = useCallback((): boolean => {
    if (!isConnected()) return false;
    return getOddDegreeCount() === 0;
  }, [isConnected, getOddDegreeCount]);

  // Find Eulerian path using Hierholzer's algorithm
  const findEulerianPath = useCallback((): string[] => {
    if (!hasEulerianPath() || edges.length === 0) return [];

    // Create adjacency list with edge tracking
    const adj = new Map<string, { neighbor: string; used: boolean }[]>();
    vertices.forEach((v) => adj.set(v.id, []));

    edges.forEach((e) => {
      adj.get(e.source)!.push({ neighbor: e.target, used: false });
      adj.get(e.target)!.push({ neighbor: e.source, used: false });
    });

    // Find starting vertex (odd degree if exists, else any with edges)
    let start = vertices.find((v) => getDegree(v.id) % 2 !== 0)?.id;
    if (!start) {
      start = vertices.find((v) => getDegree(v.id) > 0)?.id;
    }
    if (!start) return [];

    const stack = [start];
    const path: string[] = [];

    while (stack.length > 0) {
      const current = stack[stack.length - 1];
      const neighbors = adj.get(current)!;
      const unusedEdge = neighbors.find((n) => !n.used);

      if (unusedEdge) {
        // Mark edge as used (both directions)
        unusedEdge.used = true;
        const reverseEdge = adj.get(unusedEdge.neighbor)!.find(
          (n) => n.neighbor === current && !n.used
        );
        if (reverseEdge) reverseEdge.used = true;

        stack.push(unusedEdge.neighbor);
      } else {
        path.push(stack.pop()!);
      }
    }

    return path.reverse();
  }, [vertices, edges, hasEulerianPath, getDegree]);

  // Animate path
  const animatePath = async () => {
    const path = findEulerianPath();
    if (path.length === 0) return;

    setIsAnimating(true);
    setEulerianPath(path);
    setCurrentPathIndex(-1);

    for (let i = 0; i < path.length; i++) {
      await new Promise((r) => setTimeout(r, 500));
      setCurrentPathIndex(i);
    }

    setIsAnimating(false);
  };

  // Edge exists check
  const edgeExists = useCallback(
    (source: string, target: string): boolean => {
      return edges.some(
        (e) =>
          (e.source === source && e.target === target) ||
          (e.source === target && e.target === source)
      );
    },
    [edges]
  );

  // Toggle edge
  const toggleEdge = (source: string, target: string) => {
    if (edgeExists(source, target)) {
      setEdges(
        edges.filter(
          (e) =>
            !(
              (e.source === source && e.target === target) ||
              (e.source === target && e.target === source)
            )
        )
      );
    } else {
      setEdges([...edges, { id: `e${Date.now()}`, source, target }]);
    }
    setEulerianPath([]);
    setCurrentPathIndex(-1);
  };

  // Load preset graphs
  const loadPreset = (preset: 'circuit' | 'path' | 'none') => {
    setEulerianPath([]);
    setCurrentPathIndex(-1);
    setSelectedVertex(null);

    if (preset === 'circuit') {
      // Square with all even degrees
      setVertices([
        { id: 'a', x: 100, y: 60, label: 'A' },
        { id: 'b', x: 300, y: 60, label: 'B' },
        { id: 'c', x: 300, y: 180, label: 'C' },
        { id: 'd', x: 100, y: 180, label: 'D' },
      ]);
      setEdges([
        { id: 'e1', source: 'a', target: 'b' },
        { id: 'e2', source: 'b', target: 'c' },
        { id: 'e3', source: 'c', target: 'd' },
        { id: 'e4', source: 'd', target: 'a' },
      ]);
    } else if (preset === 'path') {
      // Two odd-degree vertices
      setVertices([
        { id: 'a', x: 80, y: 120, label: 'A' },
        { id: 'b', x: 200, y: 60, label: 'B' },
        { id: 'c', x: 320, y: 120, label: 'C' },
        { id: 'd', x: 200, y: 180, label: 'D' },
      ]);
      setEdges([
        { id: 'e1', source: 'a', target: 'b' },
        { id: 'e2', source: 'b', target: 'c' },
        { id: 'e3', source: 'c', target: 'd' },
        { id: 'e4', source: 'd', target: 'a' },
        { id: 'e5', source: 'a', target: 'c' },
      ]);
    } else {
      // 4 odd-degree vertices (like Königsberg)
      setVertices([
        { id: 'a', x: 80, y: 120, label: 'A' },
        { id: 'b', x: 200, y: 60, label: 'B' },
        { id: 'c', x: 320, y: 120, label: 'C' },
        { id: 'd', x: 200, y: 180, label: 'D' },
      ]);
      setEdges([
        { id: 'e1', source: 'a', target: 'b' },
        { id: 'e2', source: 'b', target: 'c' },
        { id: 'e3', source: 'c', target: 'd' },
        { id: 'e4', source: 'd', target: 'a' },
        { id: 'e5', source: 'a', target: 'c' },
        { id: 'e6', source: 'b', target: 'd' },
      ]);
    }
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

  // Reset
  const handleReset = () => {
    loadPreset('circuit');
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

      // Check if this edge is part of the animated path
      let isPathEdge = false;
      if (eulerianPath.length > 0 && currentPathIndex >= 1) {
        for (let i = 0; i < currentPathIndex; i++) {
          const from = eulerianPath[i];
          const to = eulerianPath[i + 1];
          if (
            (from === edge.source && to === edge.target) ||
            (from === edge.target && to === edge.source)
          ) {
            isPathEdge = true;
            break;
          }
        }
      }

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isPathEdge ? '#10B981' : '#0D9488';
      ctx.lineWidth = isPathEdge ? 5 : 3;
      ctx.stroke();
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const degree = getDegree(vertex.id);
      const isOdd = degree % 2 !== 0;
      const isSelected = vertex.id === selectedVertex;
      const isCurrentInPath =
        currentPathIndex >= 0 && eulerianPath[currentPathIndex] === vertex.id;

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (isCurrentInPath) {
        ctx.fillStyle = '#F59E0B';
      } else if (isSelected) {
        ctx.fillStyle = '#06B6D4';
      } else if (isOdd) {
        ctx.fillStyle = '#EF4444';
      } else {
        ctx.fillStyle = '#14B8A6';
      }
      ctx.fill();

      ctx.strokeStyle = isSelected ? '#0891B2' : isOdd ? '#B91C1C' : '#0D9488';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);

      // Degree badge
      ctx.font = 'bold 10px system-ui';
      ctx.fillStyle = isOdd ? '#FCA5A5' : '#5EEAD4';
      ctx.fillText(String(degree), vertex.x + vertexRadius - 2, vertex.y - vertexRadius + 2);
    });
  }, [vertices, edges, selectedVertex, getDegree, eulerianPath, currentPathIndex]);

  // Handle click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isAnimating) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const vertex = findVertexAt(x, y);

    if (vertex) {
      if (selectedVertex && selectedVertex !== vertex.id) {
        toggleEdge(selectedVertex, vertex.id);
        setSelectedVertex(null);
      } else if (selectedVertex === vertex.id) {
        setSelectedVertex(null);
      } else {
        setSelectedVertex(vertex.id);
      }
    } else {
      setSelectedVertex(null);
    }
  };

  const connected = isConnected();
  const oddCount = getOddDegreeCount();
  const canPath = hasEulerianPath();
  const canCircuit = hasEulerianCircuit();

  return (
    <div>
      {/* Presets */}
      <div className="flex flex-wrap gap-2 mb-6 justify-center">
        <ActionButton onClick={() => loadPreset('circuit')} size="default" disabled={isAnimating}>
          Circuit Example
        </ActionButton>
        <ActionButton onClick={() => loadPreset('path')} size="default" disabled={isAnimating}>
          Path Example
        </ActionButton>
        <ActionButton onClick={() => loadPreset('none')} size="default" disabled={isAnimating}>
          No Path Example
        </ActionButton>
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onClick={handleCanvasClick}
            className="cursor-pointer bg-card rounded w-full"
            aria-label="Eulerian path explorer"
          />
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Click two vertices to toggle an edge
        </p>
      </div>

      {/* Status */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-foreground/80">{edges.length}</div>
          <div className="text-xs text-muted-foreground">Edges</div>
        </div>
        <div
          className={`p-3 rounded-lg text-center ${
            oddCount === 0 || oddCount === 2
              ? 'bg-emerald-50 dark:bg-emerald-900/30'
              : 'bg-red-50 dark:bg-red-900/30'
          }`}
        >
          <div
            className={`text-xl font-bold ${
              oddCount === 0 || oddCount === 2
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {oddCount}
          </div>
          <div className="text-xs text-muted-foreground">Odd Degree</div>
        </div>
        <div
          className={`p-3 rounded-lg text-center ${
            connected ? 'bg-emerald-50 dark:bg-emerald-900/30' : 'bg-red-50 dark:bg-red-900/30'
          }`}
        >
          <div
            className={`text-xl font-bold ${
              connected
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {connected ? 'Yes' : 'No'}
          </div>
          <div className="text-xs text-muted-foreground">Connected</div>
        </div>
      </div>

      {/* Result */}
      <div
        className={`p-4 rounded-lg border mb-6 text-center ${
          canCircuit
            ? 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800'
            : canPath
              ? 'bg-sky-50 dark:bg-sky-900/30 border-sky-200 dark:border-sky-800'
              : 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800'
        }`}
      >
        <div
          className={`font-bold text-lg ${
            canCircuit
              ? 'text-emerald-700 dark:text-emerald-300'
              : canPath
                ? 'text-sky-700 dark:text-sky-300'
                : 'text-red-700 dark:text-red-300'
          }`}
        >
          {canCircuit
            ? 'Eulerian Circuit Exists!'
            : canPath
              ? 'Eulerian Path Exists!'
              : 'No Eulerian Path'}
        </div>
        <div className="text-sm text-muted-foreground mt-1">
          {canCircuit
            ? 'All vertices have even degree — can return to start'
            : canPath
              ? 'Exactly 2 odd-degree vertices — start/end at them'
              : `${oddCount} odd-degree vertices (need 0 or 2)`}
        </div>
      </div>

      {/* Path Display */}
      {eulerianPath.length > 0 && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6">
          <h4 className="font-semibold text-emerald-900 dark:text-emerald-200 mb-2">
            Eulerian Path Found
          </h4>
          <div className="flex gap-1 flex-wrap">
            {eulerianPath.map((id, i) => {
              const vertex = vertices.find((v) => v.id === id);
              const isActive = i <= currentPathIndex;
              return (
                <span key={i} className="flex items-center">
                  <span
                    className={`px-2 py-1 rounded font-mono text-sm ${
                      isActive
                        ? 'bg-emerald-200 dark:bg-emerald-700 text-emerald-800 dark:text-emerald-100'
                        : 'bg-gray-200 dark:bg-gray-600 text-muted-foreground'
                    }`}
                  >
                    {vertex?.label}
                  </span>
                  {i < eulerianPath.length - 1 && (
                    <span className="mx-1 text-gray-400">→</span>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center">
        <button
          onClick={animatePath}
          disabled={isAnimating || !canPath || edges.length === 0}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
        >
          <Play className="w-5 h-5" />
          Find Path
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
