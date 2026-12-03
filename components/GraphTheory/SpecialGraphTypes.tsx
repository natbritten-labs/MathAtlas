'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Vertex {
  id: string;
  x: number;
  y: number;
  label: string;
  group?: 'left' | 'right'; // For bipartite
}

interface Edge {
  source: string;
  target: string;
}

interface GraphType {
  name: string;
  notation: string;
  description: string;
  vertices: Vertex[];
  edges: Edge[];
  properties: {
    vertexCount: number;
    edgeCount: number;
    edgeFormula: string;
    isRegular: boolean;
    regularDegree?: number;
  };
}

const generateCompleteGraph = (n: number, cx: number, cy: number, r: number): GraphType => {
  const vertices: Vertex[] = [];
  const edges: Edge[] = [];

  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    vertices.push({
      id: `v${i}`,
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      label: String(i + 1),
    });
  }

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      edges.push({ source: `v${i}`, target: `v${j}` });
    }
  }

  return {
    name: 'Complete Graph',
    notation: `K${n}`,
    description: 'Every vertex is connected to every other vertex',
    vertices,
    edges,
    properties: {
      vertexCount: n,
      edgeCount: (n * (n - 1)) / 2,
      edgeFormula: 'n(n-1)/2',
      isRegular: true,
      regularDegree: n - 1,
    },
  };
};

const generateCycleGraph = (n: number, cx: number, cy: number, r: number): GraphType => {
  const vertices: Vertex[] = [];
  const edges: Edge[] = [];

  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    vertices.push({
      id: `v${i}`,
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      label: String(i + 1),
    });
  }

  for (let i = 0; i < n; i++) {
    edges.push({ source: `v${i}`, target: `v${(i + 1) % n}` });
  }

  return {
    name: 'Cycle Graph',
    notation: `C${n}`,
    description: 'Vertices arranged in a ring, each connected to its neighbors',
    vertices,
    edges,
    properties: {
      vertexCount: n,
      edgeCount: n,
      edgeFormula: 'n',
      isRegular: true,
      regularDegree: 2,
    },
  };
};

const generatePathGraph = (n: number, cx: number, cy: number, width: number): GraphType => {
  const vertices: Vertex[] = [];
  const edges: Edge[] = [];
  const startX = cx - width / 2;
  const spacing = width / (n - 1);

  for (let i = 0; i < n; i++) {
    vertices.push({
      id: `v${i}`,
      x: startX + i * spacing,
      y: cy,
      label: String(i + 1),
    });
  }

  for (let i = 0; i < n - 1; i++) {
    edges.push({ source: `v${i}`, target: `v${i + 1}` });
  }

  return {
    name: 'Path Graph',
    notation: `P${n}`,
    description: 'Vertices connected in a straight line',
    vertices,
    edges,
    properties: {
      vertexCount: n,
      edgeCount: n - 1,
      edgeFormula: 'n-1',
      isRegular: false,
    },
  };
};

const generateStarGraph = (n: number, cx: number, cy: number, r: number): GraphType => {
  const vertices: Vertex[] = [{ id: 'center', x: cx, y: cy, label: 'C' }];
  const edges: Edge[] = [];

  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i) / n - Math.PI / 2;
    vertices.push({
      id: `v${i}`,
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      label: String(i + 1),
    });
    edges.push({ source: 'center', target: `v${i}` });
  }

  return {
    name: 'Star Graph',
    notation: `S${n}`,
    description: 'One central vertex connected to all others',
    vertices,
    edges,
    properties: {
      vertexCount: n + 1,
      edgeCount: n,
      edgeFormula: 'n',
      isRegular: false,
    },
  };
};

