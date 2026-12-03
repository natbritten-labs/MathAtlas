'use client';

import React, { useState, useMemo } from 'react';
import {
  buildBinarySearchTree,
  buildSort3Tree,
  getTreeStats,
} from '@/lib/algorithms';
import type { DecisionTreeNode } from '@/lib/algorithms/information/decision-tree';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

interface TreeNodeProps {
  node: DecisionTreeNode;
  x: number;
  y: number;
  width: number;
  highlighted: string | null;
  onHover: (id: string | null) => void;
}

function TreeNodeComponent({ node, x, y, width, highlighted, onHover }: TreeNodeProps) {
  const isHighlighted = highlighted === node.id;
  const childWidth = width / 2;
  const childY = y + 55;
  const childXOffset = width / 4;

  const isComparison = node.type === 'comparison';
  const nodeColor = isComparison
    ? (isHighlighted ? '#3b82f6' : '#1f2937')
    : (isHighlighted ? '#10b981' : '#374151');
  const nodeStroke = isComparison ? '#60a5fa' : '#4ade80';

  return (
    <g>
      {/* Lines to children */}
      {node.left && (
        <g>
          <line
            x1={x}
            y1={y + 15}
            x2={x - childXOffset}
            y2={childY - 15}
            stroke="#6b7280"
            strokeWidth={highlighted === node.left.id ? 2 : 1}
          />
          <text
            x={x - childXOffset / 2 - 10}
            y={y + 35}
            fontSize="9"
            fill="#10b981"
          >
            {'<'}
          </text>
        </g>
      )}
      {node.right && (
        <g>
          <line
            x1={x}
            y1={y + 15}
            x2={x + childXOffset}
            y2={childY - 15}
            stroke="#6b7280"
            strokeWidth={highlighted === node.right.id ? 2 : 1}
          />
          <text
            x={x + childXOffset / 2 + 5}
            y={y + 35}
            fontSize="9"
            fill="#f59e0b"
          >
            {'>'}
          </text>
        </g>
      )}

      {/* Node */}
      {isComparison ? (
        <rect
          x={x - 30}
          y={y - 12}
          width={60}
          height={24}
          rx={4}
          fill={nodeColor}
          stroke={nodeStroke}
          strokeWidth={isHighlighted ? 2 : 1}
          onMouseEnter={() => onHover(node.id)}
          onMouseLeave={() => onHover(null)}
          style={{ cursor: 'pointer' }}
        />
      ) : (
        <ellipse
          cx={x}
          cy={y}
          rx={35}
          ry={12}
          fill={nodeColor}
          stroke={nodeStroke}
          strokeWidth={isHighlighted ? 2 : 1}
          onMouseEnter={() => onHover(node.id)}
          onMouseLeave={() => onHover(null)}
          style={{ cursor: 'pointer' }}
        />
      )}

      {/* Label */}
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        fontSize="9"
        fill="white"
        fontFamily="monospace"
        pointerEvents="none"
      >
        <SvgMathText>{node.label}</SvgMathText>
      </text>

      {/* Depth indicator */}
      <text
        x={x - 40}
        y={y + 4}
        textAnchor="end"
        fontSize="8"
        fill="#6b7280"
      >
        d={node.depth}
      </text>

      {/* Render children */}
      {node.left && (
        <TreeNodeComponent
          node={node.left}
          x={x - childXOffset}
          y={childY}
          width={childWidth}
          highlighted={highlighted}
          onHover={onHover}
        />
      )}
      {node.right && (
        <TreeNodeComponent
          node={node.right}
          x={x + childXOffset}
          y={childY}
          width={childWidth}
          highlighted={highlighted}
          onHover={onHover}
        />
      )}
    </g>
  );
}

type TreeType = 'binary-search' | 'sort-3';

