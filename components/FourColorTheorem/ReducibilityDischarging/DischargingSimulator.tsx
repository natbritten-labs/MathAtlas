'use client';

import React, { useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface GraphVertex {
  x: number;
  y: number;
  degree: number;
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

const PRESET_GRAPH: PresetGraph = {
  name: 'Icosahedron-like planar graph',
  vertices: [
    { x: 250, y: 40, degree: 0 },
    { x: 400, y: 100, degree: 0 },
    { x: 450, y: 220, degree: 0 },
    { x: 350, y: 330, degree: 0 },
    { x: 150, y: 330, degree: 0 },
    { x: 50, y: 220, degree: 0 },
    { x: 100, y: 100, degree: 0 },
    { x: 250, y: 130, degree: 0 },
    { x: 330, y: 210, degree: 0 },
    { x: 250, y: 280, degree: 0 },
    { x: 170, y: 210, degree: 0 },
    { x: 250, y: 200, degree: 0 },
  ],
  edges: [
    { from: 0, to: 1 },
    { from: 1, to: 2 },
    { from: 2, to: 3 },
    { from: 3, to: 4 },
    { from: 4, to: 5 },
    { from: 5, to: 6 },
    { from: 6, to: 0 },
    { from: 0, to: 7 },
    { from: 1, to: 7 },
    { from: 1, to: 8 },
    { from: 2, to: 8 },
    { from: 3, to: 9 },
    { from: 4, to: 9 },
    { from: 4, to: 10 },
    { from: 5, to: 10 },
    { from: 6, to: 10 },
    { from: 6, to: 7 },
    { from: 7, to: 8 },
    { from: 7, to: 11 },
    { from: 8, to: 9 },
    { from: 8, to: 11 },
    { from: 9, to: 10 },
    { from: 9, to: 11 },
    { from: 10, to: 11 },
    { from: 2, to: 9 },
    { from: 7, to: 10 },
  ],
};

function initCharges(degrees: number[]): number[] {
  return degrees.map((d) => 6 - d);
}

export function DischargingSimulator() {
  const graph = PRESET_GRAPH;
  const vertexCount = graph.vertices.length;
  const degrees = computeDegrees(vertexCount, graph.edges);
  const adjacency = buildAdjacency(vertexCount, graph.edges);

  const [charges, setCharges] = useState<number[]>(() => initCharges(degrees));
  const [appliedRules, setAppliedRules] = useState<Set<number>>(new Set());
  const [animatingEdges, setAnimatingEdges] = useState<
    { from: number; to: number; amount: number }[]
  >([]);

  const totalCharge = charges.reduce((sum, c) => sum + c, 0);

  const handleReset = () => {
    setCharges(initCharges(degrees));
    setAppliedRules(new Set());
    setAnimatingEdges([]);
  };

  const applyRule = useCallback(
    (ruleId: number) => {
      if (appliedRules.has(ruleId)) return;

      const newCharges = [...charges];
      const transfers: { from: number; to: number; amount: number }[] = [];

      if (ruleId === 1) {
        // Rule 1: Each vertex of degree >= 6 sends 1/5 charge to each degree-5 neighbor
        for (let v = 0; v < vertexCount; v++) {
          if (degrees[v] >= 6) {
            for (const neighbor of adjacency[v]) {
              if (degrees[neighbor] === 5) {
                const amount = 1 / 5;
                newCharges[v] -= amount;
                newCharges[neighbor] += amount;
                transfers.push({ from: v, to: neighbor, amount });
              }
            }
          }
        }
      } else if (ruleId === 2) {
        // Rule 2: Each vertex of degree >= 7 sends 1/3 charge to each degree-5 neighbor
        for (let v = 0; v < vertexCount; v++) {
          if (degrees[v] >= 7) {
            for (const neighbor of adjacency[v]) {
              if (degrees[neighbor] === 5) {
                const amount = 1 / 3;
                newCharges[v] -= amount;
                newCharges[neighbor] += amount;
                transfers.push({ from: v, to: neighbor, amount });
              }
            }
          }
        }
      }

      setAnimatingEdges(transfers);
      setCharges(newCharges);
      setAppliedRules((prev) => new Set(prev).add(ruleId));

      setTimeout(() => setAnimatingEdges([]), 2000);
    },
    [charges, appliedRules, degrees, adjacency, vertexCount]
  );

  const chargeColor = (charge: number): string => {
    if (charge > 0.01) return '#3b82f6';
    if (charge < -0.01) return '#ef4444';
    return '#6b7280';
  };

  const chargeBg = (charge: number): string => {
    if (charge > 0.01) return '#dbeafe';
    if (charge < -0.01) return '#fee2e2';
    return '#f3f4f6';
  };


  const formatCharge = (c: number): string => {
    const rounded = Math.round(c * 100) / 100;
    if (rounded === Math.floor(rounded)) return rounded.toString();
    return rounded.toFixed(2);
  };

  return (
    <div className="bg-card rounded-xl shadow-md p-6">
      {/* Controls */}
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <ActionButton
          primary
          size="default"
          onClick={() => applyRule(1)}
          disabled={appliedRules.has(1)}
        >
          Rule 1: deg-6+ sends 1/5 to deg-5 neighbors
        </ActionButton>
        <ActionButton
          primary
          size="default"
          onClick={() => applyRule(2)}
          disabled={appliedRules.has(2)}
        >
          Rule 2: deg-7+ sends 1/3 to deg-5 neighbors
        </ActionButton>
        <ActionButton onClick={handleReset} size="default" className="ml-auto">
          Reset
        </ActionButton>
      </div>

      {/* Total charge */}
      <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex items-center justify-between">
        <span className="text-sm font-medium text-foreground/80">
          Total charge (6V - 2E, by Euler&apos;s formula at least 12):
        </span>
        <span className="text-lg font-bold text-module">
          {formatCharge(totalCharge)}
        </span>
      </div>

      {/* Charge table */}
      <div className="mb-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
        {charges.map((charge, idx) => (
          <div
            key={`charge-${idx}`}
            className="text-center p-2 rounded-lg transition-all duration-500"
            style={{
              backgroundColor: chargeBg(charge),
            }}
          >
            <div className="text-xs text-muted-foreground">
              v{idx} (deg {degrees[idx]})
            </div>
            <div
              className="text-sm font-bold transition-colors duration-500"
              style={{ color: chargeColor(charge) }}
            >
              {formatCharge(charge)}
            </div>
          </div>
        ))}
      </div>

      {/* SVG Graph */}
      <div className="w-full overflow-hidden rounded-lg border border-border">
        <svg viewBox="0 0 500 370" className="w-full h-auto bg-card">
          <defs>
            <style>{`
              @keyframes charge-flow {
                0% { stroke-dashoffset: 20; opacity: 0; }
                20% { opacity: 1; }
                80% { opacity: 1; }
                100% { stroke-dashoffset: 0; opacity: 0; }
              }
              .charge-transfer {
                animation: charge-flow 2s ease-in-out;
                stroke-dasharray: 4 4;
              }
            `}</style>
          </defs>

          {/* Edges */}
          {graph.edges.map((edge, idx) => (
            <line
              key={`edge-${idx}`}
              x1={graph.vertices[edge.from].x}
              y1={graph.vertices[edge.from].y}
              x2={graph.vertices[edge.to].x}
              y2={graph.vertices[edge.to].y}
              stroke="#d1d5db"
              strokeWidth={1.5}
              className="dark:stroke-gray-600"
            />
          ))}

          {/* Animated transfer lines */}
          {animatingEdges.map((transfer, idx) => (
            <line
              key={`transfer-${idx}`}
              x1={graph.vertices[transfer.from].x}
              y1={graph.vertices[transfer.from].y}
              x2={graph.vertices[transfer.to].x}
              y2={graph.vertices[transfer.to].y}
              stroke="#3b82f6"
              strokeWidth={3}
              className="charge-transfer"
            />
          ))}

          {/* Vertices */}
          {graph.vertices.map((vertex, idx) => {
            const charge = charges[idx];
            const color = chargeColor(charge);

            return (
              <g key={`vertex-${idx}`}>
                <circle
                  cx={vertex.x}
                  cy={vertex.y}
                  r={18}
                  fill={color}
                  stroke="#374151"
                  strokeWidth={2}
                  className="transition-all duration-500"
                />
                <text
                  x={vertex.x}
                  y={vertex.y - 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-[10px] font-bold pointer-events-none select-none"
                  fill="white"
                >
                  d={degrees[idx]}
                </text>
                <text
                  x={vertex.x}
                  y={vertex.y + 9}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-[8px] pointer-events-none select-none"
                  fill="rgba(255,255,255,0.8)"
                >
                  {formatCharge(charge)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Each vertex starts with charge 6 - degree. Blue = positive charge, red = negative,
        gray = zero. Apply discharging rules to redistribute charge. The total charge equals
        6V - 2E, which Euler&apos;s formula makes at least 12 for any planar graph (exactly 12
        for triangulations), so positive charge must exist somewhere, forcing certain
        low-degree configurations to appear.
      </p>
    </div>
  );
}
