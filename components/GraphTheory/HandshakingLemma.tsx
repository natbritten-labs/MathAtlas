'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Minus } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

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
 * Demo 2: Handshaking Lemma
 * Visual proof that sum of degrees = 2|E|
 */
export function HandshakingLemma() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices] = useState<Vertex[]>([
    { id: 'a', x: 100, y: 70, label: 'A' },
    { id: 'b', x: 250, y: 70, label: 'B' },
    { id: 'c', x: 320, y: 180, label: 'C' },
    { id: 'd', x: 175, y: 240, label: 'D' },
    { id: 'e', x: 50, y: 180, label: 'E' },
  ]);

  const [edges, setEdges] = useState<Edge[]>([
    { source: 'a', target: 'b' },
    { source: 'b', target: 'c' },
    { source: 'a', target: 'e' },
  ]);

  const [highlightedEdge, setHighlightedEdge] = useState<Edge | null>(null);
  const [selectedVertex, setSelectedVertex] = useState<string | null>(null);

  const canvasWidth = 380;
  const canvasHeight = 300;
  const vertexRadius = 22;

  // Calculate degree for a vertex
  const getDegree = useCallback(
    (vertexId: string): number => {
      return edges.filter((e) => e.source === vertexId || e.target === vertexId).length;
    },
    [edges]
  );

  // Calculate sum of all degrees
  const getSumOfDegrees = useCallback(() => {
    return vertices.reduce((sum, v) => sum + getDegree(v.id), 0);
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

  // Add edge
  const addEdge = (source: string, target: string) => {
    if (!edgeExists(source, target) && source !== target) {
      setEdges([...edges, { source, target }]);
    }
  };

  // Remove last edge
  const removeLastEdge = () => {
    if (edges.length > 0) {
      setEdges(edges.slice(0, -1));
    }
  };

  // Reset graph
  const handleReset = () => {
    setEdges([
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'a', target: 'e' },
    ]);
    setHighlightedEdge(null);
    setSelectedVertex(null);
  };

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

      const isHighlighted =
        highlightedEdge &&
        ((edge.source === highlightedEdge.source && edge.target === highlightedEdge.target) ||
          (edge.source === highlightedEdge.target && edge.target === highlightedEdge.source));

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isHighlighted ? '#F59E0B' : '#0D9488';
      ctx.lineWidth = isHighlighted ? 5 : 3;
      ctx.stroke();

      // Draw "+1" labels on highlighted edge endpoints
      if (isHighlighted) {
        const midX = (source.x + target.x) / 2;
        const midY = (source.y + target.y) / 2;

        // Offset labels towards each endpoint
        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        const offsetX = (dy / len) * 15;
        const offsetY = (-dx / len) * 15;

        ctx.fillStyle = '#F59E0B';
        ctx.font = 'bold 14px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Near source
        ctx.fillText('+1', source.x + (midX - source.x) * 0.3 + offsetX, source.y + (midY - source.y) * 0.3 + offsetY);
        // Near target
        ctx.fillText('+1', target.x + (midX - target.x) * 0.3 + offsetX, target.y + (midY - target.y) * 0.3 + offsetY);
      }
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const degree = getDegree(vertex.id);
      const isSelected = vertex.id === selectedVertex;
      const isHighlightedEndpoint =
        highlightedEdge &&
        (vertex.id === highlightedEdge.source || vertex.id === highlightedEdge.target);

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (isSelected) {
        ctx.fillStyle = '#06B6D4';
      } else if (isHighlightedEndpoint) {
        ctx.fillStyle = '#F59E0B';
      } else {
        ctx.fillStyle = '#14B8A6';
      }
      ctx.fill();

      ctx.strokeStyle = isSelected ? '#0891B2' : isHighlightedEndpoint ? '#D97706' : '#0D9488';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y - 5);

      // Degree
      ctx.font = 'bold 10px system-ui';
      ctx.fillText(`${degree}`, vertex.x, vertex.y + 8);
    });
  }, [vertices, edges, highlightedEdge, selectedVertex, getDegree]);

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
        addEdge(selectedVertex, vertex.id);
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

  const sumOfDegrees = getSumOfDegrees();
  const edgeCount = edges.length;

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
              aria-label="Handshaking lemma visualization"
            />
          </div>
          <div className="flex gap-2 mt-3 justify-center">
            <ActionButton
              onClick={removeLastEdge}
              size="default"
              disabled={edges.length === 0}
              className="gap-1"
            >
              <Minus className="w-4 h-4" />
              Remove Edge
            </ActionButton>
            <ActionButton onClick={handleReset} size="default" className="gap-1">
              <RotateCcw className="w-4 h-4" />
              Reset
            </ActionButton>
          </div>
          <p className="text-xs text-center text-muted-foreground mt-2">
            Click two vertices to add an edge between them
          </p>
        </div>

        {/* Calculation Panel */}
        <div className="space-y-4">
          {/* The Equation */}
          <div className="p-4 bg-amber-50 dark:bg-amber-900/30 rounded-lg border border-amber-200 dark:border-amber-800">
            <h4 className="font-semibold text-amber-900 dark:text-amber-200 mb-3 text-center">
              The Handshaking Lemma
            </h4>
            <div className="text-center text-2xl font-mono text-amber-800 dark:text-amber-300">
              Σ deg(v) = 2|E|
            </div>
          </div>

          {/* Degree Breakdown */}
          <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
            <h4 className="font-semibold text-teal-900 dark:text-teal-200 mb-3">Sum of Degrees</h4>
            <div className="flex items-center gap-2 flex-wrap font-mono text-teal-800 dark:text-teal-300">
              {vertices.map((v, i) => (
                <React.Fragment key={v.id}>
                  <button
                    onMouseEnter={() => {
                      const edge = edges.find(
                        (e) => e.source === v.id || e.target === v.id
                      );
                      if (edge) setHighlightedEdge(edge);
                    }}
                    onMouseLeave={() => setHighlightedEdge(null)}
                    className="px-2 py-1 bg-teal-100 dark:bg-teal-800 rounded hover:bg-teal-200 dark:hover:bg-teal-700 transition-colors"
                  >
                    {getDegree(v.id)}
                  </button>
                  {i < vertices.length - 1 && <span>+</span>}
                </React.Fragment>
              ))}
              <span>=</span>
              <span className="px-3 py-1 bg-primary text-primary-foreground rounded font-bold">
                {sumOfDegrees}
              </span>
            </div>
          </div>

          {/* Edge Count */}
          <div className="p-4 bg-cyan-50 dark:bg-cyan-900/30 rounded-lg border border-cyan-200 dark:border-cyan-800">
            <h4 className="font-semibold text-cyan-900 dark:text-cyan-200 mb-3">Verification</h4>
            <div className="font-mono text-cyan-800 dark:text-cyan-300">
              <div className="flex items-center gap-2">
                <span>2 × |E| = 2 × {edgeCount} =</span>
                <span className="px-3 py-1 bg-cyan-600 text-white rounded font-bold">
                  {2 * edgeCount}
                </span>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2">
              {sumOfDegrees === 2 * edgeCount ? (
                <span className="text-green-600 dark:text-green-400 font-semibold">
                  ✓ {sumOfDegrees} = {2 * edgeCount} — Lemma verified!
                </span>
              ) : (
                <span className="text-red-600 dark:text-red-400 font-semibold">
                  ✗ Mismatch (this should never happen!)
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
