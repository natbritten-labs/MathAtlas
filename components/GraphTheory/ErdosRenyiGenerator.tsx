'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, RotateCcw } from 'lucide-react';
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
}

/**
 * Demo 1: Erdős-Rényi Random Graph Generator
 * G(n,p) model - each edge exists independently with probability p
 */
export function ErdosRenyiGenerator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [n, setN] = useState(10);
  const [p, setP] = useState(0.3);
  const [vertices, setVertices] = useState<Vertex[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const canvasWidth = 400;
  const canvasHeight = 280;
  const vertexRadius = 16;

  // Expected number of edges
  const expectedEdges = (n * (n - 1) * p) / 2;

  // Connectivity threshold
  const connectivityThreshold = Math.log(n) / n;

  // Check if graph is connected using BFS
  const isConnected = useCallback((): boolean => {
    if (vertices.length === 0) return false;
    if (vertices.length === 1) return true;

    const adj = new Map<string, Set<string>>();
    vertices.forEach((v) => adj.set(v.id, new Set()));
    edges.forEach((e) => {
      adj.get(e.source)?.add(e.target);
      adj.get(e.target)?.add(e.source);
    });

    const visited = new Set<string>();
    const queue = [vertices[0].id];
    visited.add(vertices[0].id);

    while (queue.length > 0) {
      const current = queue.shift()!;
      adj.get(current)?.forEach((neighbor) => {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      });
    }

    return visited.size === vertices.length;
  }, [vertices, edges]);

  // Generate random graph
  const generateGraph = useCallback(async () => {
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
    setVertices(newVertices);
    setEdges([]);

    await new Promise((r) => setTimeout(r, 200));

    // Add edges with probability p
    const newEdges: Edge[] = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (Math.random() < p) {
          newEdges.push({ source: `v${i}`, target: `v${j}` });
        }
      }
    }

    // Animate edge addition
    for (let i = 0; i < newEdges.length; i++) {
      setEdges((prev) => [...prev, newEdges[i]]);
      if (i < 20) {
        await new Promise((r) => setTimeout(r, 50));
      }
    }

    if (newEdges.length >= 20) {
      setEdges(newEdges);
    }

    setIsGenerating(false);
  }, [n, p]);

  // Initial generation
  useEffect(() => {
    generateGraph();
  }, [generateGraph]);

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
      ctx.strokeStyle = '#D946EF';
      ctx.lineWidth = 1.5;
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
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges]);

  const connected = isConnected();

  return (
    <div>
      {/* Controls */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Vertices (n): {n}
          </label>
          <RangeInput
            min={5}
            max={20}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            disabled={isGenerating}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Edge Probability (p): {p.toFixed(2)}
          </label>
          <RangeInput
            min={0}
            max={100}
            value={p * 100}
            onChange={(e) => setP(Number(e.target.value) / 100)}
            disabled={isGenerating}
            className="w-full"
          />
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
            aria-label="Erdős-Rényi random graph"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="p-3 bg-fuchsia-50 dark:bg-fuchsia-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-fuchsia-600 dark:text-fuchsia-400">
            {vertices.length}
          </div>
          <div className="text-xs text-fuchsia-700 dark:text-fuchsia-300">Vertices</div>
        </div>
        <div className="p-3 bg-fuchsia-50 dark:bg-fuchsia-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-fuchsia-600 dark:text-fuchsia-400">
            {edges.length}
          </div>
          <div className="text-xs text-fuchsia-700 dark:text-fuchsia-300">Edges</div>
        </div>
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-muted-foreground">
            {expectedEdges.toFixed(1)}
          </div>
          <div className="text-xs text-muted-foreground">Expected</div>
        </div>
        <div
          className={`p-3 rounded-lg text-center ${
            connected
              ? 'bg-emerald-50 dark:bg-emerald-900/30'
              : 'bg-amber-50 dark:bg-amber-900/30'
          }`}
        >
          <div
            className={`text-lg font-bold ${
              connected
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            {connected ? 'Yes' : 'No'}
          </div>
          <div className="text-xs text-muted-foreground">Connected</div>
        </div>
      </div>

      {/* Connectivity threshold info */}
      <div
        className={`p-4 rounded-lg border mb-6 ${
          p >= connectivityThreshold
            ? 'bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800'
            : 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800'
        }`}
      >
        <div className="text-sm">
          <strong>Connectivity threshold:</strong> p ≈ ln(n)/n ={' '}
          {connectivityThreshold.toFixed(3)}
        </div>
        <div className="text-sm mt-1">
          {p >= connectivityThreshold
            ? '✓ Above threshold - graph is likely connected'
            : '⚠ Below threshold - graph is likely disconnected'}
        </div>
      </div>

      {/* Generate button */}
      <div className="flex justify-center mb-6">
        <button
          onClick={generateGraph}
          disabled={isGenerating}
          className="flex items-center gap-2 px-6 py-3 bg-fuchsia-600 hover:bg-fuchsia-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors"
        >
          {isGenerating ? (
            <RotateCcw className="w-5 h-5 animate-spin" />
          ) : (
            <Play className="w-5 h-5" />
          )}
          {isGenerating ? 'Generating...' : 'Generate New Graph'}
        </button>
      </div>

    </div>
  );
}