export function DecisionTreeBuilder() {
  const [treeType, setTreeType] = useState<TreeType>('binary-search');
  const [searchSize, setSearchSize] = useState(7);
  const [highlighted, setHighlighted] = useState<string | null>(null);

  const tree = useMemo(() => {
    if (treeType === 'binary-search') {
      return buildBinarySearchTree(searchSize);
    }
    return buildSort3Tree();
  }, [treeType, searchSize]);

  const stats = useMemo(() => getTreeStats(tree), [tree]);

  // Calculate SVG dimensions based on tree depth
  const svgHeight = Math.min(350, 50 + stats.depth * 60);

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex gap-2">
          <ToggleButton
            pressed={treeType === 'binary-search'}
            onPressedChange={() => setTreeType('binary-search')}
            tone="blue"
            size="default"
          >
            Binary Search
          </ToggleButton>
          <ToggleButton
            pressed={treeType === 'sort-3'}
            onPressedChange={() => setTreeType('sort-3')}
            tone="blue"
            size="default"
          >
            Sort 3 Elements
          </ToggleButton>
        </div>

        {treeType === 'binary-search' && (
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">Array size:</label>
            <RangeInput
              min={3}
              max={15}
              value={searchSize}
              onChange={(e) => setSearchSize(Number(e.target.value))}
              className="w-24"
            />
            <span className="text-sm text-white font-mono">{searchSize}</span>
          </div>
        )}
      </div>

      {/* Explanation */}
      <div className="bg-gray-800 rounded p-3 text-sm">
        {treeType === 'binary-search' ? (
          <p className="text-gray-300">
            <span className="text-blue-400 font-bold">Binary search</span> on a sorted array
            of {searchSize} elements. Each comparison eliminates half the remaining
            possibilities. The tree depth is ⌈log₂({searchSize})⌉ = {Math.ceil(Math.log2(searchSize))}.
          </p>
        ) : (
          <p className="text-gray-300">
            <span className="text-blue-400 font-bold">Optimal decision tree for sorting 3 elements</span>.
            There are 3! = 6 possible orderings, so we need at least ⌈log₂(6)⌉ = 3 comparisons
            in the worst case. This tree achieves the optimum.
          </p>
        )}
      </div>

      {/* Tree visualization */}
      <div className="flex justify-center overflow-x-auto">
        <svg width={600} height={svgHeight} className="bg-gray-950 rounded">
          <TreeNodeComponent
            node={tree}
            x={300}
            y={30}
            width={560}
            highlighted={highlighted}
            onHover={setHighlighted}
          />
        </svg>
      </div>

      {/* Legend */}
      <div className="flex justify-center gap-6 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-blue-600 border border-blue-400" />
          <span className="text-gray-400">Comparison</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-3 rounded-full bg-gray-600 border border-green-400" />
          <span className="text-gray-400">Outcome</span>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-2xl font-bold text-blue-400">{stats.depth}</div>
          <div className="text-xs text-gray-400">Max Depth</div>
          <div className="text-xs text-gray-500">(worst case)</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-2xl font-bold text-emerald-400">{stats.numLeaves}</div>
          <div className="text-xs text-gray-400">Outcomes</div>
          <div className="text-xs text-gray-500">(leaves)</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-2xl font-bold text-purple-400">{stats.numInternal}</div>
          <div className="text-xs text-gray-400">Comparisons</div>
          <div className="text-xs text-gray-500">(internal nodes)</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-2xl font-bold text-amber-400"><MathText>{stats.infoLowerBound.toFixed(2)}</MathText></div>
          <div className="text-xs text-gray-400">Info Bound</div>
          <div className="text-xs text-gray-500">log₂(leaves)</div>
        </div>
      </div>

      {/* Lower bound explanation */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">Information-Theoretic Lower Bound</h4>
        <p className="text-sm text-gray-300">
          With {stats.numLeaves} possible outcomes, any algorithm needs at least
          ⌈log₂({stats.numLeaves})⌉ = {Math.ceil(stats.infoLowerBound)} comparisons
          in the worst case. Each comparison gives 1 bit of information, and we need
          enough bits to distinguish all outcomes.
        </p>
        {treeType === 'sort-3' && (
          <p className="text-sm text-gray-400 mt-2">
            For sorting n elements: n! permutations → ⌈log₂(n!)⌉ comparisons minimum.
          </p>
        )}
      </div>
    </div>
  );
}
