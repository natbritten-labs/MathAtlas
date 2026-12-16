'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, ArrowRight, Minus } from 'lucide-react';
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
 * Demo 3: Directed vs Undirected Graphs
 * Side-by-side comparison with interactive toggle
 */
export function DirectedVsUndirected() {
  const undirectedCanvasRef = useRef<HTMLCanvasElement>(null);
  const directedCanvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices] = useState<Vertex[]>([
    { id: 'a', x: 80, y: 60, label: 'A' },
    { id: 'b', x: 200, y: 60, label: 'B' },
    { id: 'c', x: 200, y: 160, label: 'C' },
    { id: 'd', x: 80, y: 160, label: 'D' },
  ]);

  const [undirectedEdges, setUndirectedEdges] = useState<Edge[]>([
    { source: 'a', target: 'b' },
    { source: 'b', target: 'c' },
    { source: 'c', target: 'd' },
    { source: 'd', target: 'a' },
  ]);

  const [directedEdges, setDirectedEdges] = useState<Edge[]>([
    { source: 'a', target: 'b' },
    { source: 'b', target: 'c' },
    { source: 'c', target: 'd' },
    { source: 'd', target: 'a' },
  ]);

  const [selectedVertex, setSelectedVertex] = useState<string | null>(null);
  const [activeCanvas, setActiveCanvas] = useState<'undirected' | 'directed' | null>(null);

  const canvasWidth = 280;
  const canvasHeight = 220;
  const vertexRadius = 20;

  // Calculate degree for undirected graph
  const getUndirectedDegree = useCallback(
    (vertexId: string): number => {
      return undirectedEdges.filter((e) => e.source === vertexId || e.target === vertexId).length;
    },
    [undirectedEdges]
  );

  // Calculate in-degree for directed graph
  const getInDegree = useCallback(
    (vertexId: string): number => {
      return directedEdges.filter((e) => e.target === vertexId).length;
    },
    [directedEdges]
  );

  // Calculate out-degree for directed graph
  const getOutDegree = useCallback(
    (vertexId: string): number => {
      return directedEdges.filter((e) => e.source === vertexId).length;
    },
    [directedEdges]
  );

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

  // Draw arrow for directed edge
  const drawArrow = (
    ctx: CanvasRenderingContext2D,
    fromX: number,
    fromY: number,
    toX: number,
    toY: number
  ) => {
    const headLength = 12;
    const angle = Math.atan2(toY - fromY, toX - fromX);

    // Shorten the line to not overlap with vertex
    const shortenBy = vertexRadius + 2;
    const lineLength = Math.sqrt((toX - fromX) ** 2 + (toY - fromY) ** 2);
    const ratio = (lineLength - shortenBy) / lineLength;

    const endX = fromX + (toX - fromX) * ratio;
    const endY = fromY + (toY - fromY) * ratio;

    // Shorten start as well
    const startRatio = shortenBy / lineLength;
    const startX = fromX + (toX - fromX) * startRatio;
    const startY = fromY + (toY - fromY) * startRatio;

    // Draw line
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Draw arrow head
    ctx.beginPath();
    ctx.moveTo(endX, endY);
    ctx.lineTo(
      endX - headLength * Math.cos(angle - Math.PI / 6),
      endY - headLength * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(endX, endY);
    ctx.lineTo(
      endX - headLength * Math.cos(angle + Math.PI / 6),
      endY - headLength * Math.sin(angle + Math.PI / 6)
    );
    ctx.stroke();
  };

  // Draw undirected graph
  useEffect(() => {
    const canvas = undirectedCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw edges
    undirectedEdges.forEach((edge) => {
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

    // Draw vertices
    vertices.forEach((vertex) => {
      const isSelected = vertex.id === selectedVertex && activeCanvas === 'undirected';

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#06B6D4' : '#14B8A6';
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#0891B2' : '#0D9488';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, undirectedEdges, selectedVertex, activeCanvas]);

  // Draw directed graph
  useEffect(() => {
    const canvas = directedCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Draw edges with arrows
    ctx.strokeStyle = '#7C3AED';
    ctx.lineWidth = 3;

    directedEdges.forEach((edge) => {
      const source = vertices.find((v) => v.id === edge.source);
      const target = vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      drawArrow(ctx, source.x, source.y, target.x, target.y);
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const isSelected = vertex.id === selectedVertex && activeCanvas === 'directed';

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);
      ctx.fillStyle = isSelected ? '#A78BFA' : '#8B5CF6';
      ctx.fill();
      ctx.strokeStyle = isSelected ? '#7C3AED' : '#6D28D9';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, directedEdges, selectedVertex, activeCanvas]);

  // Pick a vertex (or nothing) on one of the graphs. The first pick selects a
  // vertex; a second, different vertex on the same graph adds an edge from it.
  const pickVertex = (vertexId: string | null, type: 'undirected' | 'directed') => {
    if (!vertexId) {
      setSelectedVertex(null);
      setActiveCanvas(null);
      return;
    }

    if (selectedVertex && activeCanvas === type && selectedVertex !== vertexId) {
      const newEdge = { source: selectedVertex, target: vertexId };

      if (type === 'undirected') {
        // Check if edge exists (in either direction)
        const exists = undirectedEdges.some(
          (e) =>
            (e.source === selectedVertex && e.target === vertexId) ||
            (e.source === vertexId && e.target === selectedVertex)
        );
        if (!exists) {
          setUndirectedEdges([...undirectedEdges, newEdge]);
        }
      } else {
        // For directed, check only this direction
        const exists = directedEdges.some(
          (e) => e.source === selectedVertex && e.target === vertexId
        );
        if (!exists) {
          setDirectedEdges([...directedEdges, newEdge]);
        }
      }
      setSelectedVertex(null);
      setActiveCanvas(null);
    } else {
      setSelectedVertex(vertexId);
      setActiveCanvas(type);
    }
  };

  // Handle canvas click
  const handleCanvasClick = (
    e: React.MouseEvent<HTMLCanvasElement>,
    type: 'undirected' | 'directed'
  ) => {
    const { x, y } = getCanvasPoint(e, e.currentTarget);
    pickVertex(findVertexAt(x, y)?.id ?? null, type);
  };

  // The same action without a pointer: one button per vertex under each graph.
  const vertexButtons = (type: 'undirected' | 'directed') => (
    <div
      role="group"
      aria-label={`${type === 'undirected' ? 'Undirected' : 'Directed'} graph vertices`}
      className="flex flex-wrap items-center gap-2 mt-3"
    >
      {vertices.map((v) => {
        const selected = selectedVertex === v.id && activeCanvas === type;
        return (
          <button
            key={v.id}
            type="button"
            onClick={() => pickVertex(v.id, type)}
            aria-pressed={selected}
            className={`w-8 h-8 rounded-full text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 ${
              type === 'undirected'
                ? `focus-visible:ring-teal-400 ${selected ? 'bg-cyan-500' : 'bg-teal-500'}`
                : `focus-visible:ring-violet-400 ${selected ? 'bg-violet-400' : 'bg-violet-500'}`
            }`}
          >
            {v.label}
          </button>
        );
      })}
    </div>
  );

  const selectionMessage =
    selectedVertex && activeCanvas
      ? `${vertices.find((v) => v.id === selectedVertex)?.label} selected on the ${activeCanvas} graph. Pick another vertex to add an edge.`
      : '';

  // Reset graphs
  const handleReset = () => {
    setUndirectedEdges([
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'd' },
      { source: 'd', target: 'a' },
    ]);
    setDirectedEdges([
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'd' },
      { source: 'd', target: 'a' },
    ]);
    setSelectedVertex(null);
    setActiveCanvas(null);
  };

  return (
    <div>
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Undirected Graph */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Minus className="w-5 h-5 text-teal-600" />
            <h4 className="font-semibold text-foreground">Undirected Graph</h4>
          </div>
          <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
            <canvas
              ref={undirectedCanvasRef}
              width={canvasWidth}
              height={canvasHeight}
              onClick={(e) => handleCanvasClick(e, 'undirected')}
              className="cursor-pointer bg-card rounded w-full"
              aria-label="Undirected graph"
            />
          </div>
          {vertexButtons('undirected')}
          <div className="mt-3 text-sm text-muted-foreground">
            <p>
              Edges: {undirectedEdges.length} | Edge notation: {'{'}u, v{'}'}
            </p>
          </div>
        </div>

        {/* Directed Graph */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <ArrowRight className="w-5 h-5 text-violet-600" />
            <h4 className="font-semibold text-foreground">
              Directed Graph (Digraph)
            </h4>
          </div>
          <div className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-violet-950 dark:to-purple-950 rounded-lg p-3 border-2 border-violet-200 dark:border-violet-800">
            <canvas
              ref={directedCanvasRef}
              width={canvasWidth}
              height={canvasHeight}
              onClick={(e) => handleCanvasClick(e, 'directed')}
              className="cursor-pointer bg-card rounded w-full"
              aria-label="Directed graph"
            />
          </div>
          {vertexButtons('directed')}
          <div className="mt-3 text-sm text-muted-foreground">
            <p>
              Edges: {directedEdges.length} | Edge notation: (u, v) or u → v
            </p>
          </div>
        </div>
      </div>

      <p className="text-sm text-center text-muted-foreground mb-6" aria-live="polite">
        {selectionMessage || 'Click two vertices, or press two vertex buttons, to add an edge.'}
      </p>

      {/* Degree Comparison */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Undirected Degrees */}
        <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
          <h4 className="font-semibold text-teal-900 dark:text-teal-200 mb-3">
            Undirected: Degree
          </h4>
          <div className="grid grid-cols-4 gap-2">
            {vertices.map((v) => (
              <div key={v.id} className="text-center">
                <div className="font-bold text-module">{v.label}</div>
                <div className="text-sm text-module">
                  deg = {getUndirectedDegree(v.id)}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-module">
            Degree = total number of edges connected
          </p>
        </div>

        {/* Directed Degrees */}
        <div className="p-4 bg-violet-50 dark:bg-violet-900/30 rounded-lg border border-violet-200 dark:border-violet-800">
          <h4 className="font-semibold text-violet-900 dark:text-violet-200 mb-3">
            Directed: In-degree & Out-degree
          </h4>
          <div className="grid grid-cols-4 gap-2">
            {vertices.map((v) => (
              <div key={v.id} className="text-center">
                <div className="font-bold text-violet-700 dark:text-violet-300">{v.label}</div>
                <div className="text-xs text-violet-600 dark:text-violet-400">
                  in={getInDegree(v.id)}, out={getOutDegree(v.id)}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-violet-700 dark:text-violet-400">
            In-degree = edges coming in, Out-degree = edges going out
          </p>
        </div>
      </div>

      {/* Reset Button */}
      <div className="flex justify-center mb-6">
        <button
          onClick={handleReset}
          className="flex items-center gap-2 px-6 py-3 bg-gray-600 hover:bg-gray-700 dark:bg-gray-500 dark:hover:bg-gray-600 text-white font-semibold rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset Both Graphs
        </button>
      </div>

    </div>
  );
}
