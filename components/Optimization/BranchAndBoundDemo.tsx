'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface BnBNode {
  id: number;
  parentId: number | null;
  label: string;
  bound: number;
  solution: { x: number; y: number } | null;
  isInteger: boolean;
  pruned: boolean;
  prunedReason?: 'infeasible' | 'bound';
  expanded: boolean;
  branchVar: string;
  branchDir: string;
}

// LP: max 5x+4y s.t. x+y<=5, 10x+6y<=45, x,y>=0
// LP relaxation at root: x=3.75, y=1.25, obj=23.75
// Branch on y (fractional): y<=1 and y>=2
// y<=1: x=3.9, y=1, obj=23.5 -> branch x: x<=3 -> (3,1)=19, x>=4 -> (4,5/6)=23.33 frac
// y>=2: x=3, y=2, obj=23 -> integer! incumbent=23
// x>=4,y<=1: (4,5/6)=23.33 -> branch y<=0: (4.5,0)=22.5 < 23, pruned by bound
//                             y>=1: x>=4 forces 10x+6y>=46 > 45, infeasible
// ILP optimum: (3,2) with value 23.

const TREE_NODES: BnBNode[] = [
  { id: 0, parentId: null, label: 'Root LP', bound: 23.75, solution: { x: 3.75, y: 1.25 }, isInteger: false, pruned: false, expanded: false, branchVar: '', branchDir: '' },
  { id: 1, parentId: 0, label: 'y \u2264 1', bound: 23.5, solution: { x: 3.9, y: 1 }, isInteger: false, pruned: false, expanded: false, branchVar: 'y', branchDir: '\u2264 1' },
  { id: 2, parentId: 0, label: 'y \u2265 2', bound: 23.0, solution: { x: 3, y: 2 }, isInteger: true, pruned: false, expanded: false, branchVar: 'y', branchDir: '\u2265 2' },
  { id: 3, parentId: 1, label: 'x \u2264 3', bound: 19.0, solution: { x: 3, y: 1 }, isInteger: true, pruned: false, expanded: false, branchVar: 'x', branchDir: '\u2264 3' },
  { id: 4, parentId: 1, label: 'x \u2265 4', bound: 23.33, solution: { x: 4, y: 0.833 }, isInteger: false, pruned: false, expanded: false, branchVar: 'x', branchDir: '\u2265 4' },
  { id: 5, parentId: 4, label: 'y \u2264 0', bound: 22.5, solution: { x: 4.5, y: 0 }, isInteger: false, pruned: true, prunedReason: 'bound', expanded: false, branchVar: 'y', branchDir: '\u2264 0' },
  { id: 6, parentId: 4, label: 'y \u2265 1', bound: 0, solution: null, isInteger: false, pruned: true, prunedReason: 'infeasible', expanded: false, branchVar: 'y', branchDir: '\u2265 1' },
];

// Reveal order: root, then children pairs
const REVEAL_ORDER = [0, 1, 2, 3, 4, 5, 6];

const SVG_W = 620;
const SVG_H = 380;

function nodePosition(id: number): { x: number; y: number } {
  const positions: Record<number, { x: number; y: number }> = {
    0: { x: 310, y: 45 },
    1: { x: 170, y: 135 },
    2: { x: 450, y: 135 },
    3: { x: 90, y: 235 },
    4: { x: 250, y: 235 },
    5: { x: 190, y: 330 },
    6: { x: 310, y: 330 },
  };
  return positions[id] || { x: 0, y: 0 };
}

