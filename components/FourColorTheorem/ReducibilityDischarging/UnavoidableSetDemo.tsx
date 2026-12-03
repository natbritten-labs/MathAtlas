'use client';

import React, { useState, useMemo } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface GraphVertex {
  x: number;
  y: number;
}

interface GraphEdge {
  from: number;
  to: number;
}

interface PresetGraph {
  name: string;
  vertices: GraphVertex[];
  edges: GraphEdge[];
}

interface FoundConfig {
  type: number;
  name: string;
  description: string;
  highlightVertices: number[];
  highlightEdges: number[];
}

const UNAVOIDABLE_SET = [
  { id: 1, name: 'Vertex of degree 4 or less', short: 'deg ≤ 4' },
  { id: 2, name: 'Two adjacent degree-5 vertices', short: 'adj deg-5' },
  { id: 3, name: 'Degree-5 vertex adjacent to degree-6', short: 'deg-5 adj deg-6' },
  { id: 4, name: 'Degree-5 vertex with specific neighborhood', short: 'deg-5 pattern' },
];

const PRESET_GRAPHS: PresetGraph[] = [
  {
    name: 'Small planar graph with a degree-4 vertex',
    vertices: [
      { x: 250, y: 50 },
      { x: 400, y: 120 },
      { x: 420, y: 270 },
      { x: 250, y: 330 },
      { x: 80, y: 270 },
      { x: 60, y: 120 },
      { x: 250, y: 180 },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 4 },
      { from: 4, to: 5 },
      { from: 5, to: 0 },
      { from: 6, to: 0 },
      { from: 6, to: 1 },
      { from: 6, to: 3 },
      { from: 6, to: 5 },
    ],
  },
  {
    name: 'Graph with two adjacent degree-5 vertices',
    vertices: [
      { x: 180, y: 180 },
      { x: 320, y: 180 },
      { x: 250, y: 50 },
      { x: 420, y: 100 },
      { x: 420, y: 270 },
      { x: 250, y: 320 },
      { x: 80, y: 270 },
      { x: 80, y: 100 },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 5 },
      { from: 0, to: 6 },
      { from: 0, to: 7 },
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 1, to: 4 },
      { from: 1, to: 5 },
      { from: 2, to: 3 },
      { from: 2, to: 7 },
      { from: 3, to: 4 },
      { from: 4, to: 5 },
      { from: 5, to: 6 },
      { from: 6, to: 7 },
    ],
  },
  {
    name: 'Graph with degree-5 adjacent to degree-6',
    vertices: [
      { x: 250, y: 40 },
      { x: 400, y: 100 },
      { x: 430, y: 240 },
      { x: 310, y: 330 },
      { x: 150, y: 330 },
      { x: 70, y: 240 },
      { x: 100, y: 100 },
      { x: 250, y: 150 },
      { x: 310, y: 230 },
      { x: 190, y: 230 },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 4 },
      { from: 4, to: 5 },
      { from: 5, to: 6 },
      { from: 6, to: 0 },
      { from: 7, to: 0 },
      { from: 7, to: 1 },
      { from: 7, to: 8 },
      { from: 7, to: 9 },
      { from: 7, to: 6 },
      { from: 8, to: 1 },
      { from: 8, to: 2 },
      { from: 8, to: 3 },
      { from: 8, to: 9 },
      { from: 8, to: 7 },
      { from: 9, to: 4 },
      { from: 9, to: 5 },
      { from: 9, to: 6 },
    ],
  },
  {
    name: 'Octahedron -- all vertices degree 4',
    vertices: [
      { x: 250, y: 40 },
      { x: 430, y: 180 },
      { x: 250, y: 330 },
      { x: 70, y: 180 },
      { x: 180, y: 180 },
      { x: 320, y: 180 },
    ],
    edges: [
      { from: 0, to: 4 },
      { from: 0, to: 5 },
      { from: 0, to: 1 },
      { from: 0, to: 3 },
      { from: 2, to: 4 },
      { from: 2, to: 5 },
      { from: 2, to: 1 },
      { from: 2, to: 3 },
      { from: 1, to: 5 },
      { from: 3, to: 4 },
      { from: 4, to: 5 },
      { from: 1, to: 3 },
    ],
  },
  {
    name: 'Graph with a degree-3 vertex',
    vertices: [
      { x: 250, y: 50 },
      { x: 420, y: 140 },
      { x: 380, y: 310 },
      { x: 120, y: 310 },
      { x: 80, y: 140 },
      { x: 250, y: 200 },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 4 },
      { from: 4, to: 0 },
      { from: 5, to: 0 },
      { from: 5, to: 2 },
      { from: 5, to: 4 },
    ],
  },
  {
    name: 'Icosahedron-like with degree-5 neighborhood pattern',
    vertices: [
      { x: 250, y: 40 },
      { x: 390, y: 100 },
      { x: 430, y: 240 },
      { x: 310, y: 330 },
      { x: 150, y: 330 },
      { x: 70, y: 240 },
      { x: 110, y: 100 },
      { x: 250, y: 120 },
      { x: 340, y: 200 },
      { x: 280, y: 280 },
      { x: 160, y: 200 },
      { x: 220, y: 280 },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 4 },
      { from: 4, to: 5 },
      { from: 5, to: 6 },
      { from: 6, to: 0 },
      { from: 7, to: 0 },
      { from: 7, to: 1 },
      { from: 7, to: 8 },
      { from: 7, to: 10 },
      { from: 7, to: 6 },
      { from: 8, to: 1 },
      { from: 8, to: 2 },
      { from: 8, to: 3 },
      { from: 8, to: 9 },
      { from: 9, to: 3 },
      { from: 9, to: 11 },
      { from: 9, to: 8 },
      { from: 10, to: 5 },
      { from: 10, to: 6 },
      { from: 10, to: 11 },
      { from: 11, to: 4 },
      { from: 11, to: 5 },
      { from: 11, to: 10 },
      { from: 9, to: 10 },
    ],
  },
];

