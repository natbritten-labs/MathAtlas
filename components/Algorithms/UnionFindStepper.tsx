'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  createUnionFind,
  unionByRank,
  findWithPath,
  countSets,
  getAllSets,
  maxTreeHeight,
} from '@/lib/algorithms';
import type { UnionFindState } from '@/lib/algorithms/structures/union-find';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function UnionFindStepper() {
  const [n] = useState(10);
  const [state, setState] = useState<UnionFindState>(() => createUnionFind(10));
  const [useCompression, setUseCompression] = useState(true);
  const [selectedX, setSelectedX] = useState(0);
  const [selectedY, setSelectedY] = useState(1);
  const [lastResult, setLastResult] = useState<{
    type: 'find' | 'union';
    pathX?: number[];
    pathY?: number[];
    merged?: boolean;
    root?: number;
  } | null>(null);

  const sets = useMemo(() => getAllSets(state), [state]);
  const numSets = useMemo(() => countSets(state), [state]);
  const height = useMemo(() => maxTreeHeight(state), [state]);

  const performFind = useCallback(() => {
    const result = findWithPath(state, selectedX);
    setLastResult({
      type: 'find',
      pathX: result.path,
      root: result.root,
    });
  }, [state, selectedX]);

  const performUnion = useCallback(() => {
    const newState = {
      parent: [...state.parent],
      rank: [...state.rank],
      size: [...state.size],
    };

    const result = unionByRank(newState, selectedX, selectedY, useCompression);

    setState(newState);
    setLastResult({
      type: 'union',
      pathX: result.pathX,
      pathY: result.pathY,
      merged: result.merged,
    });
  }, [state, selectedX, selectedY, useCompression]);

  const reset = useCallback(() => {
    setState(createUnionFind(n));
    setLastResult(null);
  }, [n]);

  // Generate tree visualization data
  const getTreeData = () => {
    const roots = new Set<number>();
    for (let i = 0; i < n; i++) {
      if (state.parent[i] === i) {
        roots.add(i);
      }
    }

    const trees: Array<{ root: number; children: Map<number, number[]> }> = [];

    for (const root of roots) {
      const children = new Map<number, number[]>();
      children.set(root, []);

      for (let i = 0; i < n; i++) {
        if (state.parent[i] !== i) {
          const parent = state.parent[i];
          if (!children.has(parent)) {
            children.set(parent, []);
          }
          children.get(parent)!.push(i);
        }
      }

      trees.push({ root, children });
    }

    return trees;
  };

  const trees = getTreeData();

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">x:</label>
          <select
            value={selectedX}
            onChange={(e) => setSelectedX(Number(e.target.value))}
            className="bg-gray-700 text-white rounded px-2 py-1"
          >
            {Array.from({ length: n }, (_, i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">y:</label>
          <select
            value={selectedY}
            onChange={(e) => setSelectedY(Number(e.target.value))}
            className="bg-gray-700 text-white rounded px-2 py-1"
          >
            {Array.from({ length: n }, (_, i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 text-sm text-gray-400">
          <input
            type="checkbox"
            checked={useCompression}
            onChange={(e) => setUseCompression(e.target.checked)}
          />
          Path Compression
        </label>

        <ActionButton primary tone="blue" size="default" onClick={performFind}>
          Find({selectedX})
        </ActionButton>

        <ActionButton primary tone="emerald" size="default" onClick={performUnion}>
          Union({selectedX}, {selectedY})
        </ActionButton>

        <ActionButton onClick={reset} size="default">
          Reset
        </ActionButton>
      </div>

      {/* Last operation result */}
      {lastResult && (
        <div className={`rounded p-3 ${
          lastResult.type === 'union'
            ? lastResult.merged
              ? 'bg-emerald-900/30 border border-emerald-500'
              : 'bg-amber-900/30 border border-amber-500'
            : 'bg-blue-900/30 border border-blue-500'
        }`}>
          {lastResult.type === 'find' ? (
            <div>
              <span className="text-blue-400 font-bold">Find({selectedX})</span>
              <span className="text-gray-400"> → Root: </span>
              <span className="text-white font-bold">{lastResult.root}</span>
              <div className="text-sm text-gray-400 mt-1">
                Path: {lastResult.pathX?.join(' → ')}
              </div>
            </div>
          ) : (
            <div>
              <span className="text-emerald-400 font-bold">Union({selectedX}, {selectedY})</span>
              <span className="text-gray-400"> → </span>
              <span className={lastResult.merged ? 'text-emerald-400' : 'text-amber-400'}>
                {lastResult.merged ? 'Merged!' : 'Already connected'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Tree visualization */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Forest Structure</h4>
        <div className="flex flex-wrap gap-4">
          {trees.map(({ root, children }) => (
            <div key={root} className="bg-gray-800 rounded p-3">
              <TreeNode
                node={root}
                childrenMap={children}
                state={state}
                highlightPath={lastResult?.pathX || lastResult?.pathY || []}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Parent array */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Parent Array</h4>
        <div className="flex gap-1">
          {state.parent.map((p, i) => (
            <div key={i} className="text-center">
              <div className="text-xs text-gray-500">{i}</div>
              <div className={`w-8 h-8 rounded flex items-center justify-center ${
                p === i ? 'bg-emerald-600' : 'bg-gray-700'
              }`}>
                <span className="text-white text-sm">{p}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="text-xs text-gray-500">
          Green = root (parent[i] = i)
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Disjoint Sets</div>
          <div className="text-2xl font-bold text-emerald-400">{numSets}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Max Height</div>
          <div className="text-2xl font-bold text-blue-400">{height}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Max Rank</div>
          <div className="text-2xl font-bold text-purple-400">{Math.max(...state.rank)}</div>
        </div>
      </div>

      {/* Sets display */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Current Sets</h4>
        <div className="flex flex-wrap gap-2">
          {sets.map((set, i) => (
            <div key={i} className="px-3 py-1 bg-gray-800 rounded">
              <span className="text-gray-400">{'{'}</span>
              <span className="text-white"><MathText>{set.join(', ')}</MathText></span>
              <span className="text-gray-400">{'}'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TreeNode({
  node,
  childrenMap,
  state,
  highlightPath,
  depth = 0,
}: {
  node: number;
  childrenMap: Map<number, number[]>;
  state: UnionFindState;
  highlightPath: number[];
  depth?: number;
}) {
  const nodeChildren = childrenMap.get(node) || [];
  const isHighlighted = highlightPath.includes(node);

  return (
    <div className="flex flex-col items-center">
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
          isHighlighted
            ? 'bg-blue-500 text-white ring-2 ring-blue-300'
            : depth === 0
            ? 'bg-emerald-600 text-white'
            : 'bg-gray-600 text-white'
        }`}
      >
        {node}
      </div>
      {nodeChildren.length > 0 && (
        <div className="flex gap-2 mt-1 pt-1 border-t border-gray-600">
          {nodeChildren.map((child) => (
            <TreeNode
              key={child}
              node={child}
              childrenMap={childrenMap}
              state={state}
              highlightPath={highlightPath}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
