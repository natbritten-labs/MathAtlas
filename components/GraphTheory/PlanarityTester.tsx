'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Move } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';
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

interface GraphPreset {
  name: string;
  isPlanar: boolean;
  vertices: Vertex[];
  edges: Edge[];
}

/**
 * Demo 1: Planarity Tester
 * Drag vertices to try to draw a graph without edge crossings
 */
export function PlanarityTester() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const presets: GraphPreset[] = [
    {
      name: 'K₄ (Planar)',
      isPlanar: true,
      vertices: [
        { id: 'a', x: 200, y: 50, label: 'A' },
        { id: 'b', x: 320, y: 150, label: 'B' },
        { id: 'c', x: 200, y: 220, label: 'C' },
        { id: 'd', x: 80, y: 150, label: 'D' },
      ],
      edges: [
        { source: 'a', target: 'b' },
        { source: 'a', target: 'c' },
        { source: 'a', target: 'd' },
        { source: 'b', target: 'c' },
        { source: 'b', target: 'd' },
        { source: 'c', target: 'd' },
      ],
    },
    {
      name: 'K₅ (Non-Planar)',
      isPlanar: false,
      vertices: [
        { id: 'a', x: 200, y: 40, label: 'A' },
        { id: 'b', x: 310, y: 100, label: 'B' },
        { id: 'c', x: 270, y: 220, label: 'C' },
        { id: 'd', x: 130, y: 220, label: 'D' },
        { id: 'e', x: 90, y: 100, label: 'E' },
      ],
      edges: [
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
      ],
    },
    {
      name: 'K₃,₃ (Non-Planar)',
      isPlanar: false,
      vertices: [
        { id: 'a', x: 100, y: 60, label: 'A' },
        { id: 'b', x: 200, y: 60, label: 'B' },
        { id: 'c', x: 300, y: 60, label: 'C' },
        { id: 'd', x: 100, y: 200, label: 'D' },
        { id: 'e', x: 200, y: 200, label: 'E' },
        { id: 'f', x: 300, y: 200, label: 'F' },
      ],
      edges: [
        { source: 'a', target: 'd' },
        { source: 'a', target: 'e' },
        { source: 'a', target: 'f' },
        { source: 'b', target: 'd' },
        { source: 'b', target: 'e' },
        { source: 'b', target: 'f' },
        { source: 'c', target: 'd' },
        { source: 'c', target: 'e' },
        { source: 'c', target: 'f' },
      ],
    },
    {
      name: 'Cube Q₃ (Planar)',
      isPlanar: true,
      vertices: [
        { id: 'a', x: 120, y: 60, label: 'A' },
        { id: 'b', x: 280, y: 60, label: 'B' },
        { id: 'c', x: 280, y: 160, label: 'C' },
        { id: 'd', x: 120, y: 160, label: 'D' },
        { id: 'e', x: 80, y: 100, label: 'E' },
        { id: 'f', x: 320, y: 100, label: 'F' },
        { id: 'g', x: 320, y: 220, label: 'G' },
        { id: 'h', x: 80, y: 220, label: 'H' },
      ],
      edges: [
        { source: 'a', target: 'b' },
        { source: 'b', target: 'c' },
        { source: 'c', target: 'd' },
        { source: 'd', target: 'a' },
        { source: 'e', target: 'f' },
        { source: 'f', target: 'g' },
        { source: 'g', target: 'h' },
        { source: 'h', target: 'e' },
        { source: 'a', target: 'e' },
        { source: 'b', target: 'f' },
        { source: 'c', target: 'g' },
        { source: 'd', target: 'h' },
      ],
    },
  ];

  const [currentPreset, setCurrentPreset] = useState(0);
  const [vertices, setVertices] = useState<Vertex[]>(presets[0].vertices);
  const [edges, setEdges] = useState<Edge[]>(presets[0].edges);
  const [draggingVertex, setDraggingVertex] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });

  const canvasWidth = 400;
  const canvasHeight = 270;
  const vertexRadius = 20;

  // Load preset
  const loadPreset = (index: number) => {
    setCurrentPreset(index);
    setVertices(presets[index].vertices.map((v) => ({ ...v })));
    setEdges(presets[index].edges);
    setDraggingVertex(null);
  };

  // Check if two line segments intersect (excluding endpoints)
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

  // Count edge crossings
  const countCrossings = useCallback((): number => {
    let crossings = 0;

    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const e1 = edges[i];
        const e2 = edges[j];

        // Skip if edges share a vertex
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

  // Handle mouse down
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

  // Handle mouse move
  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingVertex) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const point = getCanvasPoint(e, canvas);
    const x = Math.max(vertexRadius, Math.min(canvasWidth - vertexRadius, point.x - dragOffset.x));
    const y = Math.max(vertexRadius, Math.min(canvasHeight - vertexRadius, point.y - dragOffset.y));

    setVertices(
      vertices.map((v) => (v.id === draggingVertex ? { ...v, x, y } : v))
    );
  };

  // Handle mouse up
  const handlePointerUp = () => {
    setDraggingVertex(null);
  };

  // Reset to preset positions
  const handleReset = () => {
    loadPreset(currentPreset);
  };

  // Draw
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const crossingCount = countCrossings();

    // Find crossing edges for highlighting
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
          // Find intersection point
          const denom =
            (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
          if (Math.abs(denom) > 0.001) {
            const t =
              ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) /
              denom;
            const ix = p1.x + t * (p2.x - p1.x);
            const iy = p1.y + t * (p2.y - p1.y);

            // Draw X at crossing
            ctx.beginPath();
            ctx.moveTo(ix - 6, iy - 6);
            ctx.lineTo(ix + 6, iy + 6);
            ctx.moveTo(ix + 6, iy - 6);
            ctx.lineTo(ix - 6, iy + 6);
            ctx.strokeStyle = '#DC2626';
            ctx.lineWidth = 3;
            ctx.stroke();
          }
        }
      }
    }

    // Draw vertices
    vertices.forEach((vertex) => {
      const isDragging = vertex.id === draggingVertex;

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);
      ctx.fillStyle = crossingCount === 0 ? '#10B981' : '#F43F5E';
      ctx.fill();

      ctx.strokeStyle = isDragging ? '#1F2937' : '#BE123C';
      ctx.lineWidth = isDragging ? 4 : 2;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, draggingVertex, countCrossings, segmentsIntersect]);

  const crossings = countCrossings();
  const isPlanarDrawing = crossings === 0;

  return (
    <div>
      {/* Preset Selector */}
      <div className="flex flex-wrap gap-2 mb-6 justify-center">
        {presets.map((preset, i) => (
          <ToggleButton
            pressed={currentPreset === i}
            onPressedChange={() => loadPreset(i)}
            tone="rose"
            size="default"
            key={i}
          >
            {preset.name}
          </ToggleButton>
        ))}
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
            aria-label="Planarity tester - drag vertices"
          />
        </div>
        <div className="flex items-center justify-center gap-2 mt-2 text-xs text-muted-foreground">
          <Move className="w-4 h-4" />
          <span>Drag vertices to rearrange the graph</span>
        </div>
      </div>

      {/* Status */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div
          className={`p-4 rounded-lg text-center ${
            isPlanarDrawing
              ? 'bg-emerald-50 dark:bg-emerald-900/30'
              : 'bg-red-50 dark:bg-red-900/30'
          }`}
        >
          <div
            className={`text-3xl font-bold ${
              isPlanarDrawing
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {crossings}
          </div>
          <div className="text-sm text-muted-foreground">
            Edge Crossings
          </div>
        </div>
        <div
          className={`p-4 rounded-lg text-center ${
            presets[currentPreset].isPlanar
              ? 'bg-emerald-50 dark:bg-emerald-900/30'
              : 'bg-amber-50 dark:bg-amber-900/30'
          }`}
        >
          <div
            className={`text-lg font-bold ${
              presets[currentPreset].isPlanar
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            {presets[currentPreset].isPlanar ? 'Planar' : 'Non-Planar'}
          </div>
          <div className="text-sm text-muted-foreground">
            Graph Type
          </div>
        </div>
      </div>

      {/* Result */}
      {isPlanarDrawing && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg border border-emerald-200 dark:border-emerald-800 mb-6 text-center">
          <div className="font-bold text-lg text-emerald-700 dark:text-emerald-300">
            No crossings! This is a planar embedding.
          </div>
        </div>
      )}

      {!isPlanarDrawing && !presets[currentPreset].isPlanar && (
        <div className="p-4 bg-amber-50 dark:bg-amber-900/30 rounded-lg border border-amber-200 dark:border-amber-800 mb-6 text-center">
          <div className="font-semibold text-amber-700 dark:text-amber-300">
            This graph is non-planar — you can&apos;t eliminate all crossings!
          </div>
          <div className="text-sm text-amber-600 dark:text-amber-400 mt-1">
            Keep trying, or try a planar graph like K₄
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
          Reset Positions
        </button>
      </div>
    </div>
  );
}
