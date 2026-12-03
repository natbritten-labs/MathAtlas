'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Check, X } from 'lucide-react';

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

/**
 * Demo 1: Tree Properties Explorer
 * Interactive tree builder that validates tree properties
 */
export function TreePropertiesExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices] = useState<Vertex[]>([
    { id: 'a', x: 200, y: 40, label: 'A' },
    { id: 'b', x: 120, y: 110, label: 'B' },
    { id: 'c', x: 280, y: 110, label: 'C' },
    { id: 'd', x: 80, y: 180, label: 'D' },
    { id: 'e', x: 160, y: 180, label: 'E' },
    { id: 'f', x: 320, y: 180, label: 'F' },
  ]);

  const [edges, setEdges] = useState<Edge[]>([
    { source: 'a', target: 'b' },
    { source: 'a', target: 'c' },
    { source: 'b', target: 'd' },
    { source: 'b', target: 'e' },
    { source: 'c', target: 'f' },
  ]);

  const [selectedVertex, setSelectedVertex] = useState<string | null>(null);

  const canvasWidth = 400;
  const canvasHeight = 220;
  const vertexRadius = 20;

  // Get neighbors
  const getNeighbors = useCallback(
    (vertexId: string): string[] => {
      return edges
        .filter((e) => e.source === vertexId || e.target === vertexId)
        .map((e) => (e.source === vertexId ? e.target : e.source));
    },
    [edges]
  );

  // Check if graph is connected (BFS)
  const isConnected = useCallback((): boolean => {
    if (vertices.length === 0) return true;

    const visited = new Set<string>();
    const queue = [vertices[0].id];
    visited.add(vertices[0].id);

    while (queue.length > 0) {
      const current = queue.shift()!;
      for (const neighbor of getNeighbors(current)) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }

    return visited.size === vertices.length;
  }, [vertices, getNeighbors]);

  // Check for cycles using DFS
  const hasCycle = useCallback((): boolean => {
    if (vertices.length === 0) return false;

    const visited = new Set<string>();

    const dfs = (current: string, parent: string | null): boolean => {
      visited.add(current);

      for (const neighbor of getNeighbors(current)) {
        if (!visited.has(neighbor)) {
          if (dfs(neighbor, current)) return true;
        } else if (neighbor !== parent) {
          return true; // Back edge found - cycle!
        }
      }

      return false;
    };

    // Check each component
    for (const v of vertices) {
      if (!visited.has(v.id)) {
        if (dfs(v.id, null)) return true;
      }
    }

    return false;
  }, [vertices, getNeighbors]);

  // Count connected components
  const countComponents = useCallback((): number => {
    const visited = new Set<string>();
    let count = 0;

    const bfs = (start: string) => {
      const queue = [start];
      visited.add(start);

      while (queue.length > 0) {
        const current = queue.shift()!;
        for (const neighbor of getNeighbors(current)) {
          if (!visited.has(neighbor)) {
            visited.add(neighbor);
            queue.push(neighbor);
          }
        }
      }
    };

    for (const v of vertices) {
      if (!visited.has(v.id)) {
        bfs(v.id);
        count++;
      }
    }

    return count;
  }, [vertices, getNeighbors]);

  // Check if graph is a valid tree
  const isTree = useCallback((): boolean => {
    if (vertices.length === 0) return true;
    return edges.length === vertices.length - 1 && isConnected() && !hasCycle();
  }, [vertices, edges, isConnected, hasCycle]);

  // Check if graph is a forest
  const isForest = useCallback((): boolean => {
    return !hasCycle();
  }, [hasCycle]);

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

  // Check if edge exists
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
      setEdges([...edges, { source, target }]);
    }
  };

  // Reset
  const handleReset = () => {
    setEdges([
      { source: 'a', target: 'b' },
      { source: 'a', target: 'c' },
      { source: 'b', target: 'd' },
      { source: 'b', target: 'e' },
      { source: 'c', target: 'f' },
    ]);
    setSelectedVertex(null);
  };

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const treeValid = isTree();

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = treeValid ? '#10B981' : '#0D9488';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const isSelected = vertex.id === selectedVertex;

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (isSelected) {
        ctx.fillStyle = '#06B6D4';
      } else if (treeValid) {
        ctx.fillStyle = '#10B981';
      } else {
        ctx.fillStyle = '#14B8A6';
      }
      ctx.fill();

      ctx.strokeStyle = isSelected ? '#0891B2' : treeValid ? '#059669' : '#0D9488';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, selectedVertex, isTree]);

  // Handle click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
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

  const treeValid = isTree();
  const forestValid = isForest();
  const components = countComponents();

  return (
    <div>
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Canvas */}
        <div>
          <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              onClick={handleCanvasClick}
              className="cursor-pointer bg-card rounded w-full"
              aria-label="Tree properties explorer"
            />
          </div>
          <p className="text-xs text-center text-muted-foreground mt-2">
            Click two vertices to toggle an edge
          </p>
        </div>

        {/* Properties Panel */}
        <div className="space-y-3">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-primary/10 rounded-lg text-center">
              <div className="text-2xl font-bold text-module">
                {vertices.length}
              </div>
              <div className="text-xs text-module">Vertices |V|</div>
            </div>
            <div className="p-3 bg-cyan-50 dark:bg-cyan-900/30 rounded-lg text-center">
              <div className="text-2xl font-bold text-cyan-600 dark:text-cyan-400">
                {edges.length}
              </div>
              <div className="text-xs text-cyan-700 dark:text-cyan-300">Edges |E|</div>
            </div>
          </div>

          {/* Tree Requirements */}
          <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg space-y-2">
            <h4 className="font-semibold text-foreground mb-2">Tree Requirements</h4>

            <div className="flex items-center gap-2">
              {edges.length === vertices.length - 1 ? (
                <Check className="w-5 h-5 text-green-500" />
              ) : (
                <X className="w-5 h-5 text-red-500" />
              )}
              <span className="text-sm text-foreground/80">
                |E| = |V| - 1 ({edges.length} = {vertices.length - 1}?)
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isConnected() ? (
                <Check className="w-5 h-5 text-green-500" />
              ) : (
                <X className="w-5 h-5 text-red-500" />
              )}
              <span className="text-sm text-foreground/80">
                Connected ({components} component{components !== 1 ? 's' : ''})
              </span>
            </div>

            <div className="flex items-center gap-2">
              {!hasCycle() ? (
                <Check className="w-5 h-5 text-green-500" />
              ) : (
                <X className="w-5 h-5 text-red-500" />
              )}
              <span className="text-sm text-foreground/80">No cycles (acyclic)</span>
            </div>
          </div>

          {/* Result */}
          <div
            className={`p-4 rounded-lg border text-center ${
              treeValid
                ? 'bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800'
                : forestValid
                  ? 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800'
                  : 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800'
            }`}
          >
            <div
              className={`font-bold text-lg ${
                treeValid
                  ? 'text-green-700 dark:text-green-300'
                  : forestValid
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-red-700 dark:text-red-300'
              }`}
            >
              {treeValid ? 'Valid Tree!' : forestValid ? 'Forest (not connected)' : 'Has Cycle!'}
            </div>
          </div>
        </div>
      </div>

      {/* Reset */}
      <div className="flex justify-center mb-6">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset Tree
        </button>
      </div>

    </div>
  );
}
