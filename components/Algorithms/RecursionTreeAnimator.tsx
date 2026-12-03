'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  buildRecursionTree,
  workByLevel,
  recursionTreeDepth,
  numLeaves,
} from '@/lib/algorithms';
import type { DivideConquerRecurrence, RecursionTreeNode } from '@/lib/algorithms';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

interface TreeNodeProps {
  node: RecursionTreeNode;
  x: number;
  y: number;
  width: number;
  highlightLevel: number | null;
  maxDepth: number;
}

function TreeNodeComponent({ node, x, y, width, highlightLevel, maxDepth }: TreeNodeProps) {
  const isHighlighted = highlightLevel === node.depth;
  const childWidth = width / Math.max(node.children.length, 1);
  const childY = y + 60;

  // Calculate opacity based on depth for visual hierarchy
  const opacity = 1 - (node.depth / (maxDepth + 2)) * 0.3;

  return (
    <g>
      {/* Lines to children */}
      {node.children.map((_, i) => {
        const childX = x - width / 2 + childWidth * (i + 0.5);
        return (
          <line
            key={i}
            x1={x}
            y1={y + 15}
            x2={childX}
            y2={childY - 15}
            stroke={isHighlighted ? '#10b981' : '#6b7280'}
            strokeWidth={isHighlighted ? 2 : 1}
            opacity={opacity}
          />
        );
      })}

      {/* Node circle */}
      <circle
        cx={x}
        cy={y}
        r={15}
        fill={isHighlighted ? '#10b981' : '#1f2937'}
        stroke={isHighlighted ? '#059669' : '#4b5563'}
        strokeWidth={2}
      />

      {/* Node label */}
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        fontSize="10"
        fill="white"
        fontFamily="monospace"
      >
        {node.n}
      </text>

      {/* Work label */}
      <text
        x={x}
        y={y - 20}
        textAnchor="middle"
        fontSize="8"
        fill={isHighlighted ? '#10b981' : '#9ca3af'}
        fontFamily="monospace"
      >
        w=<SvgMathText>{node.work.toFixed(0)}</SvgMathText>
      </text>

      {/* Render children */}
      {node.children.map((child, i) => {
        const childX = x - width / 2 + childWidth * (i + 0.5);
        return (
          <TreeNodeComponent
            key={i}
            node={child}
            x={childX}
            y={childY}
            width={childWidth}
            highlightLevel={highlightLevel}
            maxDepth={maxDepth}
          />
        );
      })}
    </g>
  );
}

const PRESETS: Array<{ name: string; a: number; b: number; d: number; description: string }> = [
  { name: 'Binary Search', a: 1, b: 2, d: 0, description: 'T(n) = T(n/2) + O(1)' },
  { name: 'Merge Sort', a: 2, b: 2, d: 1, description: 'T(n) = 2T(n/2) + O(n)' },
  { name: 'Karatsuba', a: 3, b: 2, d: 1, description: 'T(n) = 3T(n/2) + O(n)' },
  { name: 'Strassen', a: 7, b: 2, d: 2, description: 'T(n) = 7T(n/2) + O(n²)' },
  { name: 'Naive Matrix', a: 8, b: 2, d: 2, description: 'T(n) = 8T(n/2) + O(n²)' },
];

