'use client';

import React, { useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'];
const COLOR_NAMES = ['Red', 'Blue', 'Green', 'Yellow'];

interface MapRegion {
  id: string;
  label: string;
  path: string;
  center: { x: number; y: number };
  neighbors: string[];
}

const REGIONS: MapRegion[] = [
  {
    id: 'A',
    label: 'A',
    path: 'M 20 20 L 150 20 L 150 120 L 20 120 Z',
    center: { x: 85, y: 70 },
    neighbors: ['B', 'C', 'D'],
  },
  {
    id: 'B',
    label: 'B',
    path: 'M 150 20 L 280 20 L 280 120 L 150 120 Z',
    center: { x: 215, y: 70 },
    neighbors: ['A', 'D', 'E'],
  },
  {
    id: 'C',
    label: 'C',
    path: 'M 20 120 L 120 120 L 100 230 L 20 230 Z',
    center: { x: 65, y: 175 },
    neighbors: ['A', 'D', 'F'],
  },
  {
    id: 'D',
    label: 'D',
    path: 'M 120 120 L 150 120 L 280 120 L 230 230 L 100 230 Z',
    center: { x: 180, y: 175 },
    neighbors: ['A', 'B', 'C', 'E', 'F'],
  },
  {
    id: 'E',
    label: 'E',
    path: 'M 280 20 L 280 120 L 280 230 L 230 230 Z',
    center: { x: 268, y: 145 },
    neighbors: ['B', 'D', 'F'],
  },
  {
    id: 'F',
    label: 'F',
    path: 'M 20 230 L 100 230 L 230 230 L 280 230 L 280 300 L 20 300 Z',
    center: { x: 150, y: 265 },
    neighbors: ['C', 'D', 'E'],
  },
];

function getEdges(regions: MapRegion[]) {
  const edges: { from: string; to: string }[] = [];
  const seen = new Set<string>();
  for (const region of regions) {
    for (const neighbor of region.neighbors) {
      const key = [region.id, neighbor].sort().join('-');
      if (!seen.has(key)) {
        seen.add(key);
        edges.push({ from: region.id, to: neighbor });
      }
    }
  }
  return edges;
}

// Graph layout positions for the dual graph (right panel)
const GRAPH_POSITIONS: Record<string, { x: number; y: number }> = {
  A: { x: 80, y: 60 },
  B: { x: 220, y: 60 },
  C: { x: 50, y: 170 },
  D: { x: 150, y: 150 },
  E: { x: 250, y: 150 },
  F: { x: 150, y: 260 },
};

export function ColoringEquivalenceDemo() {
  const [coloring, setColoring] = useState<Record<string, number | null>>(
    Object.fromEntries(REGIONS.map((r) => [r.id, null]))
  );

  const edges = getEdges(REGIONS);

  const cycleColor = useCallback((regionId: string) => {
    setColoring((prev) => {
      const current = prev[regionId];
      const next = current === null ? 0 : current >= 3 ? null : current + 1;
      return { ...prev, [regionId]: next };
    });
  }, []);

  const handleReset = useCallback(() => {
    setColoring(Object.fromEntries(REGIONS.map((r) => [r.id, null])));
  }, []);

  // Find conflicts
  const conflicts = new Set<string>();
  for (const edge of edges) {
    const cFrom = coloring[edge.from];
    const cTo = coloring[edge.to];
    if (cFrom !== null && cTo !== null && cFrom === cTo) {
      const key = [edge.from, edge.to].sort().join('-');
      conflicts.add(key);
    }
  }

  const conflictVertices = new Set<string>();
  for (const edge of edges) {
    const key = [edge.from, edge.to].sort().join('-');
    if (conflicts.has(key)) {
      conflictVertices.add(edge.from);
      conflictVertices.add(edge.to);
    }
  }

  const getRegionFill = (regionId: string) => {
    const ci = coloring[regionId];
    if (ci === null) return '#f3f4f6';
    return COLORS[ci] + '60'; // semi-transparent for map
  };

  const getVertexFill = (regionId: string) => {
    const ci = coloring[regionId];
    if (ci === null) return '#d1d5db';
    return COLORS[ci];
  };

  return (
    <div className="bg-card rounded-lg border border-border p-4 sm:p-6">
      {/* Color palette legend */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <span className="text-sm font-medium text-foreground/80">
          Colors:
        </span>
        {COLORS.map((c, i) => (
          <div key={i} className="flex items-center gap-1.5">
            <div
              className="w-4 h-4 rounded-full border border-border"
              style={{ backgroundColor: c }}
            />
            <span className="text-xs text-muted-foreground">{COLOR_NAMES[i]}</span>
          </div>
        ))}
        <span className="text-xs text-muted-foreground ml-2">
          Click regions or vertices to cycle colors
        </span>
      </div>

      {/* Split view */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left: Map */}
        <div>
          <h3 className="text-sm font-semibold text-foreground/80 mb-2">
            Map View
          </h3>
          <div className="rounded-lg border border-border bg-muted/50 overflow-hidden">
            <svg viewBox="0 0 300 320" className="w-full h-auto cursor-pointer">
              {REGIONS.map((region) => {
                const hasConflict = conflictVertices.has(region.id);
                return (
                  <g key={region.id} onClick={() => cycleColor(region.id)}>
                    <path
                      d={region.path}
                      fill={getRegionFill(region.id)}
                      stroke={hasConflict ? '#ef4444' : '#6b7280'}
                      strokeWidth={hasConflict ? 3 : 1.5}
                      className="transition-all duration-200 hover:opacity-80"
                    />
                    <text
                      x={region.center.x}
                      y={region.center.y + 5}
                      textAnchor="middle"
                      className="fill-gray-700 dark:fill-gray-300 select-none pointer-events-none"
                      style={{ fontSize: '14px', fontWeight: 600 }}
                    >
                      {region.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Right: Dual Graph */}
        <div>
          <h3 className="text-sm font-semibold text-foreground/80 mb-2">
            Dual Graph View
          </h3>
          <div className="rounded-lg border border-border bg-muted/50 overflow-hidden">
            <svg viewBox="0 0 300 320" className="w-full h-auto cursor-pointer">
              {/* Edges */}
              {edges.map((edge) => {
                const key = [edge.from, edge.to].sort().join('-');
                const from = GRAPH_POSITIONS[edge.from];
                const to = GRAPH_POSITIONS[edge.to];
                const hasConflict = conflicts.has(key);
                return (
                  <line
                    key={`ge-${key}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={hasConflict ? '#ef4444' : '#9ca3af'}
                    strokeWidth={hasConflict ? 3 : 1.5}
                    className="transition-all duration-200"
                  />
                );
              })}

              {/* Vertices */}
              {REGIONS.map((region) => {
                const pos = GRAPH_POSITIONS[region.id];
                const hasConflict = conflictVertices.has(region.id);
                return (
                  <g
                    key={`gv-${region.id}`}
                    onClick={() => cycleColor(region.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r="18"
                      fill={getVertexFill(region.id)}
                      stroke={hasConflict ? '#ef4444' : '#6b7280'}
                      strokeWidth={hasConflict ? 3 : 2}
                      className="transition-all duration-200 hover:opacity-80"
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 5}
                      textAnchor="middle"
                      className="fill-white select-none pointer-events-none"
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        fill: coloring[region.id] === null ? '#374151' : 'white',
                      }}
                    >
                      {region.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Conflict status */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-4">
        <div>
          {conflicts.size > 0 ? (
            <span className="text-sm text-red-600 dark:text-red-400 font-medium">
              {conflicts.size} adjacency conflict{conflicts.size !== 1 ? 's' : ''} -- same color on neighboring regions
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">
              {Object.values(coloring).every((c) => c !== null)
                ? 'Valid coloring -- no conflicts!'
                : 'Assign colors to all regions'}
            </span>
          )}
        </div>
        <ActionButton onClick={handleReset} size="default" className="gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </ActionButton>
      </div>
    </div>
  );
}
