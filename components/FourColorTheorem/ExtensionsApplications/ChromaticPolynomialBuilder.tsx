'use client';

import React, { useState, useCallback, useRef } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface Vertex {
  id: number;
  x: number;
  y: number;
}

interface Edge {
  from: number;
  to: number;
}

// Represent polynomial as array of coefficients: poly[i] = coefficient of k^i
type Polynomial = number[];

function polySub(a: Polynomial, b: Polynomial): Polynomial {
  const len = Math.max(a.length, b.length);
  const result: number[] = new Array(len).fill(0);
  for (let i = 0; i < len; i++) {
    result[i] = (a[i] || 0) - (b[i] || 0);
  }
  return result;
}

function polyEval(p: Polynomial, k: number): number {
  let result = 0;
  for (let i = 0; i < p.length; i++) {
    result += p[i] * Math.pow(k, i);
  }
  return result;
}

function polyToString(p: Polynomial): string {
  const terms: string[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const c = p[i];
    if (c === 0) continue;
    let term = '';
    if (terms.length === 0) {
      if (c < 0) term += '-';
      if (Math.abs(c) !== 1 || i === 0) term += Math.abs(c);
    } else {
      term += c > 0 ? ' + ' : ' - ';
      if (Math.abs(c) !== 1 || i === 0) term += Math.abs(c);
    }
    if (i > 1) term += 'k^' + i;
    else if (i === 1) term += 'k';
    terms.push(term);
  }
  return terms.length > 0 ? terms.join('') : '0';
}

// Create a canonical edge key for memoization
function edgeSetKey(n: number, edges: Edge[]): string {
  const sorted = edges
    .map((e) => `${Math.min(e.from, e.to)}-${Math.max(e.from, e.to)}`)
    .sort();
  return `${n}:${sorted.join(',')}`;
}

// Chromatic polynomial via deletion-contraction with memoization
function chromaticPolynomial(
  n: number,
  edges: Edge[],
  memo: Map<string, Polynomial>
): Polynomial {
  const key = edgeSetKey(n, edges);
  if (memo.has(key)) return memo.get(key)!;

  // Base case: no edges => k^n (each vertex independently colored)
  if (edges.length === 0) {
    const poly: Polynomial = new Array(n + 1).fill(0);
    poly[n] = 1;
    memo.set(key, poly);
    return poly;
  }

  // Pick an edge to delete/contract
  const edge = edges[0];
  const restEdges = edges.slice(1);

  // Deletion: remove the edge
  const deletionPoly = chromaticPolynomial(n, restEdges, memo);

  // Contraction: merge edge.to into edge.from, relabel
  const mergeMap = new Map<number, number>();
  let newId = 0;
  for (let i = 0; i < n; i++) {
    if (i === edge.to) continue;
    mergeMap.set(i, newId++);
  }
  mergeMap.set(edge.to, mergeMap.get(edge.from)!);

  const contractedEdges: Edge[] = [];
  const seen = new Set<string>();
  for (const e of restEdges) {
    const f = mergeMap.get(e.from)!;
    const t = mergeMap.get(e.to)!;
    if (f === t) continue; // self-loop
    const ek = `${Math.min(f, t)}-${Math.max(f, t)}`;
    if (seen.has(ek)) continue; // multi-edge
    seen.add(ek);
    contractedEdges.push({ from: f, to: t });
  }

  const contractionPoly = chromaticPolynomial(n - 1, contractedEdges, memo);

  const result = polySub(deletionPoly, contractionPoly);
  memo.set(key, result);
  return result;
}

interface PresetGraph {
  name: string;
  vertices: Vertex[];
  edges: Edge[];
}

