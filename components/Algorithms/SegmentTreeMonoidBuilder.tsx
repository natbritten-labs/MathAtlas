'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  SumMonoid,
  MaxMonoid,
  MinMonoid,
  GcdMonoid,
} from '@/lib/algorithms/algebraic/monoid';
import {
  buildWithSteps,
  queryWithSteps,
  getTreeNodes,
  getTreeDepth,
} from '@/lib/algorithms/algebraic/segment-tree';
import type { Monoid } from '@/lib/algorithms/types';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

interface MonoidChoice {
  name: string;
  symbol: string;
  monoid: Monoid<number>;
}

const MONOID_CHOICES: MonoidChoice[] = [
  { name: 'Sum', symbol: '+', monoid: SumMonoid },
  { name: 'Max', symbol: 'max', monoid: MaxMonoid },
  { name: 'Min', symbol: 'min', monoid: MinMonoid },
  { name: 'GCD', symbol: 'gcd', monoid: GcdMonoid },
];

const DEFAULT_VALUES = [5, 8, 6, 3, 2, 7, 2, 6];

export function SegmentTreeMonoidBuilder() {
  const [selectedMonoid, setSelectedMonoid] = useState(0);
  const [values, setValues] = useState<number[]>(DEFAULT_VALUES);
  const [queryLeft, setQueryLeft] = useState(1);
  const [queryRight, setQueryRight] = useState(5);
  const [highlightedNodes, setHighlightedNodes] = useState<Set<number>>(new Set());

  const choice = MONOID_CHOICES[selectedMonoid];
  const monoid = choice.monoid;

  // Build the tree
  const { tree } = useMemo(() => {
    return buildWithSteps(monoid, values);
  }, [monoid, values]);

  // Get tree structure for visualization
  const treeNodes = useMemo(() => {
    return getTreeNodes(tree);
  }, [tree]);

  const treeDepth = useMemo(() => {
    return getTreeDepth(tree.size);
  }, [tree.size]);

  // Query with steps
  const queryResult = useMemo(() => {
    return queryWithSteps(tree, queryLeft, queryRight);
  }, [tree, queryLeft, queryRight]);

  // Highlight query nodes
  const handleQueryHighlight = useCallback(() => {
    const nodeSet = new Set(queryResult.steps.map((s) => s.nodeIndex));
    setHighlightedNodes(nodeSet);
  }, [queryResult]);

  // Update values from input
  const handleValuesChange = (input: string) => {
    const parsed = input
      .split(',')
      .map((s) => parseInt(s.trim()))
      .filter((n) => !isNaN(n));
    if (parsed.length > 0 && parsed.length <= 16) {
      setValues(parsed);
      setQueryLeft(0);
      setQueryRight(Math.min(parsed.length - 1, queryRight));
    }
  };

  // Format value for display
  const formatValue = (v: number) => {
    if (v === Infinity) return '∞';
    if (v === -Infinity) return '-∞';
    return String(v);
  };

  // Calculate node position for visualization
  const getNodePosition = (depth: number, left: number, right: number) => {
    const totalWidth = 700;
    const levelHeight = 60;
    const mid = (left + right) / 2;
    const x = 50 + (mid / (values.length - 1 || 1)) * (totalWidth - 100);
    const y = 30 + depth * levelHeight;
    return { x, y };
  };

  return (
    <div className="bg-card rounded-lg p-6 border border-border">
      {/* Monoid Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose Monoid Operation
        </label>
        <div className="flex flex-wrap gap-2">
          {MONOID_CHOICES.map((c, idx) => (
            <ToggleButton
              pressed={idx === selectedMonoid}
              onPressedChange={() => setSelectedMonoid(idx)}
              size="default"
              key={c.name}
            >
              <MathText>{c.name}</MathText> (<MathText>{c.symbol}</MathText>)
            </ToggleButton>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          The same segment tree structure works for ANY monoid. Only the combine operation changes!
        </p>
      </div>

      {/* Array Input */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Array Values (comma-separated, max 16)
        </label>
        <input
          type="text"
          defaultValue={values.join(', ')}
          onChange={(e) => handleValuesChange(e.target.value)}
          className="w-full px-3 py-2 border border-border rounded-lg bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Array Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-foreground/80 mb-2">
          Leaf Values (Array)
        </h4>
        <div className="flex gap-1 flex-wrap">
          {values.map((v, idx) => (
            <div
              key={idx}
              className={`w-10 h-10 flex items-center justify-center rounded border text-sm font-mono ${
                idx >= queryLeft && idx <= queryRight
                  ? 'bg-primary/10 border-indigo-400 text-indigo-800 dark:text-indigo-200'
                  : 'bg-muted/50 border-border text-foreground/80'
              }`}
            >
              {v}
            </div>
          ))}
        </div>
        <div className="flex gap-1 flex-wrap mt-1">
          {values.map((_, idx) => (
            <div
              key={idx}
              className="w-10 text-center text-xs text-gray-400"
            >
              [{idx}]
            </div>
          ))}
        </div>
      </div>

      {/* Segment Tree Visualization */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-foreground/80 mb-2">
          Segment Tree Structure
        </h4>
        <div className="overflow-x-auto">
          <svg
            width={700}
            height={treeDepth * 60 + 40}
            className="bg-muted/50 rounded-lg"
          >
            {/* Draw edges first */}
            {treeNodes.map((node) => {
              if (node.left === node.right) return null;
              const pos = getNodePosition(node.depth, node.left, node.right);
              const mid = Math.floor((node.left + node.right) / 2);
              const leftChild = treeNodes.find(
                (n) => n.left === node.left && n.right === mid && n.depth === node.depth + 1
              );
              const rightChild = treeNodes.find(
                (n) => n.left === mid + 1 && n.right === node.right && n.depth === node.depth + 1
              );

              return (
                <g key={`edges-${node.nodeIndex}`}>
                  {leftChild && (
                    <line
                      x1={pos.x}
                      y1={pos.y}
                      x2={getNodePosition(leftChild.depth, leftChild.left, leftChild.right).x}
                      y2={getNodePosition(leftChild.depth, leftChild.left, leftChild.right).y}
                      stroke="currentColor"
                      className="text-gray-300 dark:text-gray-600"
                      strokeWidth={1}
                    />
                  )}
                  {rightChild && (
                    <line
                      x1={pos.x}
                      y1={pos.y}
                      x2={getNodePosition(rightChild.depth, rightChild.left, rightChild.right).x}
                      y2={getNodePosition(rightChild.depth, rightChild.left, rightChild.right).y}
                      stroke="currentColor"
                      className="text-gray-300 dark:text-gray-600"
                      strokeWidth={1}
                    />
                  )}
                </g>
              );
            })}

            {/* Draw nodes */}
            {treeNodes.map((node) => {
              const pos = getNodePosition(node.depth, node.left, node.right);
              const isHighlighted = highlightedNodes.has(node.nodeIndex);
              const isIncluded = queryResult.steps.find(
                (s) => s.nodeIndex === node.nodeIndex && s.action === 'include'
              );

              return (
                <g key={node.nodeIndex}>
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={16}
                    className={
                      isIncluded
                        ? 'fill-green-500 dark:fill-green-400'
                        : isHighlighted
                          ? 'fill-indigo-500 dark:fill-indigo-400'
                          : 'fill-gray-200 dark:fill-gray-700'
                    }
                  />
                  <text
                    x={pos.x}
                    y={pos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={`text-xs font-mono ${
                      isIncluded || isHighlighted
                        ? 'fill-white'
                        : 'fill-gray-700 dark:fill-gray-300'
                    }`}
                  >
                    <SvgMathText>{formatValue(node.value as number)}</SvgMathText>
                  </text>
                  <text
                    x={pos.x}
                    y={pos.y + 24}
                    textAnchor="middle"
                    className="text-[9px] fill-gray-400"
                  >
                    [{node.left},{node.right}]
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Query Section */}
      <div className="mb-6 p-4 bg-muted/50 rounded-lg">
        <h4 className="text-sm font-semibold text-foreground/80 mb-3">
          Range Query
        </h4>
        <div className="flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Left</label>
            <input
              type="number"
              min={0}
              max={values.length - 1}
              value={queryLeft}
              onChange={(e) => setQueryLeft(Math.max(0, Math.min(values.length - 1, parseInt(e.target.value) || 0)))}
              className="w-16 px-2 py-1 border border-border rounded bg-white dark:bg-gray-700 text-foreground"
            />
          </div>
          <div>
            <label className="block text-xs text-muted-foreground mb-1">Right</label>
            <input
              type="number"
              min={0}
              max={values.length - 1}
              value={queryRight}
              onChange={(e) => setQueryRight(Math.max(0, Math.min(values.length - 1, parseInt(e.target.value) || 0)))}
              className="w-16 px-2 py-1 border border-border rounded bg-white dark:bg-gray-700 text-foreground"
            />
          </div>
          <ActionButton primary size="default" onClick={handleQueryHighlight}>
            Show Query Path
          </ActionButton>
          <ActionButton onClick={() => setHighlightedNodes(new Set())} size="default">
            Clear
          </ActionButton>
        </div>

        <div className="mt-4 p-3 bg-primary/10 rounded">
          <div className="text-sm text-muted-foreground">
            <MathText>{choice.name}</MathText>([{queryLeft}..{queryRight}]) ={' '}
            <span className="text-lg font-mono font-bold text-module">
              <MathText>{formatValue(queryResult.result as number)}</MathText>
            </span>
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Visited {queryResult.steps.filter((s) => s.action === 'visit').length} nodes,
            included {queryResult.steps.filter((s) => s.action === 'include').length} nodes
          </div>
        </div>
      </div>

      {/* Key Insight */}
      <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
        <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-200 mb-1">
          Key Insight
        </h4>
        <p className="text-sm text-amber-700 dark:text-amber-300">
          The segment tree structure is <strong>monoid-agnostic</strong>. By swapping
          the monoid (Sum → Max → GCD), the exact same algorithm answers different queries.
          This is the power of algebraic abstraction!
        </p>
      </div>
    </div>
  );
}
