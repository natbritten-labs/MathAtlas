'use client';

import React, { useState, useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface TreeNode {
  value: number;
  digit: number;
  level: number;
  works: boolean;
  children: TreeNode[];
}

const PRESETS: { a: number; p: number }[] = [
  { a: 2, p: 7 },
  { a: 3, p: 11 },
  { a: 6, p: 5 },
  { a: 2, p: 5 },
  { a: 5, p: 11 },
];

function findRootsModP(a: number, p: number): number[] {
  const roots: number[] = [];
  for (let x = 0; x < p; x++) {
    if ((x * x) % p === a % p) {
      roots.push(x);
    }
  }
  return roots;
}

function buildSolutionTree(a: number, p: number, maxLevel: number): TreeNode[] {
  const rootsModP = findRootsModP(a, p);
  if (rootsModP.length === 0) return [];

  function buildChildren(parentValue: number, level: number): TreeNode[] {
    if (level > maxLevel) return [];
    const modulus = Math.pow(p, level + 1);
    const pPower = Math.pow(p, level);
    const children: TreeNode[] = [];

    for (let d = 0; d < p; d++) {
      const candidate = parentValue + d * pPower;
      const candidateMod = candidate % modulus;
      const squareMod = (candidateMod * candidateMod) % modulus;
      const aMod = ((a % modulus) + modulus) % modulus;
      const works = squareMod === aMod;

      const node: TreeNode = {
        value: candidateMod,
        digit: d,
        level,
        works,
        children: [],
      };

      if (works && level < maxLevel) {
        node.children = buildChildren(candidateMod, level + 1);
      }

      children.push(node);
    }
    return children;
  }

  return rootsModP.map((root) => {
    const node: TreeNode = {
      value: root,
      digit: root,
      level: 0,
      works: true,
      children: [],
    };
    if (maxLevel > 0) {
      node.children = buildChildren(root, 1);
    }
    return node;
  });
}

function getDigits(value: number, p: number, numDigits: number): number[] {
  const digits: number[] = [];
  let v = value;
  for (let i = 0; i < numDigits; i++) {
    digits.push(v % p);
    v = Math.floor(v / p);
  }
  return digits.reverse();
}

export function BuildingSolutionsDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [currentLevel, setCurrentLevel] = useState(0);
  const MAX_LEVEL = 6;

  const { a, p } = PRESETS[presetIdx];
  const rootsModP = findRootsModP(a, p);

  const tree = useMemo(
    () => buildSolutionTree(a, p, currentLevel),
    [a, p, currentLevel]
  );

  const handleReset = () => {
    setPresetIdx(0);
    setCurrentLevel(0);
  };

  const handleNextLevel = () => {
    if (currentLevel < MAX_LEVEL) setCurrentLevel((l) => l + 1);
  };

  // Collect the "surviving" path values for display
  function collectSurvivingPaths(nodes: TreeNode[]): number[][] {
    const paths: number[][] = [];
    for (const node of nodes) {
      if (!node.works) continue;
      if (node.children.length === 0) {
        paths.push([node.value]);
      } else {
        const childPaths = collectSurvivingPaths(node.children);
        for (const cp of childPaths) {
          paths.push([node.value, ...cp]);
        }
      }
    }
    return paths;
  }

  const survivingPaths = collectSurvivingPaths(tree);

  // SVG tree visualization
  const SVG_WIDTH = 700;
  const LEVEL_HEIGHT = 70;
  const SVG_HEIGHT = (currentLevel + 1) * LEVEL_HEIGHT + 60;

  function renderTreeSVG(
    nodes: TreeNode[],
    parentX: number,
    parentY: number,
    xStart: number,
    xEnd: number,
    isRoot: boolean
  ): React.ReactNode[] {
    const elements: React.ReactNode[] = [];
    const nodeCount = nodes.length;
    if (nodeCount === 0) return elements;

    const spacing = (xEnd - xStart) / nodeCount;

    nodes.forEach((node, idx) => {
      const cx = xStart + spacing * (idx + 0.5);
      const cy = node.level * LEVEL_HEIGHT + 40;
      const radius = 18;

      // Draw connecting line from parent
      if (!isRoot) {
        elements.push(
          <line
            key={`line-${node.level}-${idx}-${node.value}`}
            x1={parentX}
            y1={parentY + radius}
            x2={cx}
            y2={cy - radius}
            strokeWidth={node.works ? 2 : 1}
            className={
              node.works
                ? 'stroke-amber-400 dark:stroke-amber-500'
                : 'stroke-gray-300 dark:stroke-gray-600'
            }
            strokeDasharray={node.works ? undefined : '4 3'}
          />
        );
      }

      // Node circle
      elements.push(
        <g key={`node-${node.level}-${idx}-${node.value}`}>
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            strokeWidth={2}
            className={
              node.works
                ? 'fill-amber-100 dark:fill-amber-900/40 stroke-amber-500 dark:stroke-amber-400'
                : 'fill-gray-100 dark:fill-gray-700 stroke-gray-300 dark:stroke-gray-600'
            }
          />
          <text
            x={cx}
            y={cy + 1}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="11"
            fontFamily="monospace"
            fontWeight="bold"
            className={
              node.works
                ? 'fill-amber-700 dark:fill-amber-300'
                : 'fill-gray-400 dark:fill-gray-500'
            }
          >
            {node.level === 0 ? node.value : `+${node.digit}`}
          </text>
          {/* Show full value below for working nodes */}
          {node.works && (
            <text
              x={cx}
              y={cy + radius + 12}
              textAnchor="middle"
              fontSize="9"
              fontFamily="monospace"
              className="fill-gray-500 dark:fill-gray-400"
            >
              ={node.value}
            </text>
          )}
          {/* X mark for non-working */}
          {!node.works && (
            <text
              x={cx}
              y={cy + radius + 12}
              textAnchor="middle"
              fontSize="10"
              className="fill-red-400 dark:fill-red-500"
            >
              {'\u2717'}
            </text>
          )}
        </g>
      );

      // Recurse for children
      if (node.children.length > 0) {
        const childXStart = cx - spacing / 2;
        const childXEnd = cx + spacing / 2;
        elements.push(
          ...renderTreeSVG(node.children, cx, cy, childXStart, childXEnd, false)
        );
      }
    });

    return elements;
  }

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Building Solutions Digit by Digit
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
        Solve x{'\u00B2'} {'\u2261'} a (mod p<sup>n</sup>) one digit at a time. At each level,
        try all possible new digits d = 0, ..., p-1. Only one digit per branch survives --
        the hallmark of Hensel&apos;s Lemma.
      </p>

      {/* Preset selector */}
      <div className="mb-4">
        <label className="block text-xs font-medium text-muted-foreground mb-1">
          Choose equation x{'\u00B2'} {'\u2261'} a (mod p<sup>n</sup>)
        </label>
        <div className="flex gap-1.5 flex-wrap">
          {PRESETS.map((preset, idx) => (
            <ToggleButton
              pressed={presetIdx === idx}
              onPressedChange={() => {
                setPresetIdx(idx);
                setCurrentLevel(0);
              }}
              size="default"
              key={idx}
            >
              a={preset.a}, p={preset.p}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Status */}
      {rootsModP.length === 0 ? (
        <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4 mb-4">
          <p className="text-sm text-red-700 dark:text-red-400">
            <strong>No roots.</strong> {a} is not a quadratic residue mod {p}.
          </p>
        </div>
      ) : (
        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 mb-4">
          <p className="text-sm text-green-700 dark:text-green-400">
            <strong>Roots mod {p}:</strong> x {'\u2261'}{' '}
            {rootsModP.join(', ')} (mod {p}). These are the starting points for Hensel lifting.
          </p>
        </div>
      )}

      {/* Next level button */}
      {rootsModP.length > 0 && (
        <div className="mb-4 flex items-center gap-3">
          <ActionButton
            primary
            size="default"
            onClick={handleNextLevel}
            disabled={currentLevel >= MAX_LEVEL}
          >
            Next Level (mod {p}<sup>{currentLevel + 2}</sup>)
          </ActionButton>
          <span className="text-sm text-muted-foreground">
            Level {currentLevel + 1} of {MAX_LEVEL + 1} -- solving mod {p}
            <sup>{currentLevel + 1}</sup> = {Math.pow(p, currentLevel + 1)}
          </span>
        </div>
      )}

      {/* SVG Tree */}
      {tree.length > 0 && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 overflow-x-auto mb-4">
          <p className="text-xs font-medium text-muted-foreground mb-2">
            Solution tree -- amber nodes survive, gray nodes are pruned:
          </p>
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full min-w-[500px]"
            aria-label={`Solution tree for x squared equals ${a} mod powers of ${p}`}
          >
            {/* Level labels */}
            {Array.from({ length: currentLevel + 1 }, (_, i) => (
              <text
                key={`label-${i}`}
                x={10}
                y={i * LEVEL_HEIGHT + 44}
                fontSize="10"
                fontFamily="monospace"
                className="fill-gray-400 dark:fill-gray-500"
              >
                mod {p}{i > 0 ? `^${i + 1}` : ''}
              </text>
            ))}
            {renderTreeSVG(tree, SVG_WIDTH / 2, 0, 60, SVG_WIDTH - 10, true)}
          </svg>
        </div>
      )}

      {/* Accumulated digits */}
      {survivingPaths.length > 0 && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4">
          <p className="text-sm font-medium text-foreground/80 mb-2">
            Surviving solutions (p-adic digits, least significant first):
          </p>
          <div className="space-y-2">
            {survivingPaths.map((path, pathIdx) => {
              const finalValue = path[path.length - 1];
              const digits = getDigits(finalValue, p, currentLevel + 1);
              return (
                <div key={pathIdx} className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    {digits.map((d, i) => (
                      <span
                        key={i}
                        className="w-7 h-8 flex items-center justify-center rounded text-sm font-mono font-bold border border-amber-400 bg-primary/10 text-module"
                      >
                        {d}
                      </span>
                    ))}
                    <span className="text-lg text-muted-foreground ml-1">...</span>
                  </div>
                  <span className="text-sm text-muted-foreground font-mono">
                    = {finalValue} (mod {Math.pow(p, currentLevel + 1)})
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
                    {finalValue}{'\u00B2'} {'\u2261'} {(finalValue * finalValue) % Math.pow(p, currentLevel + 1)} (mod {Math.pow(p, currentLevel + 1)})
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Insight */}
      <div className="bg-primary/10 rounded-lg p-4">
        <p className="text-sm text-foreground/80">
          <strong>Key pattern:</strong> At each level, we try {p} possible digits (0 through{' '}
          {p - 1}), but exactly one works for each branch. This is the uniqueness guarantee of
          Hensel&apos;s Lemma: when f&apos;(x<sub>0</sub>) {'\u2262'} 0 (mod p), there is a unique
          lift. The two initial roots mod p give two distinct p-adic square roots, mirroring
          how {'\u221A'}a and -{'\u221A'}a are two real square roots.
        </p>
      </div>
    </div>
  );
}
