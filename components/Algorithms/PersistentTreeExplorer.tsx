'use client';

import React, { useState, useMemo } from 'react';
import {
  createPersistentTree,
  persistentInsert,
  persistentDelete,
  switchVersion,
  persistentInOrder,
  countSharedNodes,
  spaceEfficiency,
  PersistentTreeState,
  PersistentNode,
} from '@/lib/algorithms';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function PersistentTreeExplorer() {
  const [tree, setTree] = useState<PersistentTreeState<number>>(() => {
    let t = createPersistentTree<number>();
    for (const val of [5, 3, 7, 2, 4, 6, 8]) {
      t = persistentInsert(t, val);
    }
    return t;
  });

  const [inputValue, setInputValue] = useState('');
  const [compareVersions, setCompareVersions] = useState<[number, number]>([0, tree.versions.length - 1]);

  const currentVersion = tree.versions[tree.currentVersion];
  const currentValues = persistentInOrder(tree);
  const efficiency = spaceEfficiency(tree);

  const sharedInfo = useMemo(() => {
    if (compareVersions[0] < tree.versions.length && compareVersions[1] < tree.versions.length) {
      return countSharedNodes(tree, compareVersions[0], compareVersions[1]);
    }
    return null;
  }, [tree, compareVersions]);

  const handleInsert = () => {
    const num = parseInt(inputValue);
    if (!isNaN(num)) {
      setTree(persistentInsert(tree, num));
      setInputValue('');
    }
  };

  const handleDelete = () => {
    const num = parseInt(inputValue);
    if (!isNaN(num)) {
      setTree(persistentDelete(tree, num));
      setInputValue('');
    }
  };

  const handleSwitchVersion = (id: number) => {
    setTree(switchVersion(tree, id));
  };

  // Render tree
  const renderTree = (node: PersistentNode<number> | null, x: number, y: number, width: number): React.ReactNode => {
    if (!node) return null;

    const nodeRadius = 20;

    return (
      <g key={`${x}-${y}-${node.value}`}>
        {/* Edges */}
        {node.left && (
          <line
            x1={x}
            y1={y + nodeRadius}
            x2={x - width / 2}
            y2={y + 60 - nodeRadius}
            stroke="#4B5563"
            strokeWidth="2"
          />
        )}
        {node.right && (
          <line
            x1={x}
            y1={y + nodeRadius}
            x2={x + width / 2}
            y2={y + 60 - nodeRadius}
            stroke="#4B5563"
            strokeWidth="2"
          />
        )}

        {/* Node */}
        <circle
          cx={x}
          cy={y}
          r={nodeRadius}
          fill="#1F2937"
          stroke="#14B8A6"
          strokeWidth="2"
        />
        <text
          x={x}
          y={y + 5}
          textAnchor="middle"
          fill="#E5E7EB"
          fontSize="12"
        >
          {node.value}
        </text>

        {/* Children */}
        {renderTree(node.left, x - width / 2, y + 60, width / 2)}
        {renderTree(node.right, x + width / 2, y + 60, width / 2)}
      </g>
    );
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleInsert()}
          className="bg-gray-700 text-white px-3 py-2 rounded w-24 font-mono"
          placeholder="Value"
        />
        <ActionButton primary tone="teal" size="default" onClick={handleInsert}>
          Insert
        </ActionButton>
        <ActionButton primary tone="rose" size="default" onClick={handleDelete}>
          Delete
        </ActionButton>
      </div>

      {/* Current tree */}
      <div className="bg-gray-800 rounded p-4 overflow-x-auto">
        <div className="text-sm text-gray-400 mb-2">
          Version {tree.currentVersion}: <MathText>{currentVersion.description}</MathText>
        </div>
        <svg width="100%" height="200" viewBox="0 0 400 200">
          {currentVersion.root && renderTree(currentVersion.root, 200, 30, 80)}
          {!currentVersion.root && (
            <text x="200" y="100" textAnchor="middle" fill="#6B7280">Empty tree</text>
          )}
        </svg>
        <div className="text-xs text-gray-400 mt-2">
          Values: [<MathText>{currentValues.join(', ')}</MathText>]
        </div>
      </div>

      {/* Version timeline */}
      <div className="bg-teal-900/30 rounded p-4 border border-teal-500">
        <h4 className="font-bold text-teal-400 mb-3">Version History</h4>
        <div className="overflow-x-auto">
          <div className="flex gap-2 pb-2">
            {tree.versions.map((version, i) => (
              <button
                key={i}
                onClick={() => handleSwitchVersion(i)}
                className={`flex-shrink-0 px-3 py-2 rounded text-sm ${
                  i === tree.currentVersion
                    ? 'bg-teal-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <div className="font-bold">v{i}</div>
                <div className="text-xs opacity-75"><MathText>{version.description}</MathText></div>
                <div className="text-xs opacity-50">+{version.nodesCreated} nodes</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Space efficiency */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gray-800 rounded p-4">
          <h4 className="font-bold text-white mb-3">Space Efficiency</h4>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-400">Actual nodes:</span>
              <span className="text-teal-400 font-bold">{efficiency.actualNodes}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">With full copies:</span>
              <span className="text-amber-400 font-bold">{efficiency.fullCopyNodes}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Space savings:</span>
              <span className="text-emerald-400 font-bold">{efficiency.savings}%</span>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-3">
            Path copying shares unchanged subtrees between versions.
          </p>
        </div>

        <div className="bg-gray-800 rounded p-4">
          <h4 className="font-bold text-white mb-3">Compare Versions</h4>
          <div className="flex gap-2 items-center mb-3">
            <select
              value={compareVersions[0]}
              onChange={(e) => setCompareVersions([Number(e.target.value), compareVersions[1]])}
              className="bg-gray-700 text-white px-2 py-1 rounded"
            >
              {tree.versions.map((_, i) => (
                <option key={i} value={i}>v{i}</option>
              ))}
            </select>
            <span className="text-gray-400">vs</span>
            <select
              value={compareVersions[1]}
              onChange={(e) => setCompareVersions([compareVersions[0], Number(e.target.value)])}
              className="bg-gray-700 text-white px-2 py-1 rounded"
            >
              {tree.versions.map((_, i) => (
                <option key={i} value={i}>v{i}</option>
              ))}
            </select>
          </div>
          {sharedInfo && (
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Shared nodes:</span>
                <span className="text-emerald-400">{sharedInfo.shared}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Unique to v{compareVersions[0]}:</span>
                <span className="text-blue-400">{sharedInfo.unique1}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Unique to v{compareVersions[1]}:</span>
                <span className="text-purple-400">{sharedInfo.unique2}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Key insight */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">How Path Copying Works</h4>
        <p className="text-sm text-gray-300">
          When modifying a node, we create a <strong>new path</strong> from the root to that node.
          All nodes not on this path are <strong>shared</strong> with the previous version.
          This gives O(log n) space per update instead of O(n) for a full copy.
        </p>
      </div>
    </div>
  );
}
