'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface ListVertex {
  id: number;
  x: number;
  y: number;
  allowedColors: string[];
}

interface ListEdge {
  from: number;
  to: number;
}

interface Scenario {
  name: string;
  description: string;
  vertices: ListVertex[];
  edges: ListEdge[];
  solvable: boolean;
}

const ALL_COLORS: { name: string; value: string }[] = [
  { name: 'Red', value: '#ef4444' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Green', value: '#22c55e' },
  { name: 'Yellow', value: '#eab308' },
  { name: 'Purple', value: '#a855f7' },
];

// 6-vertex graph: hexagon plus the three long diagonals (this is K3,3)
const BASE_VERTICES_POS = [
  { x: 180, y: 40 },
  { x: 310, y: 110 },
  { x: 310, y: 230 },
  { x: 180, y: 300 },
  { x: 50, y: 230 },
  { x: 50, y: 110 },
];

const BASE_EDGES: ListEdge[] = [
  { from: 0, to: 1 },
  { from: 1, to: 2 },
  { from: 2, to: 3 },
  { from: 3, to: 4 },
  { from: 4, to: 5 },
  { from: 5, to: 0 },
  { from: 0, to: 3 },
  { from: 1, to: 4 },
  { from: 2, to: 5 },
];

const SCENARIOS: Scenario[] = [
  {
    name: 'Easy (5-lists)',
    description:
      'Each vertex has all 5 colors available, so list coloring reduces to ordinary coloring. This graph is bipartite, so even 2 colors would suffice.',
    solvable: true,
    vertices: BASE_VERTICES_POS.map((pos, i) => ({
      id: i,
      ...pos,
      allowedColors: ALL_COLORS.map((c) => c.value),
    })),
    edges: BASE_EDGES,
  },
  {
    name: 'Medium (4-lists)',
    description:
      'Each vertex has 4 of the 5 colors. Every vertex here has only 3 neighbors, so a valid coloring always exists -- but 4-lists are not enough in general: Voigt found a planar graph with 4-lists and no valid coloring.',
    solvable: true,
    vertices: BASE_VERTICES_POS.map((pos, i) => ({
      id: i,
      ...pos,
      allowedColors: ALL_COLORS.filter((_, j) => j !== i % 5).map((c) => c.value),
    })),
    edges: BASE_EDGES,
  },
  {
    name: 'Hard (2-lists, unsolvable)',
    description:
      'Carefully chosen 2-color lists where no valid coloring exists, even though the graph itself is 2-colorable. List coloring is strictly harder than ordinary coloring.',
    solvable: false,
    vertices: [
      { id: 0, ...BASE_VERTICES_POS[0], allowedColors: ['#ef4444', '#3b82f6'] },
      { id: 1, ...BASE_VERTICES_POS[1], allowedColors: ['#ef4444', '#3b82f6'] },
      { id: 2, ...BASE_VERTICES_POS[2], allowedColors: ['#ef4444', '#22c55e'] },
      { id: 3, ...BASE_VERTICES_POS[3], allowedColors: ['#ef4444', '#22c55e'] },
      { id: 4, ...BASE_VERTICES_POS[4], allowedColors: ['#3b82f6', '#22c55e'] },
      { id: 5, ...BASE_VERTICES_POS[5], allowedColors: ['#3b82f6', '#22c55e'] },
    ],
    edges: BASE_EDGES,
  },
];

const SVG_WIDTH = 360;
const SVG_HEIGHT = 340;
const VERTEX_RADIUS = 22;

export function ListColoringExplorer() {
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [coloring, setColoring] = useState<(string | null)[]>(new Array(6).fill(null));
  const [selectedVertex, setSelectedVertex] = useState<number | null>(null);

  const scenario = SCENARIOS[scenarioIndex];

  const switchScenario = useCallback((idx: number) => {
    setScenarioIndex(idx);
    setColoring(new Array(6).fill(null));
    setSelectedVertex(null);
  }, []);

  const conflicts = useMemo(() => {
    const result = new Set<string>();
    for (const edge of scenario.edges) {
      if (
        coloring[edge.from] !== null &&
        coloring[edge.to] !== null &&
        coloring[edge.from] === coloring[edge.to]
      ) {
        result.add(`${Math.min(edge.from, edge.to)}-${Math.max(edge.from, edge.to)}`);
      }
    }
    return result;
  }, [coloring, scenario.edges]);

  const conflictVertices = useMemo(() => {
    const set = new Set<number>();
    conflicts.forEach((key) => {
      const [a, b] = key.split('-').map(Number);
      set.add(a);
      set.add(b);
    });
    return set;
  }, [conflicts]);

  const allColored = coloring.every((c) => c !== null);
  const isSolved = allColored && conflicts.size === 0;

  const assignColor = useCallback(
    (color: string) => {
      if (selectedVertex === null) return;
      setColoring((prev) => {
        const next = [...prev];
        next[selectedVertex] = next[selectedVertex] === color ? null : color;
        return next;
      });
    },
    [selectedVertex]
  );

  const getHintVertex = useCallback(() => {
    for (let i = 0; i < scenario.vertices.length; i++) {
      if (coloring[i] !== null) continue;
      const neighbors = scenario.edges
        .filter((e) => e.from === i || e.to === i)
        .map((e) => (e.from === i ? e.to : e.from));
      const usedColors = new Set(neighbors.map((n) => coloring[n]).filter(Boolean));
      const available = scenario.vertices[i].allowedColors.filter(
        (c) => !usedColors.has(c)
      );
      if (available.length === 1) return i;
    }
    // Return first uncolored vertex if no forced choice
    for (let i = 0; i < scenario.vertices.length; i++) {
      if (coloring[i] === null) return i;
    }
    return null;
  }, [scenario, coloring]);

  const handleHint = useCallback(() => {
    const v = getHintVertex();
    if (v !== null) setSelectedVertex(v);
  }, [getHintVertex]);

  const colorName = (hex: string) =>
    ALL_COLORS.find((c) => c.value === hex)?.name ?? hex;

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      {/* Scenario selector */}
      <div className="flex flex-wrap gap-2 mb-3">
        {SCENARIOS.map((s, i) => (
          <ToggleButton
            pressed={scenarioIndex === i}
            onPressedChange={() => switchScenario(i)}
            size="default"
            key={s.name}
          >
            {s.name}
          </ToggleButton>
        ))}
        <ActionButton onClick={handleHint} size="default">
          Hint
        </ActionButton>
        <ActionButton
          onClick={() => { setColoring(new Array(6).fill(null)); setSelectedVertex(null); }}
          size="default"
        >
          Reset
        </ActionButton>
      </div>

      <p className="text-sm text-foreground/80 mb-4">{scenario.description}</p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* SVG */}
        <div className="lg:col-span-2">
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full border border-border rounded bg-muted/50"
          >
            {/* Edges */}
            {scenario.edges.map((edge, i) => {
              const from = scenario.vertices[edge.from];
              const to = scenario.vertices[edge.to];
              const key = `${Math.min(edge.from, edge.to)}-${Math.max(edge.from, edge.to)}`;
              const isConflict = conflicts.has(key);
              return (
                <line
                  key={`e-${i}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={isConflict ? '#ef4444' : '#6b7280'}
                  strokeWidth={isConflict ? 3 : 2}
                  strokeDasharray={isConflict ? '6,3' : undefined}
                  className={isConflict ? '' : 'dark:stroke-gray-400'}
                />
              );
            })}

            {/* Vertices */}
            {scenario.vertices.map((v) => {
              const isSelected = selectedVertex === v.id;
              const hasConflict = conflictVertices.has(v.id);
              const assignedColor = coloring[v.id];
              return (
                <g key={`v-${v.id}`} onClick={() => setSelectedVertex(v.id)} className="cursor-pointer">
                  {/* Selection ring */}
                  {isSelected && (
                    <circle
                      cx={v.x}
                      cy={v.y}
                      r={VERTEX_RADIUS + 4}
                      fill="none"
                      stroke="#3b82f6"
                      strokeWidth={3}
                      strokeDasharray="4,2"
                    />
                  )}
                  {/* Conflict ring */}
                  {hasConflict && (
                    <circle
                      cx={v.x}
                      cy={v.y}
                      r={VERTEX_RADIUS + 3}
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth={2}
                    />
                  )}
                  {/* Main circle */}
                  <circle
                    cx={v.x}
                    cy={v.y}
                    r={VERTEX_RADIUS}
                    fill={assignedColor ?? '#e5e7eb'}
                    stroke={assignedColor ? '#374151' : '#9ca3af'}
                    strokeWidth={2}
                    className={assignedColor ? '' : 'dark:fill-gray-600 dark:stroke-gray-400'}
                  />
                  {/* Vertex label */}
                  <text
                    x={v.x}
                    y={v.y + 1}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="text-xs font-bold pointer-events-none select-none"
                    fill={assignedColor ? '#fff' : '#374151'}
                  >
                    {v.id}
                  </text>
                  {/* Color list dots */}
                  {v.allowedColors.map((c, ci) => {
                    const dotAngle =
                      (2 * Math.PI * ci) / v.allowedColors.length - Math.PI / 2;
                    const dotR = VERTEX_RADIUS + 14;
                    const dx = v.x + dotR * Math.cos(dotAngle);
                    const dy = v.y + dotR * Math.sin(dotAngle);
                    return (
                      <circle
                        key={`dot-${v.id}-${ci}`}
                        cx={dx}
                        cy={dy}
                        r={5}
                        fill={c}
                        stroke="#374151"
                        strokeWidth={1}
                        opacity={0.8}
                        className="pointer-events-none"
                      />
                    );
                  })}
                </g>
              );
            })}
          </svg>
          <p className="text-xs text-muted-foreground mt-1">
            Click a vertex to select it, then choose a color from its list on the right. Small dots show each vertex&apos;s allowed colors.
          </p>
        </div>

        {/* Color picker panel */}
        <div>
          {selectedVertex !== null ? (
            <div>
              <h4 className="text-sm font-semibold text-foreground mb-2">
                Vertex {selectedVertex} -- available colors:
              </h4>
              <div className="flex flex-col gap-2">
                {scenario.vertices[selectedVertex].allowedColors.map((c) => (
                  <button
                    key={c}
                    onClick={() => assignColor(c)}
                    className={`flex items-center gap-2 px-3 py-2 rounded text-sm font-medium transition-colors ${
                      coloring[selectedVertex] === c
                        ? 'ring-2 ring-blue-500 bg-secondary'
                        : 'bg-muted/50 hover:bg-muted/50'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full inline-block border border-gray-300 dark:border-gray-500"
                      style={{ backgroundColor: c }}
                    />
                    <span className="text-foreground">{colorName(c)}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Click a vertex to see its available colors.
            </p>
          )}

          {/* Status */}
          <div className="mt-4">
            {isSolved && (
              <div className="bg-green-50 dark:bg-green-900/20 rounded p-3 text-sm text-green-700 dark:text-green-300">
                <strong>Valid coloring found!</strong> Every vertex is colored from its list with no adjacent conflicts.
              </div>
            )}
            {allColored && !isSolved && (
              <div className="bg-red-50 dark:bg-red-900/20 rounded p-3 text-sm text-red-700 dark:text-red-300">
                <strong>{conflicts.size} conflict{conflicts.size !== 1 ? 's' : ''}</strong> -- adjacent vertices share a color. Try reassigning.
              </div>
            )}
            {!scenario.solvable && (
              <div className="mt-2 bg-yellow-50 dark:bg-yellow-900/20 rounded p-3 text-sm text-yellow-700 dark:text-yellow-300">
                <strong>Challenge:</strong> This scenario has no valid coloring. Try all possibilities to convince yourself -- the lists are too restrictive.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