function computeDegrees(vertexCount: number, edges: GraphEdge[]): number[] {
  const degrees = new Array(vertexCount).fill(0);
  for (const edge of edges) {
    degrees[edge.from]++;
    degrees[edge.to]++;
  }
  return degrees;
}

function buildAdjacency(vertexCount: number, edges: GraphEdge[]): number[][] {
  const adj: number[][] = Array.from({ length: vertexCount }, () => []);
  for (const edge of edges) {
    adj[edge.from].push(edge.to);
    adj[edge.to].push(edge.from);
  }
  return adj;
}

function findConfiguration(
  vertices: GraphVertex[],
  edges: GraphEdge[]
): FoundConfig {
  const n = vertices.length;
  const degrees = computeDegrees(n, edges);
  const adj = buildAdjacency(n, edges);

  // Check 1: vertex of degree <= 4
  for (let v = 0; v < n; v++) {
    if (degrees[v] <= 4) {
      const neighbors = adj[v];
      const highlightEdges: number[] = [];
      for (let ei = 0; ei < edges.length; ei++) {
        if (edges[ei].from === v || edges[ei].to === v) {
          highlightEdges.push(ei);
        }
      }
      return {
        type: 1,
        name: 'Vertex of degree 4 or less',
        description: `Vertex ${v} has degree ${degrees[v]}. Any planar graph must contain a vertex of degree at most 5 -- and here we found one with degree ${degrees[v]} or less, which is even more constrained.`,
        highlightVertices: [v, ...neighbors],
        highlightEdges,
      };
    }
  }

  // Check 2: two adjacent degree-5 vertices
  for (let ei = 0; ei < edges.length; ei++) {
    const { from, to } = edges[ei];
    if (degrees[from] === 5 && degrees[to] === 5) {
      const highlightVerts = new Set([from, to]);
      const highlightEdgeSet = new Set([ei]);
      for (let i = 0; i < edges.length; i++) {
        if (edges[i].from === from || edges[i].to === from || edges[i].from === to || edges[i].to === to) {
          highlightEdgeSet.add(i);
          highlightVerts.add(edges[i].from);
          highlightVerts.add(edges[i].to);
        }
      }
      return {
        type: 2,
        name: 'Two adjacent degree-5 vertices',
        description: `Vertices ${from} and ${to} both have degree 5 and are adjacent. This is one of the configurations in the unavoidable set that must appear in every planar graph when no vertex has degree 4 or less.`,
        highlightVertices: Array.from(highlightVerts),
        highlightEdges: Array.from(highlightEdgeSet),
      };
    }
  }

  // Check 3: degree-5 vertex adjacent to degree-6
  for (let ei = 0; ei < edges.length; ei++) {
    const { from, to } = edges[ei];
    let deg5 = -1;
    let deg6 = -1;
    if (degrees[from] === 5 && degrees[to] === 6) {
      deg5 = from;
      deg6 = to;
    } else if (degrees[from] === 6 && degrees[to] === 5) {
      deg5 = to;
      deg6 = from;
    }
    if (deg5 >= 0 && deg6 >= 0) {
      const highlightVerts = new Set([deg5, deg6]);
      const highlightEdgeSet = new Set([ei]);
      for (let i = 0; i < edges.length; i++) {
        if (edges[i].from === deg5 || edges[i].to === deg5 || edges[i].from === deg6 || edges[i].to === deg6) {
          highlightEdgeSet.add(i);
          highlightVerts.add(edges[i].from);
          highlightVerts.add(edges[i].to);
        }
      }
      return {
        type: 3,
        name: 'Degree-5 vertex adjacent to degree-6',
        description: `Vertex ${deg5} (degree 5) is adjacent to vertex ${deg6} (degree 6). This configuration appears in the unavoidable set used in the four color theorem proof.`,
        highlightVertices: Array.from(highlightVerts),
        highlightEdges: Array.from(highlightEdgeSet),
      };
    }
  }

  // Check 4: degree-5 vertex with specific neighborhood pattern (all neighbors have degree <= 6)
  for (let v = 0; v < n; v++) {
    if (degrees[v] === 5) {
      const neighbors = adj[v];
      const allLowDegree = neighbors.every((nb) => degrees[nb] <= 6);
      if (allLowDegree) {
        const highlightVerts = new Set([v, ...neighbors]);
        const highlightEdgeSet = new Set<number>();
        for (let i = 0; i < edges.length; i++) {
          if (edges[i].from === v || edges[i].to === v) {
            highlightEdgeSet.add(i);
          }
        }
        return {
          type: 4,
          name: 'Degree-5 vertex with low-degree neighborhood',
          description: `Vertex ${v} has degree 5 and all its neighbors have degree at most 6. This neighborhood pattern is part of the unavoidable set -- such a vertex is always present.`,
          highlightVertices: Array.from(highlightVerts),
          highlightEdges: Array.from(highlightEdgeSet),
        };
      }
    }
  }

  // Fallback: should not happen for planar graphs, but just in case
  return {
    type: 0,
    name: 'No standard configuration detected',
    description:
      'This graph may not be planar, or it does not match the simple unavoidable set patterns. Every planar graph must contain one of these configurations.',
    highlightVertices: [],
    highlightEdges: [],
  };
}

