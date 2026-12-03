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
  source: string;
  target: string;
}

/**
 * Demo 1: Degree Calculator
 * Interactive graph showing vertex degrees in real-time
 */
export function DegreeCalculator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices] = useState<Vertex[]>([
    { id: 'a', x: 100, y: 80, label: 'A' },
    { id: 'b', x: 220, y: 50, label: 'B' },
    { id: 'c', x: 300, y: 120, label: 'C' },
    { id: 'd', x: 260, y: 220, label: 'D' },
    { id: 'e', x: 120, y: 200, label: 'E' },
  ]);

  const [edges, setEdges] = useState<Edge[]>([
    { source: 'a', target: 'b' },
    { source: 'b', target: 'c' },
    { source: 'c', target: 'd' },
    { source: 'd', target: 'e' },
    { source: 'e', target: 'a' },
    { source: 'a', target: 'c' },
  ]);

  const [selectedVertex, setSelectedVertex] = useState<string | null>(null);
  const [hoveredVertex, setHoveredVertex] = useState<string | null>(null);

  const canvasWidth = 400;
  const canvasHeight = 280;
  const vertexRadius = 24;

  // Calculate degree for a vertex
  const getDegree = useCallback(
    (vertexId: string): number => {
      return edges.filter((e) => e.source === vertexId || e.target === vertexId).length;
    },
    [edges]
  );

  // Get degree sequence (sorted descending)
  const getDegreeSequence = useCallback(() => {
    return vertices
      .map((v) => getDegree(v.id))
      .sort((a, b) => b - a);
  }, [vertices, getDegree]);

  // Check if graph is regular
  const isRegular = useCallback(() => {
    const degrees = vertices.map((v) => getDegree(v.id));
    return degrees.every((d) => d === degrees[0]);
  }, [vertices, getDegree]);

  // Find min and max degree vertices
  const getMinMaxDegree = useCallback(() => {
    let min = Infinity;
    let max = -Infinity;
    let minVertices: string[] = [];
    let maxVertices: string[] = [];

    vertices.forEach((v) => {
      const deg = getDegree(v.id);
      if (deg < min) {
        min = deg;
        minVertices = [v.id];
      } else if (deg === min) {
        minVertices.push(v.id);
      }
      if (deg > max) {
        max = deg;
        maxVertices = [v.id];
      } else if (deg === max) {
        maxVertices.push(v.id);
      }
    });

    return { min, max, minVertices, maxVertices };
  }, [vertices, getDegree]);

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

  // Toggle edge between two vertices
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

  // Reset to initial state
  const handleReset = () => {
    setEdges([
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'd' },
      { source: 'd', target: 'e' },
      { source: 'e', target: 'a' },
      { source: 'a', target: 'c' },
    ]);
    setSelectedVertex(null);
  };

  // Draw graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const { minVertices, maxVertices } = getMinMaxDegree();

    // Draw edges
    edges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Draw vertices with degree badges
    vertices.forEach((vertex) => {
      const degree = getDegree(vertex.id);
      const isSelected = vertex.id === selectedVertex;
      const isHovered = vertex.id === hoveredVertex;
      const isMin = minVertices.includes(vertex.id);
      const isMax = maxVertices.includes(vertex.id);

      // Vertex circle
      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (isSelected || isHovered) {
        ctx.fillStyle = '#06B6D4';
      } else if (isMax && !isRegular()) {
        ctx.fillStyle = '#F59E0B'; // Amber for max
      } else if (isMin && !isRegular()) {
        ctx.fillStyle = '#8B5CF6'; // Purple for min
      } else {
        ctx.fillStyle = '#14B8A6';
      }
      ctx.fill();

      ctx.strokeStyle = isSelected || isHovered ? '#0891B2' : '#0D9488';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Vertex label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y - 4);

      // Degree badge
      ctx.font = 'bold 10px system-ui';
      ctx.fillText(`deg=${degree}`, vertex.x, vertex.y + 10);
    });
  }, [vertices, edges, selectedVertex, hoveredVertex, getDegree, getMinMaxDegree, isRegular]);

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

  // Handle mouse move
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const vertex = findVertexAt(x, y);
    setHoveredVertex(vertex?.id || null);
  };

  const degreeSequence = getDegreeSequence();
  const { min, max } = getMinMaxDegree();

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
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHoveredVertex(null)}
              className="cursor-pointer bg-card rounded w-full"
              aria-label="Degree calculator graph"
            />
          </div>
        </div>

        {/* Stats Panel */}
        <div className="space-y-4">
          {/* Degree Sequence */}
          <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
            <h4 className="font-semibold text-teal-900 dark:text-teal-200 mb-2">
              Degree Sequence
            </h4>
            <div className="flex gap-2 flex-wrap">
              {degreeSequence.map((deg, i) => (
                <span
                  key={i}
                  className="px-3 py-1 bg-teal-100 dark:bg-teal-800 text-teal-800 dark:text-teal-200 rounded-full font-mono"
                >
                  {deg}
                </span>
              ))}
            </div>
            <p className="text-xs text-module mt-2">
              Sorted list of all vertex degrees
            </p>
          </div>

          {/* Min/Max Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-violet-50 dark:bg-violet-900/30 rounded-lg border border-violet-200 dark:border-violet-800 text-center">
              <div className="text-2xl font-bold text-violet-600 dark:text-violet-400">{min}</div>
              <div className="text-xs text-violet-700 dark:text-violet-300">Min Degree (δ)</div>
            </div>
            <div className="p-3 bg-amber-50 dark:bg-amber-900/30 rounded-lg border border-amber-200 dark:border-amber-800 text-center">
              <div className="text-2xl font-bold text-amber-600 dark:text-amber-400">{max}</div>
              <div className="text-xs text-amber-700 dark:text-amber-300">Max Degree (Δ)</div>
            </div>
          </div>

          {/* Regular Graph Check */}
          <div
            className={`p-3 rounded-lg border text-center ${
              isRegular()
                ? 'bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800'
                : 'bg-gray-50 dark:bg-gray-700 border-border'
            }`}
          >
            <div
              className={`font-semibold ${
                isRegular()
                  ? 'text-green-700 dark:text-green-300'
                  : 'text-muted-foreground'
              }`}
            >
              {isRegular() ? `Regular Graph (${min}-regular)` : 'Not Regular'}
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              {isRegular()
                ? 'All vertices have the same degree'
                : 'Vertices have different degrees'}
            </div>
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
