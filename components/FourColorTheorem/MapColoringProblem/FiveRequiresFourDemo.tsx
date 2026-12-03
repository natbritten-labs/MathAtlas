'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Vertex {
  id: number;
  x: number;
  y: number;
}

interface ExampleGraph {
  title: string;
  chromaticNumber: number;
  description: string;
  vertices: Vertex[];
  edges: [number, number][];
  // Regions for map view (SVG paths keyed by vertex id)
  regionPaths: { id: number; path: string; labelX: number; labelY: number }[];
  adjacency: number[][];
}

const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'];
const COLOR_NAMES = ['Red', 'Blue', 'Green', 'Yellow'];

const EXAMPLES: ExampleGraph[] = [
  {
    title: '2-Colorable: Checkerboard',
    chromaticNumber: 2,
    description:
      'A bipartite arrangement of 4 regions. Like a checkerboard, you can alternate two colors and never have neighbors clash.',
    vertices: [
      { id: 0, x: 80, y: 60 },
      { id: 1, x: 200, y: 60 },
      { id: 2, x: 80, y: 160 },
      { id: 3, x: 200, y: 160 },
    ],
    // Adjacency = shared borders only: 0-1 and 2-3 share vertical borders,
    // 0-2 and 1-3 share horizontal borders. The diagonal pairs (0,3) and
    // (1,2) meet only at the single center point, which does not count.
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 3],
    ],
    regionPaths: [
      { id: 0, path: 'M0,0 L140,0 L140,100 L0,100 Z', labelX: 70, labelY: 50 },
      { id: 1, path: 'M140,0 L280,0 L280,100 L140,100 Z', labelX: 210, labelY: 50 },
      { id: 2, path: 'M0,100 L140,100 L140,200 L0,200 Z', labelX: 70, labelY: 150 },
      { id: 3, path: 'M140,100 L280,100 L280,200 L140,200 Z', labelX: 210, labelY: 150 },
    ],
    adjacency: [
      [1, 2],
      [0, 3],
      [0, 3],
      [1, 2],
    ],
  },
  {
    title: '3-Colorable: Odd Cycle',
    chromaticNumber: 3,
    description:
      'Five regions arranged in a cycle (pentagon). An odd cycle always requires 3 colors -- try it with 2 and you will get stuck on the last region.',
    vertices: [
      { id: 0, x: 140, y: 20 },
      { id: 1, x: 245, y: 90 },
      { id: 2, x: 210, y: 195 },
      { id: 3, x: 70, y: 195 },
      { id: 4, x: 35, y: 90 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
    ],
    regionPaths: [
      { id: 0, path: 'M140,0 L200,0 L280,70 L245,90 L140,55 L35,90 L0,70 L80,0 Z', labelX: 140, labelY: 35 },
      { id: 1, path: 'M200,0 L280,0 L280,140 L210,195 L245,90 Z', labelX: 248, labelY: 90 },
      { id: 2, path: 'M280,140 L280,200 L175,200 L70,200 L210,195 Z', labelX: 210, labelY: 195 },
      { id: 3, path: 'M70,200 L0,200 L0,140 L35,90 L70,195 L210,195 Z', labelX: 70, labelY: 185 },
      { id: 4, path: 'M0,70 L35,90 L140,55 L245,90 L280,70 M0,0 L80,0 L140,0 M0,140 L0,70 L35,90 Z', labelX: 35, labelY: 90 },
    ],
    adjacency: [
      [1, 4],
      [0, 2],
      [1, 3],
      [2, 4],
      [0, 3],
    ],
  },
  {
    title: '4-Colorable: Four Mutual Neighbors',
    chromaticNumber: 4,
    description:
      'Four regions where every pair shares a border -- a planar K4. Since every region is adjacent to every other, you need a distinct color for each. This is the complete graph on 4 vertices.',
    vertices: [
      { id: 0, x: 140, y: 30 },
      { id: 1, x: 250, y: 170 },
      { id: 2, x: 140, y: 190 },
      { id: 3, x: 30, y: 170 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [1, 3],
      [2, 3],
    ],
    regionPaths: [
      { id: 0, path: 'M140,0 L280,0 L280,80 L200,110 L140,70 L80,110 L0,80 L0,0 Z', labelX: 140, labelY: 40 },
      { id: 1, path: 'M280,80 L280,200 L170,200 L200,110 Z', labelX: 235, labelY: 150 },
      { id: 2, path: 'M80,110 L140,70 L200,110 L170,200 L110,200 Z', labelX: 140, labelY: 155 },
      { id: 3, path: 'M0,80 L80,110 L110,200 L0,200 Z', labelX: 45, labelY: 150 },
    ],
    adjacency: [
      [1, 2, 3],
      [0, 2, 3],
      [0, 1, 3],
      [0, 1, 2],
    ],
  },
];

export function FiveRequiresFourDemo() {
  const [exampleIdx, setExampleIdx] = useState(0);
  const [vertexColors, setVertexColors] = useState<(number | null)[]>(
    new Array(EXAMPLES[0].vertices.length).fill(null)
  );
  const [selectedColor, setSelectedColor] = useState(0);
  const [showGraph, setShowGraph] = useState(false);

  const example = EXAMPLES[exampleIdx];

  const switchExample = (newIdx: number) => {
    setExampleIdx(newIdx);
    setVertexColors(new Array(EXAMPLES[newIdx].vertices.length).fill(null));
  };

  const getConflictCount = () => {
    let count = 0;
    for (const [a, b] of example.edges) {
      if (
        vertexColors[a] !== null &&
        vertexColors[b] !== null &&
        vertexColors[a] === vertexColors[b]
      ) {
        count++;
      }
    }
    return count;
  };

  const getUsedColorCount = () => {
    const used = new Set(vertexColors.filter((c) => c !== null));
    return used.size;
  };

  const conflictCount = getConflictCount();
  const coloredCount = vertexColors.filter((c) => c !== null).length;
  const usedColors = getUsedColorCount();

  const handleVertexClick = (vertexId: number) => {
    setVertexColors((prev) => {
      const next = [...prev];
      next[vertexId] = selectedColor;
      return next;
    });
  };

  const conflictEdges = new Set<string>();
  for (const [a, b] of example.edges) {
    if (
      vertexColors[a] !== null &&
      vertexColors[b] !== null &&
      vertexColors[a] === vertexColors[b]
    ) {
      conflictEdges.add(`${a}-${b}`);
    }
  }

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Navigation */}
      <div className="flex items-center justify-between mb-4">
        <ActionButton
          onClick={() => switchExample(exampleIdx - 1)}
          size="default"
          disabled={exampleIdx === 0}
        >
          Previous
        </ActionButton>
        <span className="text-sm font-medium text-foreground/80">
          Example {exampleIdx + 1} of {EXAMPLES.length}
        </span>
        <ActionButton
          onClick={() => switchExample(exampleIdx + 1)}
          size="default"
          disabled={exampleIdx === EXAMPLES.length - 1}
        >
          Next
        </ActionButton>
      </div>

      {/* Title and description */}
      <h3 className="text-lg font-semibold text-foreground mb-1">
        {example.title}
      </h3>
      <p className="text-sm text-muted-foreground mb-2">
        Chromatic number: <strong className="text-module">{example.chromaticNumber}</strong>
      </p>
      <p className="text-sm text-foreground/80 mb-4">{example.description}</p>

      {/* Color palette and controls */}
      <div className="flex items-center gap-3 mb-3 flex-wrap">
        <span className="text-sm text-foreground/80">Color:</span>
        {COLORS.map((color, idx) => (
          <button
            key={idx}
            onClick={() => setSelectedColor(idx)}
            className={`w-7 h-7 rounded-full border-2 transition-transform ${
              selectedColor === idx
                ? 'border-gray-800 dark:border-white scale-110 ring-2 ring-offset-1 ring-gray-400'
                : 'border-border'
            }`}
            style={{ backgroundColor: color }}
            aria-label={`Select ${COLOR_NAMES[idx]}`}
          />
        ))}
        <ActionButton
          onClick={() => setVertexColors(new Array(example.vertices.length).fill(null))}
          className="ml-2"
        >
          Clear
        </ActionButton>
        <ActionButton onClick={() => setShowGraph(!showGraph)} className="ml-auto">
          {showGraph ? 'Map View' : 'Graph View'}
        </ActionButton>
      </div>

      {/* Status */}
      <div className="flex items-center gap-4 mb-3 text-xs text-muted-foreground">
        <span>
          Colored: <strong>{coloredCount}/{example.vertices.length}</strong>
        </span>
        <span>
          Colors used: <strong>{usedColors}</strong>
        </span>
        <span className={conflictCount > 0 ? 'text-red-600 dark:text-red-400 font-semibold' : ''}>
          Conflicts: <strong>{conflictCount}</strong>
        </span>
      </div>

      {coloredCount === example.vertices.length && conflictCount === 0 && (
        <div className="mb-3 p-2 bg-green-50 dark:bg-green-900/30 border border-green-300 dark:border-green-700 rounded text-green-800 dark:text-green-200 text-xs font-medium">
          Valid coloring with {usedColors} color{usedColors !== 1 ? 's' : ''}!
          {usedColors === example.chromaticNumber
            ? ' This is optimal -- you cannot do it with fewer.'
            : usedColors > example.chromaticNumber
            ? ` Try using only ${example.chromaticNumber} color${example.chromaticNumber !== 1 ? 's' : ''} for an optimal coloring.`
            : ''}
        </div>
      )}

      {/* SVG Display */}
      <div className="w-full overflow-hidden rounded-lg border border-border bg-muted/50">
        <svg viewBox="0 0 280 200" className="w-full h-auto" style={{ maxHeight: '320px' }}>
          {showGraph ? (
            // Graph view: vertices and edges
            <>
              {example.edges.map(([a, b]) => {
                const va = example.vertices[a];
                const vb = example.vertices[b];
                const isConflict = conflictEdges.has(`${a}-${b}`);
                return (
                  <line
                    key={`${a}-${b}`}
                    x1={va.x}
                    y1={va.y}
                    x2={vb.x}
                    y2={vb.y}
                    stroke={isConflict ? '#dc2626' : '#9ca3af'}
                    strokeWidth={isConflict ? 3 : 2}
                  />
                );
              })}
              {example.vertices.map((v) => (
                <g key={v.id} onClick={() => handleVertexClick(v.id)} className="cursor-pointer">
                  <circle
                    cx={v.x}
                    cy={v.y}
                    r={20}
                    fill={vertexColors[v.id] !== null ? COLORS[vertexColors[v.id]!] : '#d1d5db'}
                    stroke="#4b5563"
                    strokeWidth={2}
                  />
                  <text
                    x={v.x}
                    y={v.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={vertexColors[v.id] !== null ? '#ffffff' : '#374151'}
                    className="text-xs font-bold pointer-events-none select-none"
                  >
                    {v.id}
                  </text>
                </g>
              ))}
            </>
          ) : (
            // Map view: regions
            <>
              {example.regionPaths.map((region) => {
                const colorIdx = vertexColors[region.id];
                const fillColor = colorIdx !== null ? COLORS[colorIdx] : '#e5e7eb';
                const hasConflict =
                  example.adjacency[region.id]?.some(
                    (n) =>
                      vertexColors[n] !== null &&
                      vertexColors[region.id] !== null &&
                      vertexColors[n] === vertexColors[region.id]
                  ) ?? false;

                return (
                  <g key={region.id} onClick={() => handleVertexClick(region.id)} className="cursor-pointer">
                    <path
                      d={region.path}
                      fill={fillColor}
                      stroke={hasConflict ? '#dc2626' : '#6b7280'}
                      strokeWidth={hasConflict ? 2.5 : 1}
                    />
                    <text
                      x={region.labelX}
                      y={region.labelY}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={colorIdx !== null ? '#ffffff' : '#374151'}
                      className="text-xs font-bold pointer-events-none select-none"
                      stroke={colorIdx !== null ? 'rgba(0,0,0,0.3)' : 'none'}
                      strokeWidth={colorIdx !== null ? 0.5 : 0}
                    >
                      {region.id}
                    </text>
                  </g>
                );
              })}
            </>
          )}
        </svg>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Try to color each example using exactly its chromatic number of colors.
        Toggle between map and graph views to see the dual representation.
      </p>
    </div>
  );
}