const HIGHLIGHT_COLOR = '#3b82f6';
const HIGHLIGHT_EDGE_COLOR = '#60a5fa';

export function UnavoidableSetDemo() {
  const [graphIndex, setGraphIndex] = useState(0);

  const graph = PRESET_GRAPHS[graphIndex];
  const degrees = useMemo(
    () => computeDegrees(graph.vertices.length, graph.edges),
    [graph]
  );
  const found = useMemo(
    () => findConfiguration(graph.vertices, graph.edges),
    [graph]
  );

  const handleNextGraph = () => {
    setGraphIndex((prev) => (prev + 1) % PRESET_GRAPHS.length);
  };

  const highlightVertexSet = new Set(found.highlightVertices);
  const highlightEdgeSet = new Set(found.highlightEdges);

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Unavoidable set legend */}
      <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
        <h4 className="text-sm font-semibold text-foreground/80 mb-2">
          Unavoidable Set of Configurations
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {UNAVOIDABLE_SET.map((config) => (
            <div
              key={config.id}
              className={`text-sm px-3 py-1.5 rounded-lg transition-colors ${
                found.type === config.id
                  ? 'bg-primary/10 text-blue-800 dark:text-blue-300 font-semibold'
                  : 'text-muted-foreground'
              }`}
            >
              {config.id}. {config.name}
              {found.type === config.id && ' -- FOUND'}
            </div>
          ))}
        </div>
      </div>

      {/* Graph name and controls */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-foreground">
            {graph.name}
          </h3>
          <p className="text-xs text-muted-foreground">
            Graph {graphIndex + 1} of {PRESET_GRAPHS.length}
          </p>
        </div>
        <ActionButton primary size="default" onClick={handleNextGraph}>
          Try Another Graph
        </ActionButton>
      </div>

      {/* Found configuration */}
      <div className="mb-4 p-3 bg-primary/10 border border-primary/30 rounded-lg">
        <p className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-1">
          Found: {found.name}
        </p>
        <p className="text-sm text-foreground/80">
          {found.description}
        </p>
      </div>

      {/* SVG Graph */}
      <div className="w-full overflow-hidden rounded-lg border border-border">
        <svg viewBox="0 0 500 370" className="w-full h-auto bg-card">
          {/* Edges */}
          {graph.edges.map((edge, idx) => {
            const isHighlighted = highlightEdgeSet.has(idx);
            return (
              <line
                key={`edge-${idx}`}
                x1={graph.vertices[edge.from].x}
                y1={graph.vertices[edge.from].y}
                x2={graph.vertices[edge.to].x}
                y2={graph.vertices[edge.to].y}
                stroke={isHighlighted ? HIGHLIGHT_EDGE_COLOR : '#d1d5db'}
                strokeWidth={isHighlighted ? 3 : 1.5}
                className={isHighlighted ? '' : 'dark:stroke-gray-600'}
              />
            );
          })}

          {/* Vertices */}
          {graph.vertices.map((vertex, idx) => {
            const isHighlighted = highlightVertexSet.has(idx);
            return (
              <g key={`vertex-${idx}`}>
                {/* Highlight glow */}
                {isHighlighted && (
                  <circle
                    cx={vertex.x}
                    cy={vertex.y}
                    r={24}
                    fill={HIGHLIGHT_COLOR}
                    opacity={0.2}
                  />
                )}
                <circle
                  cx={vertex.x}
                  cy={vertex.y}
                  r={18}
                  fill={isHighlighted ? HIGHLIGHT_COLOR : '#6b7280'}
                  stroke={isHighlighted ? '#1d4ed8' : '#374151'}
                  strokeWidth={2}
                />
                <text
                  x={vertex.x}
                  y={vertex.y - 3}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-[10px] font-bold pointer-events-none select-none"
                  fill="white"
                >
                  {idx}
                </text>
                <text
                  x={vertex.x}
                  y={vertex.y + 8}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-[8px] pointer-events-none select-none"
                  fill="rgba(255,255,255,0.7)"
                >
                  d={degrees[idx]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Every planar graph must contain at least one of these configurations. The highlighted
        vertices and edges show the detected configuration. Click &quot;Try Another Graph&quot;
        to see different examples -- in each one, at least one configuration from the
        unavoidable set is always present.
      </p>
    </div>
  );
}
