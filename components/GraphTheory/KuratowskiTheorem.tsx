'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { getCanvasPoint } from '@/lib/canvas-pointer';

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
 * Demo 3: Kuratowski's Theorem
 * Shows K5 and K3,3 are non-planar
 */
export function KuratowskiTheorem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedGraph, setSelectedGraph] = useState<'k5' | 'k33'>('k5');

  // K5 vertices and edges
  const k5Vertices: Vertex[] = [
    { id: 'a', x: 200, y: 40, label: '1' },
    { id: 'b', x: 310, y: 100, label: '2' },
    { id: 'c', x: 270, y: 220, label: '3' },
    { id: 'd', x: 130, y: 220, label: '4' },
    { id: 'e', x: 90, y: 100, label: '5' },
  ];

  const k5Edges: Edge[] = [
    { source: 'a', target: 'b' },
    { source: 'a', target: 'c' },
    { source: 'a', target: 'd' },
    { source: 'a', target: 'e' },
    { source: 'b', target: 'c' },
    { source: 'b', target: 'd' },
    { source: 'b', target: 'e' },
    { source: 'c', target: 'd' },
    { source: 'c', target: 'e' },
    { source: 'd', target: 'e' },
  ];

  // K3,3 vertices and edges
  const k33Vertices: Vertex[] = [
    { id: 'a', x: 100, y: 60, label: 'A' },
    { id: 'b', x: 200, y: 60, label: 'B' },
    { id: 'c', x: 300, y: 60, label: 'C' },
    { id: 'd', x: 100, y: 200, label: 'X' },
    { id: 'e', x: 200, y: 200, label: 'Y' },
    { id: 'f', x: 300, y: 200, label: 'Z' },
  ];

  const k33Edges: Edge[] = [
    { source: 'a', target: 'd' },
    { source: 'a', target: 'e' },
    { source: 'a', target: 'f' },
    { source: 'b', target: 'd' },
    { source: 'b', target: 'e' },
    { source: 'b', target: 'f' },
    { source: 'c', target: 'd' },
    { source: 'c', target: 'e' },
    { source: 'c', target: 'f' },
  ];

  const [vertices, setVertices] = useState<Vertex[]>(k5Vertices);
  const [edges, setEdges] = useState<Edge[]>(k5Edges);
  const [draggingVertex, setDraggingVertex] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const canvasWidth = 400;
  const canvasHeight = 270;
  const vertexRadius = 22;

  // Switch graph
  const switchGraph = (graph: 'k5' | 'k33') => {
    setSelectedGraph(graph);
    if (graph === 'k5') {
      setVertices(k5Vertices.map((v) => ({ ...v })));
      setEdges(k5Edges);
    } else {
      setVertices(k33Vertices.map((v) => ({ ...v })));
      setEdges(k33Edges);
    }
    setDraggingVertex(null);
  };

  // Check if two line segments intersect
  const segmentsIntersect = useCallback(
    (
      p1: { x: number; y: number },
      p2: { x: number; y: number },
      p3: { x: number; y: number },
      p4: { x: number; y: number }
    ): boolean => {
      const direction = (
        a: { x: number; y: number },
        b: { x: number; y: number },
        c: { x: number; y: number }
      ) => {
        return (c.x - a.x) * (b.y - a.y) - (b.x - a.x) * (c.y - a.y);
      };

      const d1 = direction(p3, p4, p1);
      const d2 = direction(p3, p4, p2);
      const d3 = direction(p1, p2, p3);
      const d4 = direction(p1, p2, p4);

      if (
        ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
        ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
      ) {
        return true;
      }
      return false;
    },
    []
  );

  // Count crossings
  const countCrossings = useCallback((): number => {
    let crossings = 0;
    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const e1 = edges[i];
        const e2 = edges[j];

        if (
          e1.source === e2.source ||
          e1.source === e2.target ||
          e1.target === e2.source ||
          e1.target === e2.target
        ) {
          continue;
        }

        const p1 = vertices.find((v) => v.id === e1.source);
        const p2 = vertices.find((v) => v.id === e1.target);
        const p3 = vertices.find((v) => v.id === e2.source);
        const p4 = vertices.find((v) => v.id === e2.target);

        if (p1 && p2 && p3 && p4 && segmentsIntersect(p1, p2, p3, p4)) {
          crossings++;
        }
      }
    }
    return crossings;
  }, [vertices, edges, segmentsIntersect]);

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

  // Mouse handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || e.button !== 0) return;

    const { x, y } = getCanvasPoint(e, canvas);

    const vertex = findVertexAt(x, y);
    if (vertex) {
      canvas.setPointerCapture?.(e.pointerId);
      setDraggingVertex(vertex.id);
      setDragOffset({ x: x - vertex.x, y: y - vertex.y });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingVertex) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const point = getCanvasPoint(e, canvas);
    const x = Math.max(
      vertexRadius,
      Math.min(canvasWidth - vertexRadius, point.x - dragOffset.x)
    );
    const y = Math.max(
      vertexRadius,
      Math.min(canvasHeight - vertexRadius, point.y - dragOffset.y)
    );

    setVertices(
      vertices.map((v) => (v.id === draggingVertex ? { ...v, x, y } : v))
    );
  };

  const handlePointerUp = () => {
    setDraggingVertex(null);
  };

  // Reset
  const handleReset = () => {
    switchGraph(selectedGraph);
  };

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Find crossing edges
    const crossingEdges = new Set<string>();
    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const e1 = edges[i];
        const e2 = edges[j];

        if (
          e1.source === e2.source ||
          e1.source === e2.target ||
          e1.target === e2.source ||
          e1.target === e2.target
        ) {
          continue;
        }

        const p1 = vertices.find((v) => v.id === e1.source);
        const p2 = vertices.find((v) => v.id === e1.target);
        const p3 = vertices.find((v) => v.id === e2.source);
        const p4 = vertices.find((v) => v.id === e2.target);

        if (p1 && p2 && p3 && p4 && segmentsIntersect(p1, p2, p3, p4)) {
          crossingEdges.add(`${e1.source}-${e1.target}`);
          crossingEdges.add(`${e2.source}-${e2.target}`);
        }
      }
    }

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      const isCrossing =
        crossingEdges.has(`${edge.source}-${edge.target}`) ||
        crossingEdges.has(`${edge.target}-${edge.source}`);

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isCrossing ? '#EF4444' : '#F43F5E';
      ctx.lineWidth = isCrossing ? 4 : 2;
      ctx.stroke();
    });

    // Draw crossing markers
    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const e1 = edges[i];
        const e2 = edges[j];

        if (
          e1.source === e2.source ||
          e1.source === e2.target ||
          e1.target === e2.source ||
          e1.target === e2.target
        ) {
          continue;
        }

        const p1 = vertices.find((v) => v.id === e1.source);
        const p2 = vertices.find((v) => v.id === e1.target);
        const p3 = vertices.find((v) => v.id === e2.source);
        const p4 = vertices.find((v) => v.id === e2.target);

        if (p1 && p2 && p3 && p4 && segmentsIntersect(p1, p2, p3, p4)) {
          const denom =
            (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
          if (Math.abs(denom) > 0.001) {
            const t =
              ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) /
              denom;
            const ix = p1.x + t * (p2.x - p1.x);
            const iy = p1.y + t * (p2.y - p1.y);

            ctx.beginPath();
            ctx.arc(ix, iy, 6, 0, Math.PI * 2);
            ctx.fillStyle = '#DC2626';
            ctx.fill();
          }
        }
      }
    }

    // Draw vertices
    const isK33 = selectedGraph === 'k33';
    vertices.forEach((vertex, index) => {
      const isDragging = vertex.id === draggingVertex;

      // For K3,3, color the two partitions differently
      let fillColor = '#F43F5E';
      if (isK33) {
        fillColor = index < 3 ? '#3B82F6' : '#22C55E';
      }

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();

      ctx.strokeStyle = isDragging ? '#1F2937' : '#BE123C';
      ctx.lineWidth = isDragging ? 4 : 2;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, draggingVertex, selectedGraph, segmentsIntersect]);

  const crossings = countCrossings();

  return (
    <div>
      {/* Graph Selector */}
      <div className="flex gap-4 mb-6 justify-center">
        <button
          onClick={() => switchGraph('k5')}
          className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
            selectedGraph === 'k5'
              ? 'bg-rose-600 text-white'
              : 'bg-secondary text-foreground/80 hover:bg-secondary/80'
          }`}
        >
          K₅ (Complete Graph)
        </button>
        <button
          onClick={() => switchGraph('k33')}
          className={`px-6 py-3 rounded-lg font-semibold transition-colors ${
            selectedGraph === 'k33'
              ? 'bg-rose-600 text-white'
              : 'bg-secondary text-foreground/80 hover:bg-secondary/80'
          }`}
        >
          K₃,₃ (Utility Graph)
        </button>
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg p-3 border-2 border-rose-200 dark:border-rose-800">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            // Vertices are dragged, so stop touch drags from scrolling the page.
            style={{ touchAction: 'none' }}
            className="cursor-grab active:cursor-grabbing bg-card rounded w-full"
            aria-label="Kuratowski theorem demo"
          />
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Drag vertices to try to eliminate crossings
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-foreground/80">
            {vertices.length}
          </div>
          <div className="text-xs text-muted-foreground">Vertices</div>
        </div>
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg text-center">
          <div className="text-xl font-bold text-foreground/80">
            {edges.length}
          </div>
          <div className="text-xs text-muted-foreground">Edges</div>
        </div>
        <div className="p-3 bg-red-50 dark:bg-red-900/30 rounded-lg text-center">
          <div className="text-xl font-bold text-red-600 dark:text-red-400">
            {crossings}
          </div>
          <div className="text-xs text-red-700 dark:text-red-300">Crossings</div>
        </div>
      </div>

      {/* Always non-planar message */}
      <div className="p-4 bg-amber-50 dark:bg-amber-900/30 rounded-lg border border-amber-200 dark:border-amber-800 mb-6">
        <div className="font-semibold text-amber-700 dark:text-amber-300">
          {selectedGraph === 'k5' ? 'K₅' : 'K₃,₃'} is non-planar!
        </div>
        <div className="text-sm text-amber-600 dark:text-amber-400 mt-1">
          No matter how you arrange the vertices, there will always be at least 1 crossing.
          {selectedGraph === 'k5'
            ? ' K₅ has 5 vertices with every pair connected — too many edges!'
            : ' K₃,₃ represents the utility problem: 3 houses, 3 utilities, all connected.'}
        </div>
      </div>

      {/* Controls */}
      <div className="flex justify-center">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset Positions
        </button>
      </div>
    </div>
  );
}
