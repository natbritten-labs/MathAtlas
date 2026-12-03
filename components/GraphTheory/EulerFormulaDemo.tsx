'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';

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
 * Demo 2: Euler's Formula Explorer
 * V - E + F = 2 for connected planar graphs
 */
export function EulerFormulaDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices, setVertices] = useState<Vertex[]>([
    { id: 'a', x: 100, y: 80, label: 'A' },
    { id: 'b', x: 300, y: 80, label: 'B' },
    { id: 'c', x: 300, y: 200, label: 'C' },
    { id: 'd', x: 100, y: 200, label: 'D' },
  ]);

  const [edges, setEdges] = useState<Edge[]>([
    { id: 'e1', source: 'a', target: 'b' },
    { id: 'e2', source: 'b', target: 'c' },
    { id: 'e3', source: 'c', target: 'd' },
    { id: 'e4', source: 'd', target: 'a' },
  ]);

  const [selectedVertex, setSelectedVertex] = useState<string | null>(null);
  const [nextLabel, setNextLabel] = useState('E');

  const canvasWidth = 400;
  const canvasHeight = 280;
  const vertexRadius = 20;

  // Count connected components (isolated vertices each count as one)
  const countComponents = useCallback((): number => {
    const visited = new Set<string>();
    let components = 0;

    vertices.forEach((start) => {
      if (visited.has(start.id)) return;
      components++;
      const queue = [start.id];
      visited.add(start.id);

      while (queue.length > 0) {
        const current = queue.shift()!;
        edges.forEach((e) => {
          if (e.source === current && !visited.has(e.target)) {
            visited.add(e.target);
            queue.push(e.target);
          }
          if (e.target === current && !visited.has(e.source)) {
            visited.add(e.source);
            queue.push(e.source);
          }
        });
      }
    });

    return components;
  }, [vertices, edges]);

  // Face count of a planar drawing via Euler's relation V - E + F = 1 + C,
  // which holds for planar graphs with C connected components
  // (C = 1 gives the familiar F = E - V + 2)
  const calculateFaces = useCallback((): number => {
    if (vertices.length === 0) return 1; // Just the outer face
    return edges.length - vertices.length + 1 + countComponents();
  }, [vertices, edges, countComponents]);

  // Check if graph is connected
  const isConnected = useCallback((): boolean => {
    return vertices.length <= 1 || countComponents() === 1;
  }, [vertices, countComponents]);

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

  // Add edge between selected vertices
  const addEdge = (v1: string, v2: string) => {
    if (!edgeExists(v1, v2)) {
      setEdges([...edges, { id: `e${Date.now()}`, source: v1, target: v2 }]);
    }
  };

  // Remove edge
  const removeEdge = (source: string, target: string) => {
    setEdges(
      edges.filter(
        (e) =>
          !(
            (e.source === source && e.target === target) ||
            (e.source === target && e.target === source)
          )
      )
    );
  };

  // Add vertex at click position
  const addVertex = (x: number, y: number) => {
    const newVertex: Vertex = {
      id: `v${Date.now()}`,
      x,
      y,
      label: nextLabel,
    };
    setVertices([...vertices, newVertex]);
    setNextLabel(String.fromCharCode(nextLabel.charCodeAt(0) + 1));
  };

  // Remove vertex and its edges
  const removeVertex = (vertexId: string) => {
    setVertices(vertices.filter((v) => v.id !== vertexId));
    setEdges(edges.filter((e) => e.source !== vertexId && e.target !== vertexId));
    setSelectedVertex(null);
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

  // Handle canvas click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const vertex = findVertexAt(x, y);

    if (vertex) {
      if (selectedVertex && selectedVertex !== vertex.id) {
        // Try to add/toggle edge
        if (edgeExists(selectedVertex, vertex.id)) {
          removeEdge(selectedVertex, vertex.id);
        } else {
          addEdge(selectedVertex, vertex.id);
        }
        setSelectedVertex(null);
      } else if (selectedVertex === vertex.id) {
        setSelectedVertex(null);
      } else {
        setSelectedVertex(vertex.id);
      }
    } else {
      // Click on empty space - add vertex
      if (!selectedVertex) {
        addVertex(x, y);
      } else {
        setSelectedVertex(null);
      }
    }
  };

  // Handle right-click to remove vertex
  const handleContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const vertex = findVertexAt(x, y);
    if (vertex) {
      removeVertex(vertex.id);
    }
  };

  // Reset
  const handleReset = () => {
    setVertices([
      { id: 'a', x: 100, y: 80, label: 'A' },
      { id: 'b', x: 300, y: 80, label: 'B' },
      { id: 'c', x: 300, y: 200, label: 'C' },
      { id: 'd', x: 100, y: 200, label: 'D' },
    ]);
    setEdges([
      { id: 'e1', source: 'a', target: 'b' },
      { id: 'e2', source: 'b', target: 'c' },
      { id: 'e3', source: 'c', target: 'd' },
      { id: 'e4', source: 'd', target: 'a' },
    ]);
    setSelectedVertex(null);
    setNextLabel('E');
  };

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw faces (simplified - just show face count)
    const faces = calculateFaces();

    // Draw a subtle background indicating faces exist
    if (faces > 1 && edges.length >= 3) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.05)';
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const isSelected = vertex.id === selectedVertex;

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#BE123C' : '#F43F5E';
      ctx.fill();

      ctx.strokeStyle = isSelected ? '#881337' : '#BE123C';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, selectedVertex, calculateFaces]);

  const V = vertices.length;
  const E = edges.length;
  const F = calculateFaces();
  const eulerResult = V - E + F;
  const connected = isConnected();

  return (
    <div>
      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg p-3 border-2 border-rose-200 dark:border-rose-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onClick={handleCanvasClick}
            onContextMenu={handleContextMenu}
            className="cursor-pointer bg-card rounded w-full"
            aria-label="Euler formula explorer"
          />
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Click: add vertex or select • Click two vertices: toggle edge • Right-click: remove vertex
        </p>
      </div>

      {/* Euler Formula Display */}
      <div className="p-6 bg-rose-50 dark:bg-rose-900/30 rounded-xl border border-rose-200 dark:border-rose-800 mb-6">
        <div className="text-center">
          <div className="text-2xl font-mono font-bold text-foreground mb-2">
            V - E + F = {eulerResult}
          </div>
          <div className="flex justify-center items-center gap-4 text-lg font-mono">
            <span className="px-4 py-2 bg-card rounded-lg">
              <span className="text-rose-600 dark:text-rose-400 font-bold">{V}</span>
              <span className="text-gray-500 ml-1">-</span>
            </span>
            <span className="px-4 py-2 bg-card rounded-lg">
              <span className="text-rose-600 dark:text-rose-400 font-bold">{E}</span>
              <span className="text-gray-500 ml-1">+</span>
            </span>
            <span className="px-4 py-2 bg-card rounded-lg">
              <span className="text-rose-600 dark:text-rose-400 font-bold">{F}</span>
              <span className="text-gray-500 ml-1">=</span>
            </span>
            <span
              className={`px-4 py-2 rounded-lg font-bold ${
                eulerResult === 2
                  ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
              }`}
            >
              {eulerResult}
            </span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">{V}</div>
          <div className="text-xs text-muted-foreground">Vertices (V)</div>
        </div>
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">{E}</div>
          <div className="text-xs text-muted-foreground">Edges (E)</div>
        </div>
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-2xl font-bold text-rose-600 dark:text-rose-400">{F}</div>
          <div className="text-xs text-muted-foreground">Faces (F)</div>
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

      {/* Warnings/Info */}
      {!connected && (
        <div className="p-4 bg-amber-50 dark:bg-amber-900/30 rounded-lg border border-amber-200 dark:border-amber-800 mb-6">
          <div className="font-semibold text-amber-700 dark:text-amber-300">
            Graph is not connected
          </div>
          <div className="text-sm text-amber-600 dark:text-amber-400">
            Euler&apos;s formula V - E + F = 2 applies to connected planar graphs.
            For disconnected graphs with C components: V - E + F = 1 + C
          </div>
        </div>
      )}

      {eulerResult === 2 && connected && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6 text-center">
          <div className="font-bold text-emerald-700 dark:text-emerald-300">
            Euler&apos;s formula confirmed: V - E + F = 2
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex justify-center">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset Graph
        </button>
      </div>
    </div>
  );
}