export function BranchAndBoundDemo() {
  const [revealStep, setRevealStep] = useState(0);

  const visibleIds = useMemo(
    () => new Set(REVEAL_ORDER.slice(0, revealStep + 1)),
    [revealStep],
  );

  const bestInteger = useMemo(() => {
    let best = -Infinity;
    for (const id of visibleIds) {
      const node = TREE_NODES[id];
      if (node.isInteger && node.solution !== null && node.bound > best) {
        best = node.bound;
      }
    }
    return best === -Infinity ? null : best;
  }, [visibleIds]);

  const currentNodeId = REVEAL_ORDER[revealStep];
  const currentNode = TREE_NODES[currentNodeId];
  const isComplete = revealStep >= REVEAL_ORDER.length - 1;

  const handleNext = useCallback(() => {
    setRevealStep((prev) => Math.min(prev + 1, REVEAL_ORDER.length - 1));
  }, []);

  const handleReset = useCallback(() => {
    setRevealStep(0);
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full" style={{ maxWidth: SVG_W }}>
        <rect width={SVG_W} height={SVG_H} fill="#0a0a1a" />

        {/* Edges */}
        {TREE_NODES.map((node) => {
          if (node.parentId === null) return null;
          if (!visibleIds.has(node.id) || !visibleIds.has(node.parentId)) return null;
          const from = nodePosition(node.parentId);
          const to = nodePosition(node.id);
          const parentNode = TREE_NODES[node.parentId];
          const isPruned = node.pruned || (parentNode && parentNode.pruned);
          return (
            <line
              key={`edge-${node.id}`}
              x1={from.x}
              y1={from.y + 20}
              x2={to.x}
              y2={to.y - 20}
              stroke={isPruned ? '#4b5563' : '#818cf8'}
              strokeWidth={isPruned ? 1 : 2}
              strokeDasharray={isPruned ? '4,3' : undefined}
            />
          );
        })}

        {/* Branch labels on edges */}
        {TREE_NODES.map((node) => {
          if (node.parentId === null) return null;
          if (!visibleIds.has(node.id)) return null;
          const from = nodePosition(node.parentId);
          const to = nodePosition(node.id);
          const mx = (from.x + to.x) / 2;
          const my = (from.y + to.y) / 2;
          const offset = to.x < from.x ? -12 : 12;
          return (
            <text
              key={`lbl-${node.id}`}
              x={mx + offset}
              y={my}
              fill="#a5b4fc"
              fontSize={10}
              textAnchor="middle"
            >
              {node.branchDir}
            </text>
          );
        })}

        {/* Nodes */}
        {TREE_NODES.filter((n) => visibleIds.has(n.id)).map((node) => {
          const pos = nodePosition(node.id);
          const isCurrent = node.id === currentNodeId;
          const isOptimal = isComplete && node.isInteger && bestInteger !== null && node.bound === bestInteger;

          const fillColor = node.pruned
            ? '#374151'
            : node.isInteger
              ? isOptimal ? '#16a34a' : '#059669'
              : isCurrent ? '#6366f1' : '#4f46e5';

          const strokeColor = isCurrent ? '#fff' : node.pruned ? '#6b7280' : '#a5b4fc';

          return (
            <g key={`node-${node.id}`}>
              <rect
                x={pos.x - 55}
                y={pos.y - 18}
                width={110}
                height={36}
                rx={6}
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={isCurrent ? 2.5 : 1.5}
                opacity={node.pruned ? 0.5 : 1}
              />
              <text x={pos.x} y={pos.y - 3} fill="#fff" fontSize={11} fontWeight="bold" textAnchor="middle">
                {node.label}
              </text>
              <text x={pos.x} y={pos.y + 11} fill="#e2e8f0" fontSize={9} textAnchor="middle">
                {node.pruned && node.prunedReason === 'infeasible'
                  ? 'Infeasible'
                  : node.solution
                    ? `(${node.solution.x}, ${node.solution.y}) = ${node.bound}`
                    : ''}
              </text>
              {node.isInteger && !node.pruned && (
                <text x={pos.x + 58} y={pos.y - 10} fill="#4ade80" fontSize={9} fontWeight="bold">INT</text>
              )}
              {node.pruned && (
                <text x={pos.x + 58} y={pos.y - 10} fill="#ef4444" fontSize={9} fontWeight="bold">X</text>
              )}
            </g>
          );
        })}
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="text-sm text-foreground/80">
            <span className="font-medium">Problem:</span> max 5x + 4y, s.t. x+y &le; 5, 10x+6y &le; 45, x,y &ge; 0 integer
          </div>
          <div className="text-sm font-bold text-indigo-500">
            Best integer: {bestInteger !== null ? bestInteger : '--'}
          </div>
        </div>

        {!isComplete && (
          <div className="p-2 rounded bg-primary/10 text-sm text-indigo-800 dark:text-indigo-200">
            {currentNode.pruned
              ? currentNode.prunedReason === 'bound'
                ? `Node "${currentNode.label}" has bound ${currentNode.bound} below the best integer ${bestInteger} -- pruned by bound.`
                : `Node "${currentNode.label}" is infeasible -- pruned.`
              : currentNode.isInteger
                ? `Node "${currentNode.label}" has integer solution (${currentNode.solution?.x}, ${currentNode.solution?.y}) with value ${currentNode.bound}.`
                : `Node "${currentNode.label}" has fractional solution. Bound = ${currentNode.bound}. Branch needed.`}
          </div>
        )}

        {isComplete && (
          <div className="p-2 rounded bg-green-50 dark:bg-green-900/30 text-sm font-medium text-green-800 dark:text-green-200">
            Optimal integer solution found: x=3, y=2 with value {bestInteger} (after exploring {REVEAL_ORDER.length} nodes).
          </div>
        )}

        <div className="flex items-center gap-3">
          <ActionButton primary size="default" onClick={handleNext} disabled={isComplete}>
            Next Step
          </ActionButton>
          <ActionButton onClick={handleReset} size="default">
            Reset
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            Step {revealStep + 1} of {REVEAL_ORDER.length}
          </span>
        </div>
      </div>
    </div>
  );
}
