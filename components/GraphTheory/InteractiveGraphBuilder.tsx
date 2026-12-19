'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Plus, Trash2 } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { useTouchAsMouse, type ClientPoint } from '@/hooks/useTouchDrag';

interface Vertex {
  id: string;
  x: number;
  y: number;
}

interface Edge {
  source: string;
  target: string;
}

/**
 * Demo 1: Interactive Graph Builder
 * Click to add vertices, drag between vertices to create edges
 */
export function InteractiveGraphBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [vertices, setVertices] = useState<Vertex[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [selectedVertex, setSelectedVertex] = useState<string | null>(null);
  const [draggingVertex, setDraggingVertex] = useState<string | null>(null);
  const [edgeStart, setEdgeStart] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const [mode, setMode] = useState<'add' | 'delete'>('add');

  const canvasWidth = 500;
  const canvasHeight = 350;
  const vertexRadius = 20;

  // Generate unique vertex ID
  const generateId = () => `v${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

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

  // Reset graph
  const handleReset = () => {
    setVertices([]);
    setEdges([]);
    setSelectedVertex(null);
    setEdgeStart(null);
    setDraggingVertex(null);
  };

  // Draw graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (source && target) {
        ctx.beginPath();
        ctx.moveTo(source.x, source.y);
        ctx.lineTo(target.x, target.y);
        ctx.strokeStyle = '#0D9488';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    });

    // Draw edge being created
    if (edgeStart && mousePos) {
      const startVertex = vertices.find((v) => v.id === edgeStart);
      if (startVertex) {
        ctx.beginPath();
        ctx.moveTo(startVertex.x, startVertex.y);
        ctx.lineTo(mousePos.x, mousePos.y);
        ctx.strokeStyle = '#06B6D4';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Draw vertices
    vertices.forEach((vertex, index) => {
      const isSelected = vertex.id === selectedVertex;
      const isEdgeStart = vertex.id === edgeStart;

      // Vertex circle
      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (isSelected || isEdgeStart) {
        ctx.fillStyle = '#06B6D4';
      } else {
        ctx.fillStyle = '#14B8A6';
      }
      ctx.fill();

      // Border
      ctx.strokeStyle = isSelected || isEdgeStart ? '#0891B2' : '#0D9488';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(index + 1), vertex.x, vertex.y);
    });
  }, [vertices, edges, selectedVertex, edgeStart, mousePos]);

  // Get canvas coordinates from mouse event
  const getCanvasCoords = (e: ClientPoint) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  // Handle mouse down
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);
    const vertex = findVertexAt(x, y);

    if (mode === 'delete') {
      if (vertex) {
        // Delete vertex and its edges
        setVertices(vertices.filter((v) => v.id !== vertex.id));
        setEdges(edges.filter((edge) => edge.source !== vertex.id && edge.target !== vertex.id));
        setSelectedVertex(null);
      }
      return;
    }

    if (vertex) {
      // Start dragging or creating edge
      setSelectedVertex(vertex.id);
      setDraggingVertex(vertex.id);
      setEdgeStart(vertex.id);
    } else {
      // Add new vertex
      const newVertex: Vertex = {
        id: generateId(),
        x: Math.max(vertexRadius, Math.min(canvasWidth - vertexRadius, x)),
        y: Math.max(vertexRadius, Math.min(canvasHeight - vertexRadius, y)),
      };
      setVertices([...vertices, newVertex]);
      setSelectedVertex(newVertex.id);
      setEdgeStart(null);
    }
  };

  // Handle mouse move
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);
    setMousePos({ x, y });

    if (draggingVertex && !edgeStart) {
      // Drag vertex
      setVertices(
        vertices.map((v) =>
          v.id === draggingVertex
            ? {
                ...v,
                x: Math.max(vertexRadius, Math.min(canvasWidth - vertexRadius, x)),
                y: Math.max(vertexRadius, Math.min(canvasHeight - vertexRadius, y)),
              }
            : v
        )
      );
    }
  };

  // Handle mouse up
  useTouchAsMouse(canvasRef, {
    grabs: (at) => {
      const { x, y } = getCanvasCoords(at);
      return mode !== 'delete' && !!findVertexAt(x, y);
    },
  });

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getCanvasCoords(e);

    if (edgeStart) {
      const targetVertex = findVertexAt(x, y);
      if (targetVertex && targetVertex.id !== edgeStart && !edgeExists(edgeStart, targetVertex.id)) {
        // Create edge
        setEdges([...edges, { source: edgeStart, target: targetVertex.id }]);
      }
    }

    setDraggingVertex(null);
    setEdgeStart(null);
    setMousePos(null);
  };

  // Handle mouse leave
  const handleMouseLeave = () => {
    setDraggingVertex(null);
    setEdgeStart(null);
    setMousePos(null);
  };

  return (
    <div>
      {/* Mode Toggle */}
      <div className="flex gap-2 mb-4">
        <ToggleButton
          pressed={mode === 'add'}
          onPressedChange={() => setMode('add')}
          size="default"
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Mode
        </ToggleButton>
        <ToggleButton
          pressed={mode === 'delete'}
          onPressedChange={() => setMode('delete')}
          tone="rose"
          size="default"
          className="gap-2"
        >
          <Trash2 className="w-4 h-4" />
          Delete Mode
        </ToggleButton>
      </div>

      {/* Canvas */}
      <div className="mb-6 flex justify-center">
        <div className="relative bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-4 border-2 border-primary/30">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
            className="cursor-crosshair bg-card rounded"
            aria-label="Interactive graph canvas"
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-primary/10 rounded-lg p-4 text-center">
          <div className="text-3xl font-bold text-module">
            {vertices.length}
          </div>
          <div className="text-sm text-teal-800 dark:text-teal-300">
            Vertices (V)
          </div>
        </div>
        <div className="bg-cyan-50 dark:bg-cyan-900/30 rounded-lg p-4 text-center">
          <div className="text-3xl font-bold text-cyan-600 dark:text-cyan-400">
            {edges.length}
          </div>
          <div className="text-sm text-cyan-800 dark:text-cyan-300">
            Edges (E)
          </div>
        </div>
      </div>

      {/* Reset Button */}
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
