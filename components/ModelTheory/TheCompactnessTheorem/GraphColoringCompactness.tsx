'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Vertex {
  id: number;
  x: number;
  y: number;
  color: number;
}

interface Edge {
  from: number;
  to: number;
}

const COLORS = ['#10b981', '#f59e0b', '#6366f1', '#ef4444'];
const COLOR_NAMES = ['Green', 'Amber', 'Indigo', 'Red'];

function canColor(vertices: Vertex[], edges: Edge[], k: number): number[] | null {
  const n = vertices.length;
  if (n === 0) return [];
  const assignment = new Array(n).fill(-1);

  function backtrack(idx: number): boolean {
    if (idx === n) return true;
    for (let c = 0; c < k; c++) {
      let valid = true;
      for (const edge of edges) {
        if (edge.from === vertices[idx].id && assignment[vertices.findIndex((v) => v.id === edge.to)] === c) {
          valid = false;
          break;
        }
        if (edge.to === vertices[idx].id && assignment[vertices.findIndex((v) => v.id === edge.from)] === c) {
          valid = false;
          break;
        }
      }
      if (valid) {
        assignment[idx] = c;
        if (backtrack(idx + 1)) return true;
        assignment[idx] = -1;
      }
    }
    return false;
  }

  return backtrack(0) ? assignment : null;
}

export function GraphColoringCompactness() {
  const [vertices, setVertices] = useState<Vertex[]>([
    { id: 0, x: 150, y: 80, color: -1 },
    { id: 1, x: 80, y: 200, color: -1 },
    { id: 2, x: 220, y: 200, color: -1 },
  ]);
  const [edges, setEdges] = useState<Edge[]>([
    { from: 0, to: 1 },
    { from: 1, to: 2 },
    { from: 0, to: 2 },
  ]);
  const [k, setK] = useState(3);
  const [selectedVertex, setSelectedVertex] = useState<number | null>(null);
  const [nextId, setNextId] = useState(3);
  const [showColoring, setShowColoring] = useState(false);

  const handleReset = () => {
    setVertices([
      { id: 0, x: 150, y: 80, color: -1 },
      { id: 1, x: 80, y: 200, color: -1 },
      { id: 2, x: 220, y: 200, color: -1 },
    ]);
    setEdges([
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 0, to: 2 },
    ]);
    setK(3);
    setSelectedVertex(null);
    setNextId(3);
    setShowColoring(false);
  };

  const addVertex = () => {
    const angle = Math.random() * 2 * Math.PI;
    const r = 60 + Math.random() * 60;
    const cx = 150, cy = 150;
    const x = Math.max(20, Math.min(280, cx + r * Math.cos(angle)));
    const y = Math.max(20, Math.min(280, cy + r * Math.sin(angle)));
    setVertices((prev) => [...prev, { id: nextId, x, y, color: -1 }]);
    setNextId((n) => n + 1);
    setShowColoring(false);
  };

  const handleVertexClick = (id: number) => {
    if (selectedVertex === null) {
      setSelectedVertex(id);
    } else if (selectedVertex === id) {
      setSelectedVertex(null);
    } else {
      const exists = edges.some(
        (e) => (e.from === selectedVertex && e.to === id) || (e.from === id && e.to === selectedVertex)
      );
      if (!exists) {
        setEdges((prev) => [...prev, { from: selectedVertex, to: id }]);
        setShowColoring(false);
      }
      setSelectedVertex(null);
    }
  };

  const colorGraph = () => {
    const coloring = canColor(vertices, edges, k);
    if (coloring) {
      setVertices((prev) =>
        prev.map((v, i) => ({ ...v, color: coloring[i] }))
      );
      setShowColoring(true);
    } else {
      setShowColoring(false);
      setVertices((prev) => prev.map((v) => ({ ...v, color: -1 })));
    }
  };

  const coloring = canColor(vertices, edges, k);
  const isColorable = coloring !== null;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Graph Coloring via Compactness
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        Build a graph and choose k colors. If every finite subgraph is k-colorable, compactness
        guarantees the entire (even infinite) graph is k-colorable. Click a vertex to select it,
        then click another to add an edge.
      </p>

      {/* Controls */}
      <div className="flex flex-wrap gap-3 mb-4">
        <ActionButton primary size="default" onClick={addVertex}>
          Add Vertex
        </ActionButton>
        <ActionButton primary size="default" onClick={colorGraph}>
          Color Graph
        </ActionButton>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-muted-foreground">
            Colors (k):
          </label>
          {[2, 3, 4].map((n) => (
            <button
              key={n}
              onClick={() => { setK(n); setShowColoring(false); }}
              className={`w-8 h-8 rounded-lg text-sm font-semibold transition-all ${
                k === n
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'bg-secondary text-foreground/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/30'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      {/* Graph canvas */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-2 mb-4">
        <svg width="300" height="300" viewBox="0 0 300 300" className="w-full max-w-[300px] mx-auto">
          {/* Edges */}
          {edges.map((e, i) => {
            const fromV = vertices.find((v) => v.id === e.from);
            const toV = vertices.find((v) => v.id === e.to);
            if (!fromV || !toV) return null;
            return (
              <line
                key={i}
                x1={fromV.x}
                y1={fromV.y}
                x2={toV.x}
                y2={toV.y}
                stroke="currentColor"
                className="text-muted-foreground"
                strokeWidth="2"
              />
            );
          })}
          {/* Vertices */}
          {vertices.map((v) => (
            <g key={v.id} onClick={() => handleVertexClick(v.id)} className="cursor-pointer">
              <circle
                cx={v.x}
                cy={v.y}
                r="16"
                fill={showColoring && v.color >= 0 ? COLORS[v.color] : '#e5e7eb'}
                stroke={selectedVertex === v.id ? '#10b981' : '#9ca3af'}
                strokeWidth={selectedVertex === v.id ? 3 : 1.5}
                className="transition-all"
              />
              <text
                x={v.x}
                y={v.y + 4}
                textAnchor="middle"
                className="text-xs font-bold fill-gray-700 dark:fill-gray-200 select-none"
              >
                {v.id}
              </text>
            </g>
          ))}
        </svg>
      </div>

      {/* Status */}
      <div className="flex flex-wrap gap-2 mb-4">
        <span className="text-sm text-muted-foreground">
          {vertices.length} vertices, {edges.length} edges
        </span>
        <span className={`text-sm px-2 py-0.5 rounded-full ${
          isColorable
            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
            : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
        }`}>
          {isColorable ? `${k}-colorable` : `Not ${k}-colorable`}
        </span>
        {showColoring && isColorable && (
          <div className="flex gap-1">
            {Array.from({ length: k }, (_, i) => (
              <span key={i} className="flex items-center gap-1 text-xs text-muted-foreground">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                {COLOR_NAMES[i]}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Compactness argument */}
      <div className="bg-primary/10 rounded-lg p-4 border border-primary/30">
        <p className="text-sm text-emerald-800 dark:text-emerald-200 font-medium mb-1">
          The Compactness Argument
        </p>
        <p className="text-sm text-foreground/80">
          For each vertex v, introduce a sentence saying &quot;v has one of the k colors.&quot;
          For each edge (u, v), add &quot;u and v have different colors.&quot; Any finite subset
          of these sentences involves only finitely many vertices -- a finite subgraph -- which
          is k-colorable by assumption. By compactness, the entire infinite set of sentences has
          a model: a valid k-coloring of the full graph.
        </p>
      </div>
    </div>
  );
}
