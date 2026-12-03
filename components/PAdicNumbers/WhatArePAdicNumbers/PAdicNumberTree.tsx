'use client';

import React, { useState, useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

const AVAILABLE_PRIMES = [2, 3, 5] as const;
const DEPTH = 4;

interface TreeNode {
  digit: number;
  level: number;
  path: number[]; // digits from root to this node
  x: number;
  y: number;
  children: TreeNode[];
}

function buildTree(p: number, depth: number): TreeNode {
  const root: TreeNode = {
    digit: -1,
    level: -1,
    path: [],
    x: 0,
    y: 0,
    children: [],
  };

  function addChildren(node: TreeNode, currentLevel: number) {
    if (currentLevel >= depth) return;
    for (let d = 0; d < p; d++) {
      const child: TreeNode = {
        digit: d,
        level: currentLevel,
        path: [...node.path, d],
        x: 0,
        y: 0,
        children: [],
      };
      node.children.push(child);
      addChildren(child, currentLevel + 1);
    }
  }

  addChildren(root, 0);
  return root;
}

function layoutTree(root: TreeNode, width: number, height: number) {
  const levelHeight = height / (DEPTH + 1);
  const rootY = height - 30;

  // Position root at bottom center
  root.x = width / 2;
  root.y = rootY;

  function positionChildren(node: TreeNode, leftBound: number, rightBound: number) {
    const childWidth = (rightBound - leftBound) / node.children.length;
    node.children.forEach((child, i) => {
      child.x = leftBound + childWidth * (i + 0.5);
      child.y = rootY - (child.level + 1) * levelHeight;
      positionChildren(child, leftBound + childWidth * i, leftBound + childWidth * (i + 1));
    });
  }

  positionChildren(root, 20, width - 20);
}

function pathsMatch(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((v, i) => v === b[i]);
}

function isPrefix(prefix: number[], full: number[]): boolean {
  if (prefix.length > full.length) return false;
  return prefix.every((v, i) => v === full[i]);
}

export function PAdicNumberTree() {
  const [prime, setPrime] = useState<number>(2);
  const [selectedPath, setSelectedPath] = useState<number[]>([]);

  const svgWidth = 600;
  const svgHeight = 360;

  const tree = useMemo(() => {
    const t = buildTree(prime, DEPTH);
    layoutTree(t, svgWidth, svgHeight);
    return t;
  }, [prime]);

  const handleReset = () => {
    setSelectedPath([]);
  };

  const handlePrimeChange = (p: number) => {
    setPrime(p);
    setSelectedPath([]);
  };

  const handleNodeClick = (node: TreeNode) => {
    if (node.level < 0) return; // don't click root
    // If clicking on an already selected path prefix, deselect deeper
    if (isPrefix(node.path, selectedPath) && node.path.length <= selectedPath.length) {
      // Truncate selection to parent
      setSelectedPath(node.path.slice(0, -1));
    } else {
      setSelectedPath(node.path);
    }
  };

  // Compute the decimal value of the selected path
  const computeValue = (path: number[], p: number): number => {
    let sum = 0;
    for (let i = 0; i < path.length; i++) {
      sum += path[i] * Math.pow(p, i);
    }
    return sum;
  };

  const selectedValue = selectedPath.length > 0 ? computeValue(selectedPath, prime) : null;

  // Amber gradient colors by depth
  const depthColors = [
    { fill: '#f59e0b', stroke: '#d97706' }, // amber-500 / amber-600
    { fill: '#fbbf24', stroke: '#f59e0b' }, // amber-400 / amber-500
    { fill: '#fcd34d', stroke: '#fbbf24' }, // amber-300 / amber-400
    { fill: '#fde68a', stroke: '#fcd34d' }, // amber-200 / amber-300
  ];

  // Collect all nodes for rendering
  const allNodes: TreeNode[] = [];
  const allEdges: { from: TreeNode; to: TreeNode }[] = [];

  function collectNodes(node: TreeNode) {
    if (node.level >= 0) allNodes.push(node);
    node.children.forEach((child) => {
      allEdges.push({ from: node, to: child });
      collectNodes(child);
    });
  }
  collectNodes(tree);

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          p-adic Number Tree
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        Click nodes to build a {prime}-adic integer one digit at a time. Each level represents a
        digit position: the bottom level is the units digit, the next is the {prime}s digit, and so on.
      </p>

      {/* Prime selector */}
      <div className="flex gap-2 mb-4">
        {AVAILABLE_PRIMES.map((p) => (
          <ToggleButton
            pressed={prime === p}
            onPressedChange={() => handlePrimeChange(p)}
            size="default"
            key={p}
            className="font-semibold"
          >
            p = {p}
          </ToggleButton>
        ))}
      </div>

      {/* SVG Tree */}
      <div className="overflow-x-auto mb-4">
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="mx-auto"
        >
          {/* Level labels */}
          {Array.from({ length: DEPTH }, (_, i) => {
            const y = tree.y - (i + 1) * (svgHeight / (DEPTH + 1));
            return (
              <text
                key={i}
                x={8}
                y={y + 4}
                className="text-[10px] fill-gray-400 dark:fill-gray-500"
                fontFamily="monospace"
              >
                {prime}<tspan baselineShift="super" fontSize="7">{i}</tspan>
              </text>
            );
          })}

          {/* Edges */}
          {allEdges.map((edge, i) => {
            const isOnPath =
              isPrefix(edge.to.path, selectedPath) ||
              pathsMatch(edge.to.path, selectedPath);
            return (
              <line
                key={i}
                x1={edge.from.x}
                y1={edge.from.y}
                x2={edge.to.x}
                y2={edge.to.y}
                stroke={isOnPath ? '#f59e0b' : '#d1d5db'}
                strokeWidth={isOnPath ? 3 : 1.5}
                className={isOnPath ? '' : 'dark:stroke-gray-600'}
                strokeOpacity={isOnPath ? 1 : 0.5}
              />
            );
          })}

          {/* Root node */}
          <circle
            cx={tree.x}
            cy={tree.y}
            r={8}
            fill="#6b7280"
            className="dark:fill-gray-500"
          />

          {/* Digit nodes */}
          {allNodes.map((node, i) => {
            const isOnPath = isPrefix(node.path, selectedPath) || pathsMatch(node.path, selectedPath);
            const isSelected = pathsMatch(node.path, selectedPath);
            const colors = depthColors[node.level] || depthColors[depthColors.length - 1];
            const radius = prime <= 3 ? 16 : 13;

            return (
              <g
                key={i}
                onClick={() => handleNodeClick(node)}
                className="cursor-pointer"
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={radius}
                  fill={isOnPath ? colors.fill : '#f3f4f6'}
                  stroke={isSelected ? '#92400e' : isOnPath ? colors.stroke : '#d1d5db'}
                  strokeWidth={isSelected ? 3 : isOnPath ? 2 : 1}
                  className={isOnPath ? '' : 'dark:fill-gray-700 dark:stroke-gray-600'}
                />
                <text
                  x={node.x}
                  y={node.y + 1}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={prime <= 3 ? 13 : 11}
                  fontWeight="bold"
                  fontFamily="monospace"
                  fill={isOnPath ? '#78350f' : '#6b7280'}
                  className={isOnPath ? '' : 'dark:fill-gray-400'}
                >
                  {node.digit}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected number display */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
        {selectedPath.length > 0 ? (
          <>
            <div className="text-xs font-medium text-muted-foreground mb-2">
              Selected {prime}-adic number
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1">
                <span className="text-muted-foreground font-mono">...</span>
                {[...selectedPath].reverse().map((d, i) => (
                  <span
                    key={i}
                    className="inline-block w-8 h-8 rounded bg-primary/10 text-module font-mono font-bold text-center leading-8"
                  >
                    {d}
                  </span>
                ))}
              </div>
              <span className="text-muted-foreground">=</span>
              <div className="font-mono text-sm text-foreground/80">
                {selectedPath.map((d, i) => (
                  <span key={i}>
                    {i > 0 && <span className="text-gray-400"> + </span>}
                    <span className="text-module">
                      {d}{i > 0 ? `\u00b7${prime}` : ''}{i > 1 ? <sup>{i}</sup> : null}
                    </span>
                  </span>
                ))}
              </div>
              <span className="text-muted-foreground">=</span>
              <span className="font-mono font-bold text-lg text-module">
                {selectedValue}
              </span>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground text-center">
            Click a node in the tree to start building a {prime}-adic number.
            Begin with the bottom level (units digit) and work upward.
          </p>
        )}
      </div>
    </div>
  );
}
