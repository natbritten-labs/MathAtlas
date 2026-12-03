'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCcw, Play, Shuffle } from 'lucide-react';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
  component?: number;
}

interface Edge {
  source: string;
  target: string;
}

const COMPONENT_COLORS = [
  { fill: '#14B8A6', stroke: '#0D9488' }, // Teal
  { fill: '#F59E0B', stroke: '#D97706' }, // Amber
  { fill: '#8B5CF6', stroke: '#7C3AED' }, // Purple
  { fill: '#EC4899', stroke: '#DB2777' }, // Pink
  { fill: '#06B6D4', stroke: '#0891B2' }, // Cyan
];

/**
 * Demo 3: Connected Components
 * Visualize finding connected components with BFS
 */
export function ConnectedComponentsDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [vertices, setVertices] = useState<Vertex[]>([
    // Component 1 (triangle)
    { id: 'a', x: 80, y: 60, label: 'A' },
    { id: 'b', x: 160, y: 60, label: 'B' },
    { id: 'c', x: 120, y: 130, label: 'C' },
    // Component 2 (single edge)
    { id: 'd', x: 280, y: 80, label: 'D' },
    { id: 'e', x: 360, y: 80, label: 'E' },
    // Component 3 (isolated vertex)
    { id: 'f', x: 80, y: 220, label: 'F' },
    // Component 4 (small chain)
    { id: 'g', x: 220, y: 200, label: 'G' },
    { id: 'h', x: 290, y: 200, label: 'H' },
    { id: 'i', x: 360, y: 200, label: 'I' },
  ]);

  const [edges, setEdges] = useState<Edge[]>([
    { source: 'a', target: 'b' },
    { source: 'b', target: 'c' },
    { source: 'c', target: 'a' },
    { source: 'd', target: 'e' },
    { source: 'g', target: 'h' },
    { source: 'h', target: 'i' },
  ]);

  const [isAnimating, setIsAnimating] = useState(false);
  const [componentCount, setComponentCount] = useState<number | null>(null);
  const [selectedVertex, setSelectedVertex] = useState<string | null>(null);

  const canvasWidth = 440;
  const canvasHeight = 280;
  const vertexRadius = 20;

  // Get neighbors of a vertex
  const getNeighbors = useCallback(
    (vertexId: string): string[] => {
      return edges
        .filter((e) => e.source === vertexId || e.target === vertexId)
        .map((e) => (e.source === vertexId ? e.target : e.source));
    },
    [edges]
  );

  // Find connected components using BFS
  const findComponents = useCallback(() => {
    const visited = new Set<string>();
    const components: string[][] = [];

    for (const v of vertices) {
      if (!visited.has(v.id)) {
        // BFS from this vertex
        const component: string[] = [];
        const queue = [v.id];
        visited.add(v.id);

        while (queue.length > 0) {
          const current = queue.shift()!;
          component.push(current);

          for (const neighbor of getNeighbors(current)) {
            if (!visited.has(neighbor)) {
              visited.add(neighbor);
              queue.push(neighbor);
            }
          }
        }

        components.push(component);
      }
    }

    return components;
  }, [vertices, getNeighbors]);

  // Animate finding components
  const animateComponents = async () => {
    setIsAnimating(true);
    setComponentCount(null);

    // Reset all components
    setVertices((prev) => prev.map((v) => ({ ...v, component: undefined })));

    await new Promise((r) => setTimeout(r, 300));

    const components = findComponents();

    // Animate each component
    for (let i = 0; i < components.length; i++) {
      for (const vertexId of components[i]) {
        setVertices((prev) =>
          prev.map((v) => (v.id === vertexId ? { ...v, component: i } : v))
        );
        await new Promise((r) => setTimeout(r, 150));
      }
      await new Promise((r) => setTimeout(r, 200));
    }

    setComponentCount(components.length);
    setIsAnimating(false);
  };

  // Reset
  const handleReset = () => {
    setVertices((prev) => prev.map((v) => ({ ...v, component: undefined })));
    setComponentCount(null);
    setSelectedVertex(null);
  };

  // Shuffle graph (randomize connectivity)
  const shuffleGraph = () => {
    handleReset();

    // Create random edges
    const newEdges: Edge[] = [];
    const vertexIds = vertices.map((v) => v.id);

    // Add some random edges (not too many)
    const edgeCount = Math.floor(Math.random() * 5) + 3;
    for (let i = 0; i < edgeCount; i++) {
      const a = vertexIds[Math.floor(Math.random() * vertexIds.length)];
      const b = vertexIds[Math.floor(Math.random() * vertexIds.length)];
      if (
        a !== b &&
        !newEdges.some(
          (e) =>
            (e.source === a && e.target === b) || (e.source === b && e.target === a)
        )
      ) {
        newEdges.push({ source: a, target: b });
      }
    }

    setEdges(newEdges);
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

  // Toggle edge
  const toggleEdge = (source: string, target: string) => {
    handleReset();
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

      // Color edge based on component
      if (
        source.component !== undefined &&
        target.component !== undefined &&
        source.component === target.component
      ) {
        ctx.strokeStyle = COMPONENT_COLORS[source.component % COMPONENT_COLORS.length].stroke;
      } else {
        ctx.strokeStyle = '#94A3B8';
      }
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Draw vertices
    vertices.forEach((vertex) => {
      const isSelected = vertex.id === selectedVertex;

      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      if (vertex.component !== undefined) {
        ctx.fillStyle = COMPONENT_COLORS[vertex.component % COMPONENT_COLORS.length].fill;
        ctx.strokeStyle = COMPONENT_COLORS[vertex.component % COMPONENT_COLORS.length].stroke;
      } else if (isSelected) {
        ctx.fillStyle = '#06B6D4';
        ctx.strokeStyle = '#0891B2';
      } else {
        ctx.fillStyle = '#94A3B8';
        ctx.strokeStyle = '#64748B';
      }

      ctx.fill();
      ctx.lineWidth = 3;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 14px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [vertices, edges, selectedVertex]);

  // Handle canvas click
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isAnimating) return;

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

  return (
    <div>
      {/* Canvas */}
      <div className="mb-6">
        <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
          <canvas
            ref={canvasRef}
            width={canvasWidth}
            height={canvasHeight}
            onClick={handleCanvasClick}
            className="cursor-pointer bg-card rounded w-full"
            aria-label="Connected components visualization"
          />
        </div>
        <p className="text-xs text-center text-muted-foreground mt-2">
          Click two vertices to toggle an edge between them
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 justify-center mb-6">
        <button
          onClick={animateComponents}
          disabled={isAnimating}
          className="flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-primary/90 dark:bg-teal-500 dark:hover:bg-teal-600 disabled:opacity-50 text-white font-semibold rounded-lg transition-colors"
        >
          <Play className="w-5 h-5" />
          Find Components
        </button>
        <button
          onClick={shuffleGraph}
          disabled={isAnimating}
          className="flex items-center gap-2 px-4 py-3 bg-secondary hover:bg-secondary/80 disabled:opacity-50 rounded-lg transition-colors"
        >
          <Shuffle className="w-5 h-5" />
          Shuffle
        </button>
        <button
          onClick={handleReset}
          disabled={isAnimating}
          className="flex items-center gap-2 px-4 py-3 bg-secondary hover:bg-secondary/80 disabled:opacity-50 rounded-lg transition-colors"
        >
          <RotateCcw className="w-5 h-5" />
          Reset Colors
        </button>
      </div>

      {/* Result */}
      {componentCount !== null && (
        <div className="p-4 bg-green-50 dark:bg-green-900/30 rounded-lg border border-green-200 dark:border-green-800 mb-6 text-center">
          <div className="text-3xl font-bold text-green-600 dark:text-green-400">
            {componentCount}
          </div>
          <div className="text-green-700 dark:text-green-300">
            Connected Component{componentCount !== 1 ? 's' : ''} Found
          </div>
        </div>
      )}

      {/* Color Legend */}
      <div className="flex flex-wrap gap-3 justify-center mb-6">
        {COMPONENT_COLORS.slice(0, Math.min(componentCount || 0, 5)).map((color, i) => (
          <div key={i} className="flex items-center gap-2">
            <div
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: color.fill }}
            />
            <span className="text-sm text-muted-foreground">
              Component {i + 1}
            </span>
          </div>
        ))}
      </div>

    </div>
  );
}
