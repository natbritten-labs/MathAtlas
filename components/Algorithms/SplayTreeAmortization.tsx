'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  buildSplayTree,
  splay,
  treePotential,
  treeDepth,
  demonstrateSplayAmortized,
} from '@/lib/algorithms';
import type { SplayNode } from '@/lib/algorithms/amortized/splay-tree';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface TreeNodeProps {
  node: SplayNode;
  x: number;
  y: number;
  width: number;
  targetKey: number | null;
}

function TreeNodeComponent({ node, x, y, width, targetKey }: TreeNodeProps) {
  const childWidth = width / 2;
  const childY = y + 45;
  const childXOffset = width / 4;

  const isTarget = node.key === targetKey;

  return (
    <g>
      {/* Lines to children */}
      {node.left && (
        <line
          x1={x}
          y1={y + 12}
          x2={x - childXOffset}
          y2={childY - 12}
          stroke="#4b5563"
        />
      )}
      {node.right && (
        <line
          x1={x}
          y1={y + 12}
          x2={x + childXOffset}
          y2={childY - 12}
          stroke="#4b5563"
        />
      )}

      {/* Node circle */}
      <circle
        cx={x}
        cy={y}
        r={14}
        fill={isTarget ? '#10b981' : '#1f2937'}
        stroke={isTarget ? '#34d399' : '#6b7280'}
        strokeWidth={isTarget ? 2 : 1}
      />
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        fill="white"
        fontSize="10"
        fontWeight="bold"
      >
        {node.key}
      </text>

      {/* Size indicator */}
      <text
        x={x}
        y={y - 18}
        textAnchor="middle"
        fill="#9ca3af"
        fontSize="8"
      >
        s={node.size}
      </text>

      {/* Render children */}
      {node.left && (
        <TreeNodeComponent
          node={node.left}
          x={x - childXOffset}
          y={childY}
          width={childWidth}
          targetKey={targetKey}
        />
      )}
      {node.right && (
        <TreeNodeComponent
          node={node.right}
          x={x + childXOffset}
          y={childY}
          width={childWidth}
          targetKey={targetKey}
        />
      )}
    </g>
  );
}

export function SplayTreeAmortization() {
  const [values] = useState([1, 2, 3, 4, 5, 6, 7]);
  const [tree, setTree] = useState<SplayNode | null>(() => buildSplayTree(values));
  const [accessHistory, setAccessHistory] = useState<number[]>([]);
  const [lastAccess, setLastAccess] = useState<number | null>(null);

  const potential = useMemo(() => treePotential(tree), [tree]);
  const depth = useMemo(() => treeDepth(tree), [tree]);

  const accessNode = useCallback((key: number) => {
    const result = splay(tree, key);
    setTree(result.root);
    setAccessHistory(prev => [...prev, key]);
    setLastAccess(key);
  }, [tree]);

  const resetTree = useCallback(() => {
    setTree(buildSplayTree(values));
    setAccessHistory([]);
    setLastAccess(null);
  }, [values]);

  // Demonstrate amortized analysis
  const amortizedDemo = useMemo(() => {
    const seq = accessHistory.length > 0 ? accessHistory : [4, 2, 6, 1, 7, 3, 5];
    return demonstrateSplayAmortized(values, seq);
  }, [values, accessHistory]);

  // Calculate SVG dimensions
  const svgHeight = Math.min(250, 40 + depth * 50);

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Explanation */}
      <div className="bg-gray-800 rounded p-3 border border-gray-700">
        <h4 className="text-sm font-bold text-white mb-2">
          Potential Function: Φ = Σ rank(x) = Σ ⌊log₂(size(x))⌋
        </h4>
        <p className="text-sm text-gray-300">
          Each node&apos;s rank depends on its subtree size. Splaying moves accessed nodes
          to the root, restructuring the tree. Heavy nodes near leaves contribute more
          to potential than when at the root.
        </p>
      </div>

      {/* Tree visualization */}
      <div className="flex justify-center overflow-x-auto">
        <svg width={500} height={svgHeight} className="bg-gray-950 rounded">
          {tree && (
            <TreeNodeComponent
              node={tree}
              x={250}
              y={30}
              width={450}
              targetKey={lastAccess}
            />
          )}
          {!tree && (
            <text x={250} y={100} textAnchor="middle" fill="#6b7280">
              Empty tree
            </text>
          )}
        </svg>
      </div>

      {/* Access controls */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-sm text-gray-400">Click a node to splay it to the root:</span>
          <ActionButton onClick={resetTree} size="default">
            Reset Tree
          </ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          {values.map(v => (
            <ToggleButton
              pressed={lastAccess === v}
              onPressedChange={() => accessNode(v)}
              tone="emerald"
              size="default"
              key={v}
              className="font-bold"
            >
              {v}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Current stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Potential Φ</div>
          <div className="text-2xl font-bold text-purple-400">{potential}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Tree Depth</div>
          <div className="text-2xl font-bold text-blue-400">{depth}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Accesses</div>
          <div className="text-2xl font-bold text-emerald-400">{accessHistory.length}</div>
        </div>
      </div>

      {/* Access history */}
      {accessHistory.length > 0 && (
        <div className="bg-gray-800 rounded p-3">
          <h4 className="text-sm font-medium text-white mb-2">Access Sequence</h4>
          <div className="flex flex-wrap gap-1">
            {accessHistory.map((v, i) => (
              <span
                key={i}
                className="px-2 py-0.5 bg-gray-700 text-gray-300 text-sm rounded"
              >
                {v}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Amortized analysis table */}
      <details className="bg-gray-800 rounded p-3">
        <summary className="cursor-pointer text-sm text-gray-300 hover:text-white">
          Show Amortized Analysis
        </summary>
        <div className="mt-3">
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div className="text-center">
              <div className="text-xs text-gray-400">Total Actual Cost</div>
              <div className="text-xl font-bold text-amber-400">{amortizedDemo.totalActual}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-gray-400">Total Amortized Cost</div>
              <div className="text-xl font-bold text-emerald-400">
                <MathText>{amortizedDemo.totalAmortized.toFixed(1)}</MathText>
              </div>
            </div>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-400">
                <th className="text-left px-2">Access</th>
                <th className="text-right px-2">Rotations</th>
                <th className="text-right px-2">Φ before</th>
                <th className="text-right px-2">Φ after</th>
                <th className="text-right px-2">Amortized</th>
              </tr>
            </thead>
            <tbody>
              {amortizedDemo.operations.map((op, i) => (
                <tr key={i}>
                  <td className="text-left px-2 text-white">{op.node}</td>
                  <td className="text-right px-2 text-amber-400">{op.rotations}</td>
                  <td className="text-right px-2 text-gray-400"><MathText>{op.potentialBefore.toFixed(1)}</MathText></td>
                  <td className="text-right px-2 text-gray-400"><MathText>{op.potentialAfter.toFixed(1)}</MathText></td>
                  <td className="text-right px-2 text-emerald-400"><MathText>{op.amortizedCost.toFixed(1)}</MathText></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      {/* Key insight */}
      <div className="bg-purple-900/30 rounded p-3 text-sm">
        <p className="text-purple-400 font-bold">Why O(log n) Amortized?</p>
        <p className="text-gray-300">
          The Access Lemma proves that splaying has amortized cost ≤ 3(rank(root) - rank(x)) + 1.
          Since rank(root) = O(log n) and rank(x) ≥ 0, each access costs O(log n) amortized.
        </p>
      </div>
    </div>
  );
}
