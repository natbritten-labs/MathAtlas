'use client';

import React, { useState, useMemo } from 'react';
import {
  createBTree,
  btreeInsert,
  btreeSearch,
  btreeHeight,
  btreeSize,
  btreeInOrder,
  compareDiskAccess,
  BTreeState,
  BTreeNode,
} from '@/lib/algorithms';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

export function BTreeDiskAccessVisualizer() {
  const [order, setOrder] = useState(4);
  const [values, setValues] = useState('10,20,5,15,25,30,3,7,12,18');
  const [searchValue, setSearchValue] = useState('15');

  const tree = useMemo(() => {
    const nums = values.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
    let t = createBTree<number>(order);
    for (const num of nums) {
      t = btreeInsert(t, num);
    }
    return t;
  }, [values, order]);

  const [searchState, setSearchState] = useState<BTreeState<number> | null>(null);
  const [searchFound, setSearchFound] = useState<boolean | null>(null);

  const handleSearch = () => {
    const num = parseInt(searchValue);
    if (!isNaN(num)) {
      const result = btreeSearch({ ...tree, operations: [] }, num);
      setSearchState(result.state);
      setSearchFound(result.found);
    }
  };

  const height = btreeHeight(tree);
  const size = btreeSize(tree);
  const comparison = compareDiskAccess(size || 1, order);
  const sortedValues = btreeInOrder(tree);

  // Render B-tree node
  const renderNode = (
    node: BTreeNode<number> | null,
    depth: number,
    xOffset: number,
    width: number
  ): React.ReactNode => {
    if (!node) return null;

    const nodeWidth = Math.min(120, width * 0.8);
    const x = xOffset + width / 2 - nodeWidth / 2;
    const y = depth * 80 + 20;

    return (
      <g key={`${depth}-${xOffset}-${node.keys.join(',')}`}>
        {/* Node box */}
        <rect
          x={x}
          y={y}
          width={nodeWidth}
          height={40}
          fill="#1F2937"
          stroke={node.isLeaf ? '#10B981' : '#6366F1'}
          strokeWidth="2"
          rx="4"
        />

        {/* Keys */}
        <text
          x={x + nodeWidth / 2}
          y={y + 25}
          fill="#E5E7EB"
          textAnchor="middle"
          fontSize="12"
        >
          <SvgMathText>{node.keys.join(' | ')}</SvgMathText>
        </text>

        {/* Children */}
        {!node.isLeaf && node.children.map((child, i) => {
          const childWidth = width / node.children.length;
          const childX = xOffset + i * childWidth;
          const childCenterX = childX + childWidth / 2;

          return (
            <g key={i}>
              {/* Edge to child */}
              <line
                x1={x + nodeWidth / 2}
                y1={y + 40}
                x2={childCenterX}
                y2={y + 80}
                stroke="#4B5563"
                strokeWidth="1"
              />
              {renderNode(child, depth + 1, childX, childWidth)}
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-end">
        <div>
          <label className="block text-sm text-gray-400 mb-1">Order (max children):</label>
          <select
            value={order}
            onChange={(e) => setOrder(Number(e.target.value))}
            className="bg-gray-700 text-white px-3 py-2 rounded"
          >
            {[3, 4, 5, 6, 7, 8].map(o => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>

        <div className="flex-1">
          <label className="block text-sm text-gray-400 mb-1">Values (comma-separated):</label>
          <input
            type="text"
            value={values}
            onChange={(e) => setValues(e.target.value)}
            className="w-full bg-gray-700 text-white px-3 py-2 rounded font-mono"
          />
        </div>
      </div>

      {/* B-tree visualization */}
      <div className="bg-gray-800 rounded p-4 overflow-x-auto">
        <svg width="100%" height={Math.max(200, height * 80 + 60)} viewBox="0 0 600 400">
          {tree.root && renderNode(tree.root, 0, 0, 600)}
        </svg>
      </div>

      {/* Tree stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Height</div>
          <div className="text-2xl font-bold text-teal-400">{height}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Keys</div>
          <div className="text-2xl font-bold text-white">{size}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Order</div>
          <div className="text-2xl font-bold text-blue-400">{order}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Insert Disk I/O</div>
          <div className="text-2xl font-bold text-amber-400">{tree.diskAccesses}</div>
        </div>
      </div>

      {/* Search demo */}
      <div className="bg-teal-900/30 rounded p-4 border border-teal-500">
        <h4 className="font-bold text-teal-400 mb-3">Search Demo</h4>
        <div className="flex gap-2 items-center mb-3">
          <input
            type="text"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="bg-gray-700 text-white px-3 py-2 rounded w-24 font-mono"
            placeholder="Key"
          />
          <ActionButton primary tone="teal" size="default" onClick={handleSearch}>
            Search
          </ActionButton>
          {searchFound !== null && (
            <span className={searchFound ? 'text-emerald-400' : 'text-red-400'}>
              {searchFound ? '✓ Found!' : '✗ Not found'}
            </span>
          )}
        </div>

        {searchState && searchState.operations.length > 0 && (
          <div className="bg-gray-800 rounded p-3 max-h-48 overflow-y-auto">
            <div className="text-xs text-gray-400 mb-2">
              Disk accesses: {searchState.operations.filter(o => o.diskAccess).length}
            </div>
            {searchState.operations.map((op, i) => (
              <div key={i} className={`text-xs py-1 ${op.diskAccess ? 'text-amber-400' : 'text-gray-400'}`}>
                {op.diskAccess ? '● ' : '   '}<MathText>{op.description}</MathText>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Disk access comparison */}
      <div className="bg-gray-800 rounded p-4">
        <h4 className="font-bold text-white mb-3">Disk Access Comparison</h4>
        <p className="text-sm text-gray-400 mb-3">
          With {size} keys and order {order}:
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-amber-900/30 rounded p-3">
            <div className="text-sm text-amber-400 font-bold">Binary Search Tree</div>
            <div className="text-2xl font-bold text-white">{comparison.bstAccesses} disk reads</div>
            <div className="text-xs text-gray-400">Height: log₂({size}) ≈ {comparison.bstHeight}</div>
          </div>
          <div className="bg-teal-900/30 rounded p-3">
            <div className="text-sm text-teal-400 font-bold">B-Tree (order {order})</div>
            <div className="text-2xl font-bold text-white">{comparison.btreeAccesses} disk reads</div>
            <div className="text-xs text-gray-400">Height: log<sub>{order}</sub>({size}) ≈ {comparison.btreeHeight}</div>
          </div>
        </div>
        {comparison.savings > 0 && (
          <div className="mt-3 text-center text-emerald-400">
            <strong>{comparison.savings}%</strong> fewer disk accesses with B-tree!
          </div>
        )}
      </div>

      {/* Sorted output */}
      <div className="bg-gray-800 rounded p-3">
        <div className="text-sm text-gray-400 mb-1">In-order traversal:</div>
        <div className="font-mono text-sm text-white">
          [<MathText>{sortedValues.join(', ')}</MathText>]
        </div>
      </div>
    </div>
  );
}
