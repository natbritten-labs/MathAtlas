'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface LatticeNode {
  id: string;
  label: string;
  level: number; // 0 = bottom, higher = top
  x: number;     // 0..1
}

interface LatticeExample {
  id: string;
  title: string;
  fieldNodes: LatticeNode[];
  fieldEdges: [string, string][];
  subgroupNodes: LatticeNode[];
  subgroupEdges: [string, string][];
  correspondence: [string, string][]; // [fieldId, subgroupId]
}

const EXAMPLES: LatticeExample[] = [
  {
    id: 'sqrt2-sqrt3',
    title: 'Q(√2, √3) / Q',
    fieldNodes: [
      { id: 'Q', label: 'Q', level: 0, x: 0.5 },
      { id: 'Q2', label: 'Q(√2)', level: 1, x: 0.2 },
      { id: 'Q3', label: 'Q(√3)', level: 1, x: 0.5 },
      { id: 'Q6', label: 'Q(√6)', level: 1, x: 0.8 },
      { id: 'top', label: 'Q(√2,√3)', level: 2, x: 0.5 },
    ],
    fieldEdges: [['Q', 'Q2'], ['Q', 'Q3'], ['Q', 'Q6'], ['Q2', 'top'], ['Q3', 'top'], ['Q6', 'top']],
    subgroupNodes: [
      { id: 'G', label: 'G = V₄', level: 2, x: 0.5 },
      { id: 'Hs', label: '<σ>', level: 1, x: 0.2 },
      { id: 'Ht', label: '<τ>', level: 1, x: 0.5 },
      { id: 'Hst', label: '<σ·τ>', level: 1, x: 0.8 },
      { id: 'e', label: '{e}', level: 0, x: 0.5 },
    ],
    subgroupEdges: [['e', 'Hs'], ['e', 'Ht'], ['e', 'Hst'], ['Hs', 'G'], ['Ht', 'G'], ['Hst', 'G']],
    correspondence: [['Q', 'G'], ['Q2', 'Ht'], ['Q3', 'Hs'], ['Q6', 'Hst'], ['top', 'e']],
  },
  {
    id: 'x3-2',
    title: 'Splitting field of x³ - 2',
    fieldNodes: [
      { id: 'Q', label: 'Q', level: 0, x: 0.5 },
      { id: 'Qcbrt', label: 'Q(∛2)', level: 1, x: 0.25 },
      { id: 'Qomega', label: 'Q(ω)', level: 1, x: 0.75 },
      { id: 'top', label: 'Q(∛2, ω)', level: 2, x: 0.5 },
    ],
    fieldEdges: [['Q', 'Qcbrt'], ['Q', 'Qomega'], ['Qcbrt', 'top'], ['Qomega', 'top']],
    subgroupNodes: [
      { id: 'G', label: 'S₃', level: 2, x: 0.5 },
      { id: 'A3', label: 'A₃ = <r>', level: 1, x: 0.25 },
      { id: 'Hs', label: '<s>', level: 1, x: 0.75 },
      { id: 'e', label: '{e}', level: 0, x: 0.5 },
    ],
    subgroupEdges: [['e', 'A3'], ['e', 'Hs'], ['A3', 'G'], ['Hs', 'G']],
    correspondence: [['Q', 'G'], ['Qcbrt', 'Hs'], ['Qomega', 'A3'], ['top', 'e']],
  },
  {
    id: 'ζ7',
    title: 'Q(ζ₇) / Q',
    fieldNodes: [
      { id: 'Q', label: 'Q', level: 0, x: 0.5 },
      { id: 'Q3', label: 'Q(ζ₇ + ζ₇⁶)', level: 1, x: 0.25 },
      { id: 'Q2', label: 'Q(ζ₇ + ζ₇² + ζ₇⁴)', level: 1, x: 0.75 },
      { id: 'top', label: 'Q(ζ₇)', level: 2, x: 0.5 },
    ],
    fieldEdges: [['Q', 'Q3'], ['Q', 'Q2'], ['Q3', 'top'], ['Q2', 'top']],
    subgroupNodes: [
      { id: 'G', label: '(Z/7Z)*', level: 2, x: 0.5 },
      { id: 'H2', label: '<2> = {1,2,4}', level: 1, x: 0.25 },
      { id: 'H6', label: '<6> = {1,6}', level: 1, x: 0.75 },
      { id: 'e', label: '{1}', level: 0, x: 0.5 },
    ],
    subgroupEdges: [['e', 'H2'], ['e', 'H6'], ['H2', 'G'], ['H6', 'G']],
    correspondence: [['Q', 'G'], ['Q3', 'H6'], ['Q2', 'H2'], ['top', 'e']],
  },
];