const PRESETS: PresetGraph[] = [
  {
    name: 'Empty (4 vertices)',
    vertices: [
      { id: 0, x: 100, y: 80 },
      { id: 1, x: 260, y: 80 },
      { id: 2, x: 260, y: 220 },
      { id: 3, x: 100, y: 220 },
    ],
    edges: [],
  },
  {
    name: 'Path P3',
    vertices: [
      { id: 0, x: 80, y: 150 },
      { id: 1, x: 180, y: 150 },
      { id: 2, x: 280, y: 150 },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
    ],
  },
  {
    name: 'Cycle C4',
    vertices: [
      { id: 0, x: 100, y: 80 },
      { id: 1, x: 260, y: 80 },
      { id: 2, x: 260, y: 220 },
      { id: 3, x: 100, y: 220 },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 0 },
    ],
  },
  {
    name: 'Complete K4',
    vertices: [
      { id: 0, x: 180, y: 60 },
      { id: 1, x: 290, y: 180 },
      { id: 2, x: 180, y: 260 },
      { id: 3, x: 70, y: 180 },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 2, to: 3 },
    ],
  },
  {
    name: 'Planar (wheel W4)',
    vertices: [
      { id: 0, x: 180, y: 150 },
      { id: 1, x: 180, y: 50 },
      { id: 2, x: 290, y: 150 },
      { id: 3, x: 180, y: 250 },
      { id: 4, x: 70, y: 150 },
    ],
    edges: [
      { from: 0, to: 1 },
      { from: 0, to: 2 },
      { from: 0, to: 3 },
      { from: 0, to: 4 },
      { from: 1, to: 2 },
      { from: 2, to: 3 },
      { from: 3, to: 4 },
      { from: 4, to: 1 },
    ],
  },
];

const SVG_WIDTH = 360;
const SVG_HEIGHT = 300;
const VERTEX_RADIUS = 16;