const generateBipartiteGraph = (cx: number, cy: number): GraphType => {
  const leftX = cx - 80;
  const rightX = cx + 80;
  const vertices: Vertex[] = [
    { id: 'l1', x: leftX, y: cy - 60, label: 'A', group: 'left' },
    { id: 'l2', x: leftX, y: cy, label: 'B', group: 'left' },
    { id: 'l3', x: leftX, y: cy + 60, label: 'C', group: 'left' },
    { id: 'r1', x: rightX, y: cy - 40, label: '1', group: 'right' },
    { id: 'r2', x: rightX, y: cy + 40, label: '2', group: 'right' },
  ];

  const edges: Edge[] = [
    { source: 'l1', target: 'r1' },
    { source: 'l1', target: 'r2' },
    { source: 'l2', target: 'r1' },
    { source: 'l3', target: 'r2' },
  ];

  return {
    name: 'Bipartite Graph',
    notation: 'K3,2 subset',
    description: 'Vertices split into two groups; edges only between groups',
    vertices,
    edges,
    properties: {
      vertexCount: 5,
      edgeCount: 4,
      edgeFormula: 'varies',
      isRegular: false,
    },
  };
};

/**
 * Demo 4: Special Graph Types
 * Gallery of important graph families
 */
export function SpecialGraphTypes() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [graphTypes] = useState<GraphType[]>([
    generateCompleteGraph(5, 200, 120, 80),
    generateCycleGraph(6, 200, 120, 80),
    generatePathGraph(5, 200, 120, 280),
    generateStarGraph(5, 200, 120, 80),
    generateBipartiteGraph(200, 120),
  ]);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const currentGraph = graphTypes[selectedIndex];

  const canvasWidth = 400;
  const canvasHeight = 240;
  const vertexRadius = 18;

  // Draw current graph
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    const { vertices, edges } = currentGraph;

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

    // Draw vertices
    vertices.forEach((vertex) => {
      ctx.beginPath();
      ctx.arc(vertex.x, vertex.y, vertexRadius, 0, Math.PI * 2);

      // Color based on group for bipartite
      if (vertex.group === 'left') {
        ctx.fillStyle = '#8B5CF6';
      } else if (vertex.group === 'right') {
        ctx.fillStyle = '#F59E0B';
      } else if (vertex.id === 'center') {
        ctx.fillStyle = '#EC4899';
      } else {
        ctx.fillStyle = '#14B8A6';
      }
      ctx.fill();

      ctx.strokeStyle = '#0D9488';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(vertex.label, vertex.x, vertex.y);
    });
  }, [currentGraph]);

  return (
    <div>
      {/* Graph Type Selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {graphTypes.map((graph, index) => (
          <ToggleButton
            pressed={selectedIndex === index}
            onPressedChange={() => setSelectedIndex(index)}
            size="default"
            key={graph.name}
          >
            {graph.notation}
          </ToggleButton>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Canvas */}
        <div>
          <div className="bg-gradient-to-br from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg p-3 border-2 border-primary/30">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              className="bg-card rounded w-full"
              aria-label={`${currentGraph.name} visualization`}
            />
          </div>
        </div>

        {/* Info Panel */}
        <div className="space-y-4">
          {/* Name and Description */}
          <div className="p-4 bg-primary/10 rounded-lg border border-primary/30">
            <h4 className="text-xl font-bold text-teal-900 dark:text-teal-200 mb-1">
              {currentGraph.name}
            </h4>
            <div className="text-2xl font-mono text-module mb-2">
              {currentGraph.notation}
            </div>
            <p className="text-sm text-teal-800 dark:text-teal-300">
              {currentGraph.description}
            </p>
          </div>

          {/* Properties */}
          <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h4 className="font-semibold text-foreground mb-3">Properties</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Vertices (|V|)</span>
                <span className="font-mono font-bold text-foreground">
                  {currentGraph.properties.vertexCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Edges (|E|)</span>
                <span className="font-mono font-bold text-foreground">
                  {currentGraph.properties.edgeCount}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Edge Formula</span>
                <span className="font-mono text-foreground">
                  {currentGraph.properties.edgeFormula}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Regular?</span>
                <span
                  className={`font-semibold ${
                    currentGraph.properties.isRegular
                      ? 'text-green-600 dark:text-green-400'
                      : 'text-muted-foreground'
                  }`}
                >
                  {currentGraph.properties.isRegular
                    ? `Yes (${currentGraph.properties.regularDegree}-regular)`
                    : 'No'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