function LatticePanel({
  title,
  nodes,
  edges,
  highlightId,
  onNodeClick,
  color,
}: {
  title: string;
  nodes: LatticeNode[];
  edges: [string, string][];
  highlightId: string | null;
  onNodeClick: (id: string) => void;
  color: string;
}) {
  const w = 240;
  const h = 220;
  const pad = { top: 30, bottom: 30, left: 20, right: 20 };

  const maxLevel = Math.max(...nodes.map((n) => n.level));

  function pos(node: LatticeNode) {
    return {
      x: pad.left + node.x * (w - pad.left - pad.right),
      y: pad.top + (1 - node.level / Math.max(maxLevel, 1)) * (h - pad.top - pad.bottom),
    };
  }

  return (
    <div>
      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 text-center">
        {title}
      </h4>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ maxHeight: 220 }}>
        {/* Edges */}
        {edges.map(([from, to], i) => {
          const fromNode = nodes.find((n) => n.id === from);
          const toNode = nodes.find((n) => n.id === to);
          if (!fromNode || !toNode) return null;
          const p1 = pos(fromNode);
          const p2 = pos(toNode);
          const isHighlighted =
            highlightId && (from === highlightId || to === highlightId);
          return (
            <line
              key={i}
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={isHighlighted ? color : '#d1d5db'}
              strokeWidth={isHighlighted ? 2 : 1}
              className="dark:stroke-gray-600"
            />
          );
        })}

        {/* Nodes */}
        {nodes.map((node) => {
          const p = pos(node);
          const isHighlighted = highlightId === node.id;
          return (
            <g
              key={node.id}
              onClick={() => onNodeClick(node.id)}
              className="cursor-pointer"
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={isHighlighted ? 8 : 6}
                fill={isHighlighted ? color : '#9ca3af'}
                className={isHighlighted ? '' : 'dark:fill-gray-500'}
              />
              <text
                x={p.x}
                y={p.y - 12}
                textAnchor="middle"
                fontSize={9}
                fontFamily="ui-monospace, monospace"
                fill={isHighlighted ? color : '#6b7280'}
                fontWeight={isHighlighted ? 'bold' : 'normal'}
                className="dark:fill-gray-400"
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function DualLatticeExplorer() {
  const [exampleIdx, setExampleIdx] = useState(0);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [selectedSubgroupId, setSelectedSubgroupId] = useState<string | null>(null);

  const example = EXAMPLES[exampleIdx];

  const correspondingSubgroup = useMemo(() => {
    if (!selectedFieldId) return null;
    const pair = example.correspondence.find(([fid]) => fid === selectedFieldId);
    return pair ? pair[1] : null;
  }, [selectedFieldId, example]);

  const correspondingField = useMemo(() => {
    if (!selectedSubgroupId) return null;
    const pair = example.correspondence.find(([, sid]) => sid === selectedSubgroupId);
    return pair ? pair[0] : null;
  }, [selectedSubgroupId, example]);

  function handleFieldClick(id: string) {
    setSelectedFieldId(id);
    setSelectedSubgroupId(null);
  }

  function handleSubgroupClick(id: string) {
    setSelectedSubgroupId(id);
    setSelectedFieldId(null);
  }

  const highlightedField = selectedFieldId || correspondingField;
  const highlightedSubgroup = selectedSubgroupId || correspondingSubgroup;

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2 mb-2">
          {EXAMPLES.map((ex, i) => (
            <ToggleButton
              pressed={i === exampleIdx}
              onPressedChange={() => {
                setExampleIdx(i);
                setSelectedFieldId(null);
                setSelectedSubgroupId(null);
              }}
              key={ex.id}
            >
              {ex.title}
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Click any node to see its correspondent. Notice the order-reversing nature of the bijection.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-0 divide-x divide-border p-4">
        <LatticePanel
          title="Field Lattice"
          nodes={example.fieldNodes}
          edges={example.fieldEdges}
          highlightId={highlightedField}
          onNodeClick={handleFieldClick}
          color="#8b5cf6"
        />
        <LatticePanel
          title="Subgroup Lattice"
          nodes={example.subgroupNodes}
          edges={example.subgroupEdges}
          highlightId={highlightedSubgroup}
          onNodeClick={handleSubgroupClick}
          color="#ec4899"
        />
      </div>

      {(highlightedField && highlightedSubgroup) && (
        <div className="px-4 pb-4">
          <div className="bg-primary/10 rounded-lg p-3 text-center text-sm">
            <span className="font-mono text-module">
              {example.fieldNodes.find((n) => n.id === highlightedField)?.label}
            </span>
            <span className="mx-3 text-gray-400">&#8596;</span>
            <span className="font-mono text-pink-700 dark:text-pink-300">
              {example.subgroupNodes.find((n) => n.id === highlightedSubgroup)?.label}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
