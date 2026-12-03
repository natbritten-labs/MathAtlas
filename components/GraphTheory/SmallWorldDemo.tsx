'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { RangeInput } from '@/components/shared/DemoControls';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
}

interface Edge {
  source: string;
  target: string;
  isRewired: boolean;
}

/**
 * Demo 2: Small-World Networks (Watts-Strogatz)
 * Shows transition from regular lattice to small-world to random
 */
export function SmallWorldDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [n] = useState(16);
  const [k] = useState(4); // Each vertex connects to k nearest neighbors
  const [beta, setBeta] = useState(0.1);
  const [vertices, setVertices] = useState<Vertex[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const canvasWidth = 400;
  const canvasHeight = 280;
  const vertexRadius = 14;

  // Generate Watts-Strogatz graph
  const generateGraph = useCallback(() => {
    setIsGenerating(true);

    // Create vertices in circle layout
    const newVertices: Vertex[] = [];
    for (let i = 0; i < n; i++) {
      const angle = (2 * Math.PI * i) / n - Math.PI / 2;
      newVertices.push({
        id: `v${i}`,
        x: canvasWidth / 2 + 120 * Math.cos(angle),
        y: canvasHeight / 2 + 100 * Math.sin(angle),
        label: String(i + 1),
      });
    }

    // Create ring lattice edges
    const edgeSet = new Set<string>();
    const newEdges: Edge[] = [];

    for (let i = 0; i < n; i++) {
      for (let j = 1; j <= k / 2; j++) {
        const neighbor = (i + j) % n;
        const key = `${Math.min(i, neighbor)}-${Math.max(i, neighbor)}`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          newEdges.push({
            source: `v${i}`,
            target: `v${neighbor}`,
            isRewired: false,
          });
        }
      }
    }

    // Rewire edges with probability beta
    for (let i = 0; i < newEdges.length; i++) {
      if (Math.random() < beta) {
        const sourceIdx = parseInt(newEdges[i].source.slice(1));
        const oldTargetIdx = parseInt(newEdges[i].target.slice(1));

        // Find a new target
        let attempts = 0;
        let newTargetIdx: number;
        do {
          newTargetIdx = Math.floor(Math.random() * n);
          attempts++;
        } while (
          attempts < 100 &&
          (newTargetIdx === sourceIdx ||
            edgeSet.has(`${Math.min(sourceIdx, newTargetIdx)}-${Math.max(sourceIdx, newTargetIdx)}`))
        );

        if (attempts < 100) {
          // Remove old edge key and add new
          edgeSet.delete(`${Math.min(sourceIdx, oldTargetIdx)}-${Math.max(sourceIdx, oldTargetIdx)}`);
          edgeSet.add(`${Math.min(sourceIdx, newTargetIdx)}-${Math.max(sourceIdx, newTargetIdx)}`);
          newEdges[i] = {
            source: `v${sourceIdx}`,
            target: `v${newTargetIdx}`,
            isRewired: true,
          };
        }
      }
    }

    setVertices(newVertices);
    setEdges(newEdges);
    setIsGenerating(false);
  }, [n, k, beta]);

  // Compute clustering coefficient
  const computeClustering = useCallback((): number => {
    if (vertices.length === 0) return 0;

    const adj = new Map<string, Set<string>>();
    vertices.forEach((v) => adj.set(v.id, new Set()));
    edges.forEach((e) => {
      adj.get(e.source)?.add(e.target);
      adj.get(e.target)?.add(e.source);
    });

    let totalClustering = 0;
    let count = 0;

    vertices.forEach((v) => {
      const neighbors = Array.from(adj.get(v.id) || []);
      const degree = neighbors.length;
      if (degree < 2) return;

      let triangles = 0;
      for (let i = 0; i < neighbors.length; i++) {
        for (let j = i + 1; j < neighbors.length; j++) {
          if (adj.get(neighbors[i])?.has(neighbors[j])) {
            triangles++;
          }
        }
      }

      totalClustering += (2 * triangles) / (degree * (degree - 1));
      count++;
    });

    return count > 0 ? totalClustering / count : 0;
  }, [vertices, edges]);

  // Compute average path length (BFS from each vertex)
  const computeAvgPathLength = useCallback((): number | null => {
    if (vertices.length === 0) return null;

    const adj = new Map<string, Set<string>>();
    vertices.forEach((v) => adj.set(v.id, new Set()));
    edges.forEach((e) => {
      adj.get(e.source)?.add(e.target);
      adj.get(e.target)?.add(e.source);
    });

    let totalDistance = 0;
    let pairs = 0;

    for (const start of vertices) {
      const dist = new Map<string, number>();
      dist.set(start.id, 0);
      const queue = [start.id];

      while (queue.length > 0) {
        const current = queue.shift()!;
        const currentDist = dist.get(current)!;

        adj.get(current)?.forEach((neighbor) => {
          if (!dist.has(neighbor)) {
            dist.set(neighbor, currentDist + 1);
            queue.push(neighbor);
          }
        });
      }

      // Sum distances to all reachable vertices
      dist.forEach((d, id) => {
        if (id !== start.id) {
          totalDistance += d;
          pairs++;
        }
      });
    }

    return pairs > 0 ? totalDistance / pairs : null;
  }, [vertices, edges]);

  // Initial generation
  useEffect(() => {
    generateGraph();
  }, [generateGraph]);

  // Regenerate when beta changes
  useEffect(() => {
    generateGraph();
  }, [beta, generateGraph]);

  // Draw graph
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
      ctx.strokeStyle = edge.isRewired ? '#F59E0B' : '#D946EF';
      ctx.lineWidth = edge.isRewired ? 2 : 1.5;
      ctx.stroke();
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#D946EF';
      ctx.fill();
      ctx.strokeStyle = '#A21CAF';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 9px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges]);

  const clustering = computeClustering();
  const avgPath = computeAvgPathLength();
  const rewiredCount = edges.filter((e) => e.isRewired).length;

  // Network type based on beta
  const networkType =
    beta < 0.01 ? 'Regular Lattice' : beta > 0.9 ? 'Random' : 'Small-World';

  return (
    <div>
      {/* Beta slider */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Rewiring Probability (β): {beta.toFixed(2)}
        </label>
        <RangeInput
          min={0}
          max={100}
          value={beta * 100}
          onChange={(e) => setBeta(Number(e.target.value) / 100)}
          disabled={isGenerating}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted-foreground mt-1">
          <span>Regular (β=0)</span>
          <span>Small-World</span>
          <span>Random (β=1)</span>
        </div>
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-fuchsia-50 to-pink-50 dark:from-fuchsia-950 dark:to-pink-950 rounded-lg p-3 border-2 border-fuchsia-200 dark:border-fuchsia-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            className="bg-card rounded w-full"
            aria-label="Watts-Strogatz small-world network"
          />
        </div>
        <div className="flex justify-center gap-6 mt-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="w-3 h-0.5 bg-fuchsia-500"></div>
            <span>Original edges</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-0.5 bg-amber-500"></div>
            <span>Rewired edges</span>
          </div>
        </div>
      </div>

      {/* Network type badge */}
      <div className="flex justify-center mb-6">
        <div
          className={`px-6 py-2 rounded-full font-semibold text-lg ${
            networkType === 'Small-World'
              ? 'bg-fuchsia-100 dark:bg-fuchsia-900/50 text-fuchsia-700 dark:text-fuchsia-300'
              : 'bg-secondary text-foreground/80'
          }`}
        >
          {networkType}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="p-3 bg-fuchsia-50 dark:bg-fuchsia-900/30 rounded-lg text-center">
          <div className="text-lg font-bold text-fuchsia-600 dark:text-fuchsia-400">
            {clustering.toFixed(3)}
          </div>
          <div className="text-xs text-fuchsia-700 dark:text-fuchsia-300">Clustering</div>
        </div>
        <div className="p-3 bg-fuchsia-50 dark:bg-fuchsia-900/30 rounded-lg text-center">
          <div className="text-lg font-bold text-fuchsia-600 dark:text-fuchsia-400">
            {avgPath?.toFixed(2) || '-'}
          </div>
          <div className="text-xs text-fuchsia-700 dark:text-fuchsia-300">Avg Path</div>
        </div>
        <div className="p-3 bg-amber-50 dark:bg-amber-900/30 rounded-lg text-center">
          <div className="text-lg font-bold text-amber-600 dark:text-amber-400">
            {rewiredCount}
          </div>
          <div className="text-xs text-amber-700 dark:text-amber-300">Rewired</div>
        </div>
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-lg font-bold text-muted-foreground">{edges.length}</div>
          <div className="text-xs text-muted-foreground">Total Edges</div>
        </div>
      </div>

      {/* Small-world property explanation */}
      {networkType === 'Small-World' && (
        <div className="p-4 bg-fuchsia-50 dark:bg-fuchsia-900/30 rounded-lg border border-fuchsia-200 dark:border-fuchsia-800 mb-6 text-center">
          <div className="font-bold text-fuchsia-700 dark:text-fuchsia-300">
            Small-World Properties
          </div>
          <div className="text-sm text-fuchsia-600 dark:text-fuchsia-400 mt-1">
            High clustering (like regular) + Short paths (like random) = Six degrees of separation!
          </div>
        </div>
      )}

      {/* Generate button */}
      <div className="flex justify-center mb-6">
        <button
          onClick={generateGraph}
          disabled={isGenerating}
          className="flex items-center gap-2 px-6 py-3 bg-fuchsia-600 hover:bg-fuchsia-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Regenerate
        </button>
      </div>

    </div>
  );
}
