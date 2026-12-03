'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Vertex {
  id: number;
  x: number;
  y: number;
}

const COLORS = [
  { name: 'Red', value: '#ef4444' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Green', value: '#22c55e' },
  { name: 'Yellow', value: '#eab308' },
];

const COLOR_PAIRS: [number, number][] = [
  [0, 1], [0, 2], [0, 3],
  [1, 2], [1, 3], [2, 3],
];

// A planar graph with 12 vertices arranged in a recognizable pattern
const VERTICES: Vertex[] = [
  { id: 0, x: 300, y: 40 },
  { id: 1, x: 160, y: 100 },
  { id: 2, x: 440, y: 100 },
  { id: 3, x: 80, y: 200 },
  { id: 4, x: 240, y: 180 },
  { id: 5, x: 360, y: 180 },
  { id: 6, x: 520, y: 200 },
  { id: 7, x: 140, y: 310 },
  { id: 8, x: 280, y: 290 },
  { id: 9, x: 420, y: 290 },
  { id: 10, x: 460, y: 310 },
  { id: 11, x: 300, y: 380 },
];

// Edges as pairs of vertex IDs (planar)
const EDGES: [number, number][] = [
  [0, 1], [0, 2], [0, 4], [0, 5],
  [1, 3], [1, 4],
  [2, 5], [2, 6],
  [3, 4], [3, 7],
  [4, 5], [4, 8],
  [5, 6], [5, 9],
  [6, 10],
  [7, 8], [7, 11],
  [8, 9], [8, 11],
  [9, 10], [9, 11],
];

// A valid 4-coloring (0=Red, 1=Blue, 2=Green, 3=Yellow)
const INITIAL_COLORING = [0, 1, 3, 2, 3, 1, 0, 0, 1, 3, 2, 2];

function buildAdjacency(): Map<number, Set<number>> {
  const adj = new Map<number, Set<number>>();
  for (const v of VERTICES) adj.set(v.id, new Set());
  for (const [a, b] of EDGES) {
    adj.get(a)!.add(b);
    adj.get(b)!.add(a);
  }
  return adj;
}

const ADJACENCY = buildAdjacency();

function findKempeChain(
  coloring: number[],
  startVertex: number,
  c1: number,
  c2: number,
): Set<number> {
  const chain = new Set<number>();
  const startColor = coloring[startVertex];
  if (startColor !== c1 && startColor !== c2) return chain;

  const stack = [startVertex];
  while (stack.length > 0) {
    const v = stack.pop()!;
    if (chain.has(v)) continue;
    const vc = coloring[v];
    if (vc !== c1 && vc !== c2) continue;
    chain.add(v);
    for (const neighbor of ADJACENCY.get(v)!) {
      if (!chain.has(neighbor)) {
        const nc = coloring[neighbor];
        if (nc === c1 || nc === c2) {
          stack.push(neighbor);
        }
      }
    }
  }
  return chain;
}

export function KempeChainVisualizer() {
  const [coloring, setColoring] = useState<number[]>([...INITIAL_COLORING]);
  const [selectedPairIdx, setSelectedPairIdx] = useState<number>(0);
  const [selectedVertex, setSelectedVertex] = useState<number | null>(null);
  const [animating, setAnimating] = useState(false);

  const [c1, c2] = COLOR_PAIRS[selectedPairIdx];

  const chain = useMemo(() => {
    if (selectedVertex === null) return new Set<number>();
    return findKempeChain(coloring, selectedVertex, c1, c2);
  }, [coloring, selectedVertex, c1, c2]);

  const handleVertexClick = useCallback(
    (vertexId: number) => {
      if (animating) return;
      const vc = coloring[vertexId];
      if (vc === c1 || vc === c2) {
        setSelectedVertex(vertexId);
      }
    },
    [coloring, c1, c2, animating],
  );

  const handleSwap = useCallback(() => {
    if (chain.size === 0 || animating) return;
    setAnimating(true);
    setTimeout(() => {
      setColoring((prev) => {
        const next = [...prev];
        for (const v of chain) {
          next[v] = next[v] === c1 ? c2 : c1;
        }
        return next;
      });
      setSelectedVertex(null);
      setAnimating(false);
    }, 600);
  }, [chain, c1, c2, animating]);

  const handleReset = useCallback(() => {
    setColoring([...INITIAL_COLORING]);
    setSelectedVertex(null);
    setAnimating(false);
  }, []);

  const handlePairChange = useCallback((idx: number) => {
    setSelectedPairIdx(idx);
    setSelectedVertex(null);
  }, []);

  // Check validity
  const isValid = useMemo(() => {
    for (const [a, b] of EDGES) {
      if (coloring[a] === coloring[b]) return false;
    }
    return true;
  }, [coloring]);

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Color pair selector */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <span className="text-sm font-medium text-foreground/80">
          Color pair:
        </span>
        {COLOR_PAIRS.map(([a, b], idx) => (
          <button
            key={`${a}-${b}`}
            onClick={() => handlePairChange(idx)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border-2 text-xs font-medium transition-all ${
              selectedPairIdx === idx
                ? 'border-gray-800 dark:border-white bg-secondary'
                : 'border-border hover:border-gray-400 dark:hover:border-gray-400'
            }`}
          >
            <span
              className="w-3 h-3 rounded-full inline-block"
              style={{ backgroundColor: COLORS[a].value }}
            />
            <span className="text-muted-foreground">&amp;</span>
            <span
              className="w-3 h-3 rounded-full inline-block"
              style={{ backgroundColor: COLORS[b].value }}
            />
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <ActionButton
          primary
          size="default"
          onClick={handleSwap}
          disabled={chain.size === 0 || animating}
        >
          Swap Colors
        </ActionButton>
        <ActionButton onClick={handleReset} size="default">
          Reset
        </ActionButton>
        {chain.size > 0 && (
          <span className="text-sm text-module font-medium">
            Chain: {chain.size} {chain.size === 1 ? 'vertex' : 'vertices'}
          </span>
        )}
        {selectedVertex !== null && chain.size === 0 && (
          <span className="text-sm text-muted-foreground">
            Vertex not in a {COLORS[c1].name}-{COLORS[c2].name} chain
          </span>
        )}
      </div>

      {/* Status */}
      <div className="mb-4 text-sm">
        <span
          className={
            isValid
              ? 'text-green-600 dark:text-green-400 font-medium'
              : 'text-red-600 dark:text-red-400 font-medium'
          }
        >
          {isValid ? 'Valid coloring' : 'Invalid coloring -- conflict detected'}
        </span>
      </div>

      {/* SVG Graph */}
      <div className="w-full overflow-hidden rounded-lg border border-border">
        <svg viewBox="0 0 600 420" className="w-full h-auto" style={{ maxHeight: '440px' }}>
          <defs>
            <style>{`
              @keyframes kempe-pulse {
                0%, 100% { filter: brightness(1); }
                50% { filter: brightness(1.5); }
              }
              .kempe-chain-vertex {
                animation: kempe-pulse 1s ease-in-out infinite;
              }
              @keyframes kempe-swap {
                0% { transform: scale(1); }
                50% { transform: scale(1.3); }
                100% { transform: scale(1); }
              }
              .kempe-swap-anim {
                animation: kempe-swap 0.6s ease-in-out;
              }
            `}</style>
            <filter id="glow">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Edges */}
          {EDGES.map(([a, b]) => {
            const va = VERTICES[a];
            const vb = VERTICES[b];
            const bothInChain = chain.has(a) && chain.has(b);
            return (
              <line
                key={`e-${a}-${b}`}
                x1={va.x}
                y1={va.y}
                x2={vb.x}
                y2={vb.y}
                stroke={bothInChain ? '#f59e0b' : '#9ca3af'}
                strokeWidth={bothInChain ? 3 : 1.5}
                strokeOpacity={bothInChain ? 0.9 : 0.5}
              />
            );
          })}

          {/* Vertices */}
          {VERTICES.map((v) => {
            const color = coloring[v.id];
            const inChain = chain.has(v.id);
            const isStart = v.id === selectedVertex;
            const vertexColor = COLORS[color].value;
            const isClickable = color === c1 || color === c2;

            return (
              <g
                key={`v-${v.id}`}
                onClick={() => handleVertexClick(v.id)}
                className={isClickable ? 'cursor-pointer' : 'cursor-default'}
              >
                {/* Glow for chain vertices */}
                {inChain && (
                  <circle
                    cx={v.x}
                    cy={v.y}
                    r={22}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={3}
                    className="kempe-chain-vertex"
                    filter="url(#glow)"
                  />
                )}
                {/* Start vertex ring */}
                {isStart && (
                  <circle
                    cx={v.x}
                    cy={v.y}
                    r={24}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                )}
                <circle
                  cx={v.x}
                  cy={v.y}
                  r={16}
                  fill={vertexColor}
                  stroke={inChain ? '#f59e0b' : '#374151'}
                  strokeWidth={inChain ? 2.5 : 1.5}
                  className={animating && inChain ? 'kempe-swap-anim' : ''}
                />
                <text
                  x={v.x}
                  y={v.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-xs font-bold pointer-events-none select-none"
                  fill="#ffffff"
                  stroke="rgba(0,0,0,0.3)"
                  strokeWidth={0.5}
                >
                  {v.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Select a color pair above, then click a vertex of that color to highlight the Kempe chain
        containing it. Click &quot;Swap Colors&quot; to swap the two colors along the chain.
      </p>
    </div>
  );
}