export function ChromaticPolynomialBuilder() {
  const [vertices, setVertices] = useState<Vertex[]>(PRESETS[3].vertices);
  const [edges, setEdges] = useState<Edge[]>(PRESETS[3].edges);
  const [selectedVertex, setSelectedVertex] = useState<number | null>(null);
  const [mode, setMode] = useState<'vertex' | 'edge'>('edge');
  const svgRef = useRef<SVGSVGElement>(null);

  const getMousePos = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * SVG_WIDTH,
        y: ((e.clientY - rect.top) / rect.height) * SVG_HEIGHT,
      };
    },
    []
  );

  const handleSvgClick = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (mode !== 'vertex') return;
      if ((e.target as SVGElement).closest('circle')) return;
      if (vertices.length >= 8) return;
      const pos = getMousePos(e);
      setVertices((prev) => [...prev, { id: prev.length, x: pos.x, y: pos.y }]);
    },
    [mode, vertices.length, getMousePos]
  );

  const handleVertexClick = useCallback(
    (id: number) => {
      if (mode === 'edge') {
        if (selectedVertex === null) {
          setSelectedVertex(id);
        } else if (selectedVertex !== id) {
          const exists = edges.some(
            (e) =>
              (e.from === selectedVertex && e.to === id) ||
              (e.from === id && e.to === selectedVertex)
          );
          if (!exists) {
            setEdges((prev) => [...prev, { from: selectedVertex, to: id }]);
          }
          setSelectedVertex(null);
        } else {
          setSelectedVertex(null);
        }
      }
    },
    [mode, selectedVertex, edges]
  );

  const loadPreset = useCallback((preset: PresetGraph) => {
    setVertices(preset.vertices);
    setEdges(preset.edges);
    setSelectedVertex(null);
  }, []);

  const clearGraph = useCallback(() => {
    setVertices([]);
    setEdges([]);
    setSelectedVertex(null);
  }, []);

  // Compute chromatic polynomial
  const memo = new Map<string, Polynomial>();
  const poly =
    vertices.length > 0
      ? chromaticPolynomial(vertices.length, edges, memo)
      : [0];
  const polyStr = vertices.length > 0 ? polyToString(poly) : '0';

  const tableValues = [1, 2, 3, 4, 5].map((k) => ({
    k,
    value: vertices.length > 0 ? polyEval(poly, k) : 0,
  }));

  const p4 = vertices.length > 0 ? polyEval(poly, 4) : 0;

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      {/* Controls */}
      <div className="flex flex-wrap gap-2 mb-3">
        <ToggleButton
          pressed={mode === 'vertex'}
          onPressedChange={() => { setMode('vertex'); setSelectedVertex(null); }}
          size="default"
        >
          Add Vertices
        </ToggleButton>
        <ToggleButton
          pressed={mode === 'edge'}
          onPressedChange={() => { setMode('edge'); setSelectedVertex(null); }}
          size="default"
        >
          Add Edges
        </ToggleButton>
        <ActionButton onClick={clearGraph} size="default">
          Clear
        </ActionButton>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2 mb-4">
        <span className="text-xs text-muted-foreground self-center">Presets:</span>
        {PRESETS.map((preset) => (
          <ActionButton onClick={() => loadPreset(preset)} key={preset.name}>
            {preset.name}
          </ActionButton>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* SVG Graph */}
        <div>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full border border-border rounded bg-muted/50 cursor-crosshair"
            onClick={handleSvgClick}
          >
            {/* Edges */}
            {edges.map((edge, i) => {
              const from = vertices[edge.from];
              const to = vertices[edge.to];
              if (!from || !to) return null;
              return (
                <line
                  key={`e-${i}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="#6b7280"
                  strokeWidth={2}
                  className="dark:stroke-gray-400"
                />
              );
            })}
            {/* Vertices */}
            {vertices.map((v) => (
              <g key={`v-${v.id}`} onClick={(e) => { e.stopPropagation(); handleVertexClick(v.id); }}>
                <circle
                  cx={v.x}
                  cy={v.y}
                  r={VERTEX_RADIUS}
                  fill={selectedVertex === v.id ? '#3b82f6' : '#e5e7eb'}
                  stroke={selectedVertex === v.id ? '#1d4ed8' : '#9ca3af'}
                  strokeWidth={2}
                  className="cursor-pointer hover:opacity-80 dark:fill-gray-600 dark:stroke-gray-400"
                  style={selectedVertex === v.id ? { fill: '#3b82f6', stroke: '#1d4ed8' } : {}}
                />
                <text
                  x={v.x}
                  y={v.y + 1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-xs font-bold fill-gray-700 dark:fill-gray-200 pointer-events-none select-none"
                  style={selectedVertex === v.id ? { fill: 'white' } : {}}
                >
                  {v.id}
                </text>
              </g>
            ))}
            {vertices.length === 0 && (
              <text
                x={SVG_WIDTH / 2}
                y={SVG_HEIGHT / 2}
                textAnchor="middle"
                className="text-sm fill-gray-400 dark:fill-gray-500"
              >
                {mode === 'vertex' ? 'Click to add vertices' : 'Select a preset or switch to Add Vertices'}
              </text>
            )}
          </svg>
          <p className="text-xs text-muted-foreground mt-1">
            {mode === 'vertex'
              ? `Click to add vertices (${vertices.length}/8). Switch to Add Edges to connect them.`
              : 'Click two vertices to add an edge between them.'}
          </p>
        </div>

        {/* Polynomial and Table */}
        <div>
          <div className="mb-4">
            <h4 className="text-sm font-semibold text-foreground mb-1">
              Chromatic Polynomial
            </h4>
            <div className="bg-muted/50 rounded p-3 border border-border">
              <p className="text-sm font-mono text-foreground break-all">
                P(G, k) = <MathText>{polyStr}</MathText>
              </p>
            </div>
          </div>

          <div className="mb-4">
            <h4 className="text-sm font-semibold text-foreground mb-1">
              Values of P(G, k)
            </h4>
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  <th className="border border-border px-3 py-1 bg-muted/50 text-foreground">
                    k
                  </th>
                  {tableValues.map(({ k }) => (
                    <th
                      key={k}
                      className={`border border-border px-3 py-1 text-foreground ${
                        k === 4 ? 'bg-primary/10' : 'bg-muted/50'
                      }`}
                    >
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-border px-3 py-1 bg-muted/50 text-foreground font-medium">
                    P(G, k)
                  </td>
                  {tableValues.map(({ k, value }) => (
                    <td
                      key={k}
                      className={`border border-border px-3 py-1 text-center font-mono ${
                        k === 4
                          ? 'bg-primary/10 text-module font-bold'
                          : 'text-foreground'
                      }`}
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {vertices.length > 0 && (
            <div
              className={`rounded p-3 text-sm ${
                p4 > 0
                  ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300'
                  : 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300'
              }`}
            >
              <strong>P(G, 4) = {p4}</strong>
              {p4 > 0
                ? ` -- this graph has ${p4} proper 4-colorings. The four color theorem guarantees P(G, 4) > 0 for every planar graph.`
                : ' -- this graph has no proper 4-coloring (it is not planar, or has no vertices).'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