export function RecursionTreeAnimator() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(2);
  const [d, setD] = useState(1);
  const [n, setN] = useState(16);
  const [highlightLevel, setHighlightLevel] = useState<number | null>(null);
  const [maxVisibleDepth] = useState(4);

  const recurrence: DivideConquerRecurrence = useMemo(() => ({
    a,
    b,
    f: (size: number) => Math.pow(size, d),
  }), [a, b, d]);

  const tree = useMemo(() =>
    buildRecursionTree(recurrence, n, maxVisibleDepth),
    [recurrence, n, maxVisibleDepth]
  );

  const levels = useMemo(() =>
    workByLevel(recurrence, n, maxVisibleDepth + 1),
    [recurrence, n, maxVisibleDepth]
  );

  const depth = useMemo(() => recursionTreeDepth(n, b), [n, b]);
  const leaves = useMemo(() => numLeaves(n, a, b), [n, a, b]);
  const totalWork = useMemo(() =>
    levels.reduce((sum, lvl) => sum + lvl.totalWork, 0),
    [levels]
  );

  const applyPreset = useCallback((preset: typeof PRESETS[0]) => {
    setA(preset.a);
    setB(preset.b);
    setD(preset.d);
  }, []);

  // Calculate SVG dimensions based on tree size
  const svgWidth = 600;
  const svgHeight = Math.min(350, 50 + maxVisibleDepth * 65);

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            onClick={() => applyPreset(preset)}
            className={`px-3 py-1 text-xs rounded-full transition-colors ${
              a === preset.a && b === preset.b && d === preset.d
                ? 'bg-emerald-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            <MathText>{preset.name}</MathText>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs text-gray-400 mb-1">a (subproblems): {a}</label>
          <RangeInput
            min={1}
            max={8}
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">b (size factor): {b}</label>
          <RangeInput
            min={2}
            max={4}
            value={b}
            onChange={(e) => setB(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">d (work exponent): {d}</label>
          <RangeInput
            min={0}
            max={3}
            step={0.5}
            value={d}
            onChange={(e) => setD(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">n (input size): {n}</label>
          <RangeInput
            min={4}
            max={64}
            step={4}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      {/* Recurrence display */}
      <div className="bg-gray-800 rounded p-3 text-center">
        <span className="font-mono text-emerald-400">
          T(n) = {a}T(n/{b}) + Θ(n<MathText>{d === 0 ? '⁰' : d === 1 ? '' : d === 2 ? '²' : `^${d}`}</MathText>)
        </span>
        <span className="text-gray-500 ml-4">
          log<sub>{b}</sub>({a}) = <MathText>{(Math.log(a) / Math.log(b)).toFixed(2)}</MathText>
        </span>
      </div>

      {/* Tree visualization */}
      <div className="flex justify-center overflow-x-auto">
        <svg width={svgWidth} height={svgHeight} className="bg-gray-950 rounded">
          <TreeNodeComponent
            node={tree}
            x={svgWidth / 2}
            y={40}
            width={svgWidth - 40}
            highlightLevel={highlightLevel}
            maxDepth={maxVisibleDepth}
          />
        </svg>
      </div>

      {/* Level breakdown */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Work by Level</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-gray-400">
                <th className="text-left px-2">Level</th>
                <th className="text-right px-2"># Problems</th>
                <th className="text-right px-2">Size</th>
                <th className="text-right px-2">Work/Problem</th>
                <th className="text-right px-2">Total Work</th>
                <th className="px-2 w-48">Visual</th>
              </tr>
            </thead>
            <tbody>
              {levels.map((level) => {
                const maxWork = Math.max(...levels.map(l => l.totalWork));
                const barWidth = (level.totalWork / maxWork) * 100;

                return (
                  <tr
                    key={level.level}
                    className={`${
                      highlightLevel === level.level
                        ? 'bg-emerald-900/30'
                        : 'hover:bg-gray-800'
                    } cursor-pointer transition-colors`}
                    onMouseEnter={() => setHighlightLevel(level.level)}
                    onMouseLeave={() => setHighlightLevel(null)}
                  >
                    <td className="text-left px-2 text-gray-300">{level.level}</td>
                    <td className="text-right px-2 font-mono text-blue-400">
                      {a}^{level.level} = {level.numProblems}
                    </td>
                    <td className="text-right px-2 font-mono text-purple-400">
                      {level.problemSize}
                    </td>
                    <td className="text-right px-2 font-mono text-yellow-400">
                      <MathText>{level.workPerProblem.toFixed(1)}</MathText>
                    </td>
                    <td className="text-right px-2 font-mono text-emerald-400">
                      <MathText>{level.totalWork.toFixed(1)}</MathText>
                    </td>
                    <td className="px-2">
                      <div className="bg-gray-700 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full transition-all"
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-4 text-center">
        <div className="bg-gray-800 rounded p-3">
          <div className="text-2xl font-bold text-blue-400">{depth}</div>
          <div className="text-xs text-gray-400">Tree Depth</div>
          <div className="text-xs text-gray-500">⌈log<sub>{b}</sub>({n})⌉</div>
        </div>
        <div className="bg-gray-800 rounded p-3">
          <div className="text-2xl font-bold text-purple-400"><MathText>{leaves.toLocaleString()}</MathText></div>
          <div className="text-xs text-gray-400">Leaf Nodes</div>
          <div className="text-xs text-gray-500">{a}^{depth}</div>
        </div>
        <div className="bg-gray-800 rounded p-3">
          <div className="text-2xl font-bold text-emerald-400"><MathText>{totalWork.toFixed(0)}</MathText></div>
          <div className="text-xs text-gray-400">Total Work</div>
          <div className="text-xs text-gray-500">Σ levels</div>
        </div>
      </div>
    </div>
  );
}
