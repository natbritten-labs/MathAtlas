'use client';

import React, { useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Vertex {
  x: number;
  y: number;
  label: string;
}

interface Edge {
  from: number;
  to: number;
}

const INITIAL_VERTICES: Vertex[] = [
  { x: 250, y: 40, label: '1' },
  { x: 400, y: 100, label: '2' },
  { x: 430, y: 240, label: '3' },
  { x: 310, y: 320, label: '4' },
  { x: 160, y: 320, label: '5' },
  { x: 70, y: 240, label: '6' },
  { x: 100, y: 100, label: '7' },
];

export function MaxEdgeBoundDemo() {
  const [edges, setEdges] = useState<Edge[]>([]);
  const [selectedVertex, setSelectedVertex] = useState<number | null>(null);
  const [triangleFree, setTriangleFree] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);

  const vertices = INITIAL_VERTICES;
  const V = vertices.length;
  const E = edges.length;
  const maxEdges = triangleFree ? 2 * V - 4 : 3 * V - 6;
  const remaining = maxEdges - E;

  const hasEdge = useCallback(
    (a: number, b: number) => {
      return edges.some(
        (e) =>
          (e.from === a && e.to === b) || (e.from === b && e.to === a)
      );
    },
    [edges]
  );

  const wouldCreateTriangle = useCallback(
    (a: number, b: number) => {
      for (let c = 0; c < V; c++) {
        if (c === a || c === b) continue;
        if (hasEdge(a, c) && hasEdge(b, c)) {
          return true;
        }
      }
      return false;
    },
    [V, hasEdge]
  );

  const handleVertexClick = (idx: number) => {
    setWarning(null);

    if (selectedVertex === null) {
      setSelectedVertex(idx);
      return;
    }

    if (selectedVertex === idx) {
      setSelectedVertex(null);
      return;
    }

    const a = selectedVertex;
    const b = idx;
    setSelectedVertex(null);

    if (hasEdge(a, b)) {
      setWarning('That edge already exists.');
      return;
    }

    if (triangleFree && wouldCreateTriangle(a, b)) {
      setWarning(
        'Cannot add this edge -- it would create a triangle in triangle-free mode.'
      );
      return;
    }

    if (E + 1 > maxEdges) {
      setWarning(
        `Cannot add edge: would exceed the planarity bound of ${maxEdges} edges (${triangleFree ? '2V - 4' : '3V - 6'}).`
      );
      return;
    }

    setEdges((prev) => [...prev, { from: a, to: b }]);
  };

  const handleReset = () => {
    setEdges([]);
    setSelectedVertex(null);
    setWarning(null);
  };

  const handleToggleTriangleFree = () => {
    setTriangleFree((prev) => !prev);
    setEdges([]);
    setSelectedVertex(null);
    setWarning(null);
  };

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Controls */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <ToggleButton
          pressed={triangleFree}
          onPressedChange={() => handleToggleTriangleFree()}
          size="default"
        >
          {triangleFree ? 'Triangle-Free: ON' : 'Triangle-Free: OFF'}
        </ToggleButton>
        <span className="text-sm text-muted-foreground">
          Bound: {triangleFree ? '2V - 4' : '3V - 6'}
        </span>
        <ActionButton onClick={handleReset} size="default" className="ml-auto">
          Reset
        </ActionButton>
      </div>

      {/* Counters */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="text-2xl font-bold text-module">
            {E}
          </div>
          <div className="text-xs text-muted-foreground">
            Current Edges (E)
          </div>
        </div>
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div className="text-2xl font-bold text-module">
            {maxEdges}
          </div>
          <div className="text-xs text-muted-foreground">
            Max Edges ({triangleFree ? '2V-4' : '3V-6'})
          </div>
        </div>
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
          <div
            className={`text-2xl font-bold ${
              remaining <= 2
                ? 'text-red-600 dark:text-red-400'
                : remaining <= 5
                  ? 'text-yellow-600 dark:text-yellow-400'
                  : 'text-green-600 dark:text-green-400'
            }`}
          >
            {remaining}
          </div>
          <div className="text-xs text-muted-foreground">
            Remaining Capacity
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-4">
        <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              remaining <= 2
                ? 'bg-red-500'
                : remaining <= 5
                  ? 'bg-yellow-500'
                  : 'bg-blue-500'
            }`}
            style={{ width: `${Math.min(100, (E / maxEdges) * 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
          <span>0 edges</span>
          <span>{maxEdges} edges (limit)</span>
        </div>
      </div>

      {/* Warning */}
      {warning && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/30 border border-red-300 dark:border-red-700 rounded-lg text-red-800 dark:text-red-200 text-sm">
          {warning}
        </div>
      )}

      {/* SVG Graph */}
      <div className="w-full overflow-hidden rounded-lg border border-border">
        <svg viewBox="0 0 500 360" className="w-full h-auto bg-card">
          {/* Edges */}
          {edges.map((edge, idx) => (
            <line
              key={`edge-${idx}`}
              x1={vertices[edge.from].x}
              y1={vertices[edge.from].y}
              x2={vertices[edge.to].x}
              y2={vertices[edge.to].y}
              stroke="#6b7280"
              strokeWidth={2}
              className="dark:stroke-gray-400"
            />
          ))}

          {/* Vertices */}
          {vertices.map((v, idx) => (
            <g
              key={`vertex-${idx}`}
              onClick={() => handleVertexClick(idx)}
              className="cursor-pointer"
            >
              <circle
                cx={v.x}
                cy={v.y}
                r={18}
                fill={selectedVertex === idx ? '#1d4ed8' : '#3b82f6'}
                stroke={selectedVertex === idx ? '#1e40af' : '#1d4ed8'}
                strokeWidth={selectedVertex === idx ? 3 : 2}
              />
              <text
                x={v.x}
                y={v.y}
                textAnchor="middle"
                dominantBaseline="central"
                className="text-sm font-bold pointer-events-none select-none"
                fill="white"
              >
                {v.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Click a vertex to select it, then click another vertex to add an edge
        between them. Watch the edge count approach the maximum allowed for a
        planar graph. Toggle triangle-free mode to see the stricter bound of 2V - 4.
      </p>
    </div>
  );
}
