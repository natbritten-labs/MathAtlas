'use client';

import React, { useState, useMemo } from 'react';
import {
  catalan,
  generateAllBinaryTrees,
  generateDyckPaths,
  generateParenthesizations,
  dyckPathToString,
} from '@/lib/algorithms/combinatorics/catalan';
import type { BinaryTreeNode, DyckPath, Parenthesization } from '@/lib/algorithms/types';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type ViewMode = 'trees' | 'paths' | 'parens' | 'all';

export function CatalanTreeEnumerator() {
  const [n, setN] = useState(3);
  const [viewMode, setViewMode] = useState<ViewMode>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const catalanN = catalan(n);
  const trees = useMemo(() => generateAllBinaryTrees(n), [n]);
  const paths = useMemo(() => generateDyckPaths(n), [n]);
  const parens = useMemo(() => generateParenthesizations(n), [n]);

  // Ensure selected index is valid
  const safeIndex = Math.min(selectedIndex, catalanN - 1);

  return (
    <div className="bg-card rounded-lg p-6 border border-border">
      {/* Controls */}
      <div className="flex flex-wrap gap-4 mb-6 items-end">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            n (nodes/pairs)
          </label>
          <RangeInput
            min={0}
            max={5}
            value={n}
            onChange={(e) => {
              setN(Number(e.target.value));
              setSelectedIndex(0);
            }}
            className="w-32"
          />
          <span className="ml-2 text-sm font-mono text-muted-foreground">
            n = {n}
          </span>
        </div>

        <div className="flex gap-2">
          {(['all', 'trees', 'paths', 'parens'] as ViewMode[]).map((mode) => (
            <ToggleButton
              pressed={viewMode === mode}
              onPressedChange={() => setViewMode(mode)}
              tone="emerald"
              size="default"
              key={mode}
            >
              {mode === 'all' && 'All Three'}
              {mode === 'trees' && 'Trees'}
              {mode === 'paths' && 'Dyck Paths'}
              {mode === 'parens' && 'Parentheses'}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Catalan Number Display */}
      <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg">
        <div className="flex items-center gap-4">
          <div>
            <span className="text-sm text-emerald-700 dark:text-emerald-300">
              C<sub>{n}</sub> =
            </span>
            <span className="ml-2 text-2xl font-bold text-emerald-800 dark:text-emerald-200">
              {catalanN}
            </span>
          </div>
          <div className="text-sm text-muted-foreground">
            {catalanN} distinct structure{catalanN !== 1 ? 's' : ''} in each representation
          </div>
        </div>
      </div>

      {/* Structure Selector */}
      {catalanN > 1 && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Select structure ({safeIndex + 1} of {catalanN})
          </label>
          <div className="flex gap-2 flex-wrap">
            {Array.from({ length: Math.min(catalanN, 14) }, (_, i) => (
              <button
                key={i}
                onClick={() => setSelectedIndex(i)}
                className={`w-8 h-8 rounded text-sm font-medium transition-colors ${
                  i === safeIndex
                    ? 'bg-emerald-600 text-white'
                    : 'bg-secondary text-foreground/80 hover:bg-gray-200'
                }`}
              >
                {i + 1}
              </button>
            ))}
            {catalanN > 14 && (
              <span className="text-sm text-gray-500 self-center">
                ...and {catalanN - 14} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* Visualizations */}
      <div className={`grid gap-6 ${viewMode === 'all' ? 'md:grid-cols-3' : 'grid-cols-1'}`}>
        {/* Binary Trees */}
        {(viewMode === 'all' || viewMode === 'trees') && (
          <div className="bg-muted/50 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-foreground/80 mb-3">
              Binary Tree
            </h4>
            <div className="flex justify-center">
              <TreeVisualization tree={trees[safeIndex]} />
            </div>
          </div>
        )}

        {/* Dyck Paths */}
        {(viewMode === 'all' || viewMode === 'paths') && (
          <div className="bg-muted/50 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-foreground/80 mb-3">
              Dyck Path
            </h4>
            <div className="flex justify-center">
              <DyckPathVisualization path={paths[safeIndex]} />
            </div>
            <div className="text-center mt-2 font-mono text-sm text-muted-foreground">
              <MathText>{dyckPathToString(paths[safeIndex])}</MathText>
            </div>
          </div>
        )}

        {/* Parenthesizations */}
        {(viewMode === 'all' || viewMode === 'parens') && (
          <div className="bg-muted/50 rounded-lg p-4">
            <h4 className="text-sm font-semibold text-foreground/80 mb-3">
              Balanced Parentheses
            </h4>
            <div className="flex justify-center">
              <ParenthesizationVisualization paren={parens[safeIndex]} />
            </div>
            <div className="text-center mt-2 font-mono text-lg text-foreground/80">
              <MathText>{parens[safeIndex].expression || '(empty)'}</MathText>
            </div>
          </div>
        )}
      </div>

      {/* Bijection Explanation */}
      <div className="mt-6 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
        <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-200 mb-2">
          The Bijection
        </h4>
        <p className="text-sm text-amber-700 dark:text-amber-300">
          These three structures are in <strong>bijection</strong> &mdash; there&apos;s a one-to-one
          correspondence between them. Each binary tree corresponds to exactly one Dyck path and
          one parenthesization. The Catalan number C<sub>n</sub> counts all of them!
        </p>
        <ul className="text-sm text-amber-700 dark:text-amber-300 mt-2 list-disc list-inside">
          <li>Tree traversal → Dyck path (up on left edge, down on right)</li>
          <li>Dyck path → Parentheses (&apos;/&apos; = &apos;(&apos;, &apos;\&apos; = &apos;)&apos;)</li>
          <li>Parentheses → Tree (nested structure)</li>
        </ul>
      </div>
    </div>
  );
}

// Tree visualization component
function TreeVisualization({ tree }: { tree: BinaryTreeNode }) {
  const { nodes, edges, width, height } = useMemo(() => {
    const nodes: Array<{ id: string; x: number; y: number; isLeaf: boolean }> = [];
    const edges: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

    const nodeRadius = 12;
    const levelHeight = 40;
    const minWidth = 200;

    function layout(
      node: BinaryTreeNode,
      depth: number,
      left: number,
      right: number
    ): { x: number; y: number } {
      const x = (left + right) / 2;
      const y = depth * levelHeight + 20;
      const isLeaf = !node.left && !node.right;

      nodes.push({ id: node.id, x, y, isLeaf });

      if (node.left) {
        const childPos = layout(node.left, depth + 1, left, x);
        edges.push({ x1: x, y1: y + nodeRadius, x2: childPos.x, y2: childPos.y - nodeRadius });
      }
      if (node.right) {
        const childPos = layout(node.right, depth + 1, x, right);
        edges.push({ x1: x, y1: y + nodeRadius, x2: childPos.x, y2: childPos.y - nodeRadius });
      }

      return { x, y };
    }

    // Calculate tree depth
    function getDepth(node: BinaryTreeNode): number {
      if (!node.left && !node.right) return 0;
      return 1 + Math.max(
        node.left ? getDepth(node.left) : 0,
        node.right ? getDepth(node.right) : 0
      );
    }

    const depth = getDepth(tree);
    const treeWidth = Math.max(minWidth, Math.pow(2, depth) * 30);
    const treeHeight = (depth + 1) * levelHeight + 20;

    layout(tree, 0, 0, treeWidth);

    return { nodes, edges, width: treeWidth, height: treeHeight };
  }, [tree]);

  return (
    <svg width={Math.min(width, 200)} height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* Edges */}
      {edges.map((edge, i) => (
        <line
          key={i}
          x1={edge.x1}
          y1={edge.y1}
          x2={edge.x2}
          y2={edge.y2}
          stroke="currentColor"
          className="text-muted-foreground"
          strokeWidth={2}
        />
      ))}
      {/* Nodes */}
      {nodes.map((node) => (
        <circle
          key={node.id}
          cx={node.x}
          cy={node.y}
          r={node.isLeaf ? 6 : 12}
          className={node.isLeaf
            ? 'fill-gray-300 dark:fill-gray-600'
            : 'fill-emerald-500 dark:fill-emerald-400'
          }
        />
      ))}
    </svg>
  );
}

// Dyck path visualization
function DyckPathVisualization({ path }: { path: DyckPath }) {
  const width = 200;
  const height = 80;
  const padding = 10;

  const points = useMemo(() => {
    if (path.steps.length === 0) {
      return `${padding},${height - padding}`;
    }

    const stepWidth = (width - 2 * padding) / path.steps.length;
    const maxHeight = Math.max(...path.heights);
    const scale = maxHeight > 0 ? (height - 2 * padding) / maxHeight : 1;

    return path.heights
      .map((h, i) => {
        const x = padding + i * stepWidth;
        const y = height - padding - h * scale;
        return `${x},${y}`;
      })
      .join(' ');
  }, [path, width, height, padding]);

  return (
    <svg width={width} height={height}>
      {/* Grid lines */}
      <line
        x1={padding}
        y1={height - padding}
        x2={width - padding}
        y2={height - padding}
        stroke="currentColor"
        className="text-gray-300 dark:text-gray-600"
        strokeWidth={1}
      />
      {/* Path */}
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        className="text-emerald-500 dark:text-emerald-400"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Start/end points */}
      <circle cx={padding} cy={height - padding} r={4} className="fill-emerald-600" />
      {path.steps.length > 0 && (
        <circle
          cx={width - padding}
          cy={height - padding}
          r={4}
          className="fill-emerald-600"
        />
      )}
    </svg>
  );
}

// Parenthesization visualization with depth coloring
function ParenthesizationVisualization({ paren }: { paren: Parenthesization }) {
  const maxDepth = Math.max(...paren.depths, 0);

  return (
    <div className="flex justify-center items-end h-16 gap-0.5">
      {paren.expression.split('').map((char, i) => {
        const depth = paren.depths[i];
        const heightPercent = maxDepth > 0 ? (depth / maxDepth) * 100 : 50;
        const hue = maxDepth > 0 ? 120 + (depth / maxDepth) * 60 : 150; // Green to cyan

        return (
          <div
            key={i}
            className="flex items-end justify-center w-6"
            style={{ height: '100%' }}
          >
            <div
              className="w-full flex items-center justify-center text-white font-mono text-lg font-bold rounded-t"
              style={{
                height: `${Math.max(30, heightPercent)}%`,
                backgroundColor: `hsl(${hue}, 60%, 45%)`,
              }}
            >
              <MathText>{char}</MathText>
            </div>
          </div>
        );
      })}
    </div>
  );
}
