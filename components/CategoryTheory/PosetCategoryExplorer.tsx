'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface PosetNode {
  id: string;
  label: string;
  x: number;
  y: number;
}

/**
 * Demo 5: Poset Category Explorer
 * Hasse diagrams, transitive closure toggle
 */
export function PosetCategoryExplorer() {
  const [showTransitive, setShowTransitive] = useState(false);
  const [selectedPoset, setSelectedPoset] = useState(0);

  const posets: {
    name: string;
    nodes: PosetNode[];
    edges: [string, string][];
    transitiveEdges: [string, string][];
  }[] = [
    {
      name: 'Divisors of 12',
      nodes: [
        { id: '1', label: '1', x: 180, y: 210 },
        { id: '2', label: '2', x: 100, y: 150 },
        { id: '3', label: '3', x: 260, y: 150 },
        { id: '4', label: '4', x: 60, y: 90 },
        { id: '6', label: '6', x: 180, y: 90 },
        { id: '12', label: '12', x: 180, y: 30 },
      ],
      edges: [
        ['1', '2'], ['1', '3'], ['2', '4'], ['2', '6'], ['3', '6'], ['4', '12'], ['6', '12'],
      ],
      transitiveEdges: [
        ['1', '4'], ['1', '6'], ['1', '12'], ['2', '12'], ['3', '12'],
      ],
    },
    {
      name: 'Subsets of {a,b}',
      nodes: [
        { id: '∅', label: '∅', x: 180, y: 200 },
        { id: '{a}', label: '{a}', x: 100, y: 120 },
        { id: '{b}', label: '{b}', x: 260, y: 120 },
        { id: '{a,b}', label: '{a,b}', x: 180, y: 40 },
      ],
      edges: [
        ['∅', '{a}'], ['∅', '{b}'], ['{a}', '{a,b}'], ['{b}', '{a,b}'],
      ],
      transitiveEdges: [
        ['∅', '{a,b}'],
      ],
    },
  ];

  const poset = posets[selectedPoset];
  const getNode = (id: string) => poset.nodes.find(n => n.id === id);

  const allEdges = showTransitive
    ? [...poset.edges, ...poset.transitiveEdges]
    : poset.edges;

  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {posets.map((p, i) => (
          <ToggleButton
            pressed={selectedPoset === i}
            onPressedChange={() => setSelectedPoset(i)}
            size="default"
            key={i}
          >
            {p.name}
          </ToggleButton>
        ))}
        <ToggleButton
          pressed={showTransitive}
          onPressedChange={() => setShowTransitive(!showTransitive)}
          tone="amber"
          size="default"
        >
          {showTransitive ? 'Hide' : 'Show'} Transitive Closure
        </ToggleButton>
      </div>

      <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox="0 0 360 240" className="w-full h-auto">
          <defs>
            <marker id="posetArrow" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="6" markerHeight="4" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-indigo-500" />
            </marker>
            <marker id="posetArrowT" viewBox="0 0 10 7" refX="10" refY="3.5"
              markerWidth="6" markerHeight="4" orient="auto-start-reverse">
              <polygon points="0 0, 10 3.5, 0 7" className="fill-amber-500" />
            </marker>
          </defs>

          {/* Edges (arrows pointing up = a ≤ b) */}
          {allEdges.map(([fromId, toId], i) => {
            const from = getNode(fromId);
            const to = getNode(toId);
            if (!from || !to) return null;
            const isTransitive = poset.transitiveEdges.some(([a, b]) => a === fromId && b === toId);
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const len = Math.hypot(dx, dy);
            const nx = dx / len;
            const ny = dy / len;
            return (
              <line key={i}
                x1={from.x + nx * 18} y1={from.y + ny * 18}
                x2={to.x - nx * 18} y2={to.y - ny * 18}
                className={isTransitive ? 'stroke-amber-400' : 'stroke-indigo-400'}
                strokeWidth={isTransitive ? 1.5 : 2}
                strokeDasharray={isTransitive ? '4,3' : 'none'}
                markerEnd={isTransitive ? 'url(#posetArrowT)' : 'url(#posetArrow)'} />
            );
          })}

          {/* Nodes */}
          {poset.nodes.map(n => (
            <g key={n.id}>
              <circle cx={n.x} cy={n.y} r={16} className="fill-indigo-500 stroke-indigo-700" strokeWidth="1.5" />
              <text x={n.x} y={n.y + 4} textAnchor="middle" className="fill-white text-[10px] font-bold">
                {n.label}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="text-center text-sm text-muted-foreground mb-4">
        Arrows: <span className="text-indigo-600">covering relations</span>
        {showTransitive && <span className="text-amber-500 ml-3">+ transitive (dashed)</span>}
        &nbsp;| Total morphisms: <strong>{poset.edges.length + poset.transitiveEdges.length + poset.nodes.length}</strong> (incl. identities)
      </div>

    </div>
  );
}
