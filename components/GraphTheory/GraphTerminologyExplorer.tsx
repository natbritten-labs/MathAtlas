'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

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
  description: string;
  vertices: Vertex[];
  edges: Edge[];
}

const GRAPH_PRESETS: GraphPreset[] = [
  {
    name: 'Triangle (K3)',
    description: 'Complete graph with 3 vertices',
    vertices: [
      { id: 'a', x: 200, y: 60, label: 'A' },
      { id: 'b', x: 100, y: 220, label: 'B' },
      { id: 'c', x: 300, y: 220, label: 'C' },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'a' },
    ],
  },
  {
    name: 'Star (S4)',
    description: 'One central vertex connected to all others',
    vertices: [
      { id: 'center', x: 200, y: 140, label: 'A' },
      { id: 'b', x: 200, y: 40, label: 'B' },
      { id: 'c', x: 320, y: 140, label: 'C' },
      { id: 'd', x: 200, y: 240, label: 'D' },
      { id: 'e', x: 80, y: 140, label: 'E' },
    ],
    edges: [
      { source: 'center', target: 'b' },
      { source: 'center', target: 'c' },
      { source: 'center', target: 'd' },
      { source: 'center', target: 'e' },
    ],
  },
  {
    name: 'Cycle (C5)',
    description: 'Pentagon - 5 vertices in a cycle',
    vertices: [
      { id: 'a', x: 200, y: 40, label: 'A' },
      { id: 'b', x: 310, y: 110, label: 'B' },
      { id: 'c', x: 270, y: 240, label: 'C' },
      { id: 'd', x: 130, y: 240, label: 'D' },
      { id: 'e', x: 90, y: 110, label: 'E' },
    ],
    edges: [
      { source: 'a', target: 'b' },
      { source: 'b', target: 'c' },
      { source: 'c', target: 'd' },
      { source: 'd', target: 'e' },
      { source: 'e', target: 'a' },
    ],
  },
  {
    name: 'Complete (K4)',
    description: 'Every vertex connected to every other',
    vertices: [
      { id: 'a', x: 120, y: 60, label: 'A' },
      { id: 'b', x: 280, y: 60, label: 'B' },
      { id: 'c', x: 280, y: 220, label: 'C' },
      { id: 'd', x: 120, y: 220, label: 'D' },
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
];

/**
 * Demo 2: Graph Terminology Explorer
 * Hover over vertices and edges to learn terminology
 */
export function GraphTerminologyExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [preset, setPreset] = useState<GraphPreset>(GRAPH_PRESETS[0]);
  const [hoveredVertex, setHoveredVertex] = useState<Vertex | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<Edge | null>(null);

  const canvasWidth = 400;
  const canvasHeight = 280;
  const vertexRadius = 22;

  // Get neighbors of a vertex
  const getNeighbors = useCallback(
    (vertexId: string): Vertex[] => {
      const neighborIds = preset.edges
        .filter((e) => e.source === vertexId || e.target === vertexId)
        .map((e) => (e.source === vertexId ? e.target : e.source));
      return preset.vertices.filter((v) => neighborIds.includes(v.id));
    },
    [preset]
  );

  // Get degree of a vertex
  const getDegree = useCallback(
    (vertexId: string): number => {
      return preset.edges.filter((e) => e.source === vertexId || e.target === vertexId).length;
    },
    [preset]
  );

  // Get incident edges of a vertex
  const getIncidentEdges = useCallback(
    (vertexId: string): Edge[] => {
      return preset.edges.filter((e) => e.source === vertexId || e.target === vertexId);
    },
    [preset]
  );

  // Find vertex at position
  const findVertexAt = useCallback(
    (x: number, y: number): Vertex | undefined => {
      return preset.vertices.find((v) => {
        const dx = v.x - x;
        const dy = v.y - y;
        return Math.sqrt(dx * dx + dy * dy) <= vertexRadius;
      });
    },
    [preset.vertices]
  );

  // Find edge near position
  const findEdgeAt = useCallback(
    (x: number, y: number): Edge | undefined => {
      for (const edge of preset.edges) {
        const source = preset.vertices.find((v) => v.id === edge.source);
        const target = preset.vertices.find((v) => v.id === edge.target);
        if (!source || !target) continue;

        // Calculate distance from point to line segment
        const A = x - source.x;
        const B = y - source.y;
        const C = target.x - source.x;
        const D = target.y - source.y;

        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        const param = lenSq !== 0 ? dot / lenSq : -1;

        let xx, yy;
        if (param < 0) {
          xx = source.x;
          yy = source.y;
        } else if (param > 1) {
          xx = target.x;
          yy = target.y;
        } else {
          xx = source.x + param * C;
          yy = source.y + param * D;
        }

        const dx = x - xx;
        const dy = y - yy;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 10) return edge;
      }
      return undefined;
    },
    [preset]
  );

  // Draw graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Get highlighted items based on hover
    const highlightedVertices = new Set<string>();
    const highlightedEdges = new Set<string>();

    if (hoveredVertex) {
      highlightedVertices.add(hoveredVertex.id);
      getNeighbors(hoveredVertex.id).forEach((v) => highlightedVertices.add(v.id));
      getIncidentEdges(hoveredVertex.id).forEach((e) =>
        highlightedEdges.add(`${e.source}-${e.target}`)
      );
    }

    if (hoveredEdge) {
      highlightedVertices.add(hoveredEdge.source);
      highlightedVertices.add(hoveredEdge.target);
      highlightedEdges.add(`${hoveredEdge.source}-${hoveredEdge.target}`);
    }

    // Draw edges
    preset.edges.forEach((edge) => {
      const source = preset.vertices.find((v) => v.id === edge.source);
      const target = preset.vertices.find((v) => v.id === edge.target);
      if (!source || !target) return;

      const isHighlighted = highlightedEdges.has(`${edge.source}-${edge.target}`);

      ctx.beginPath();
      ctx.moveTo(source.x, source.y);
      ctx.lineTo(target.x, target.y);
      ctx.strokeStyle = isHighlighted ? '#06B6D4' : '#0D9488';
      ctx.lineWidth = isHighlighted ? 4 : 3;
      ctx.stroke();
    });

    // Draw vertices
    preset.vertices.forEach((vertex) => {
      const isHighlighted = highlightedVertices.has(vertex.id);
      const isHovered = hoveredVertex?.id === vertex.id;

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);
      ctx.fillStyle = isHovered ? '#06B6D4' : isHighlighted ? '#14B8A6' : '#0F766E';
      ctx.fill();

      ctx.strokeStyle = isHovered ? '#0891B2' : isHighlighted ? '#0D9488' : '#115E59';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 16px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [preset, hoveredVertex, hoveredEdge, getNeighbors, getIncidentEdges]);

  // Handle mouse move
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const vertex = findVertexAt(x, y);
    if (vertex) {
      setHoveredVertex(vertex);
      setHoveredEdge(null);
    } else {
      const edge = findEdgeAt(x, y);
      setHoveredVertex(null);
      setHoveredEdge(edge || null);
    }
  };

  // Handle mouse leave
  const handleMouseLeave = () => {
    setHoveredVertex(null);
    setHoveredEdge(null);
  };

  return (
    <div>
      {/* Graph Preset Selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {GRAPH_PRESETS.map((p) => (
          <ToggleButton
            pressed={preset.name === p.name}
            onPressedChange={() => {
              setPreset(p);
              setHoveredVertex(null);
              setHoveredEdge(null);
            }}
            size="default"
            key={p.name}
          >
            {p.name}
          </ToggleButton>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Canvas */}
        <div className="flex justify-center">
          <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              className="cursor-pointer bg-card rounded"
              aria-label="Graph terminology explorer"
            />
          </div>
        </div>

        {/* Info Panel */}
        <div className="space-y-4">
          {/* Graph Info */}
          <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h4 className="font-semibold text-foreground mb-2">{preset.name}</h4>
            <p className="text-sm text-muted-foreground mb-2">{preset.description}</p>
            <div className="flex gap-4 text-sm">
              <span className="text-module">
                |V| = {preset.vertices.length}
              </span>
              <span className="text-cyan-600 dark:text-cyan-400">|E| = {preset.edges.length}</span>
            </div>
          </div>

          {/* Hover Info */}
          {hoveredVertex ? (
            <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
              <h4 className="font-semibold text-teal-900 dark:text-teal-200 mb-3">
                Vertex {hoveredVertex.label}
              </h4>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium text-teal-800 dark:text-teal-300">Degree: </span>
                  <span className="text-module">
                    {getDegree(hoveredVertex.id)}
                  </span>
                  <span className="text-teal-600 dark:text-teal-500 text-xs ml-1">
                    (number of edges)
                  </span>
                </div>
                <div>
                  <span className="font-medium text-teal-800 dark:text-teal-300">Neighbors: </span>
                  <span className="text-module">
                    {'{'}
                    {getNeighbors(hoveredVertex.id)
                      .map((v) => v.label)
                      .join(', ') || 'none'}
                    {'}'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-teal-800 dark:text-teal-300">
                    Incident edges:{' '}
                  </span>
                  <span className="text-module">
                    {getIncidentEdges(hoveredVertex.id).length}
                  </span>
                </div>
              </div>
            </div>
          ) : hoveredEdge ? (
            <div className="p-4 bg-cyan-50 dark:bg-cyan-900/30 rounded-lg border border-cyan-200 dark:border-cyan-800">
              <h4 className="font-semibold text-cyan-900 dark:text-cyan-200 mb-3">
                Edge ({preset.vertices.find((v) => v.id === hoveredEdge.source)?.label},{' '}
                {preset.vertices.find((v) => v.id === hoveredEdge.target)?.label})
              </h4>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium text-cyan-800 dark:text-cyan-300">Endpoints: </span>
                  <span className="text-cyan-700 dark:text-cyan-400">
                    {preset.vertices.find((v) => v.id === hoveredEdge.source)?.label} and{' '}
                    {preset.vertices.find((v) => v.id === hoveredEdge.target)?.label}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-cyan-800 dark:text-cyan-300">Type: </span>
                  <span className="text-cyan-700 dark:text-cyan-400">Undirected edge</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg text-center text-muted-foreground">
              Move your mouse over vertices and edges to see their properties and terminology.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
