'use client';

import React, { useState, useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const PRIMES = [2, 3, 5] as const;
const MAX_ITER = 20;

interface TreeNode {
  residue: number;
  depth: number;
  escapeTime: number;
  periodic: boolean;
  children: TreeNode[];
}

function computeEscapeTime(z0: number, c: number, modulus: number): { escapeTime: number; periodic: boolean } {
  let z = ((z0 % modulus) + modulus) % modulus;
  const visited = new Map<number, number>();

  for (let i = 0; i < MAX_ITER; i++) {
    if (visited.has(z)) {
      return { escapeTime: MAX_ITER, periodic: true };
    }
    visited.set(z, i);
    z = ((z * z + c) % modulus + modulus) % modulus;
  }
  return { escapeTime: MAX_ITER, periodic: false };
}

function buildTree(p: number, c: number, maxDepth: number): TreeNode {
  const modulus = Math.pow(p, maxDepth);

  function build(residue: number, depth: number): TreeNode {
    if (depth >= maxDepth) {
      const { escapeTime, periodic } = computeEscapeTime(residue, c, modulus);
      return { residue, depth, escapeTime, periodic, children: [] };
    }

    const children: TreeNode[] = [];
    for (let d = 0; d < p; d++) {
      const childResidue = residue + d * Math.pow(p, depth);
      children.push(build(childResidue, depth + 1));
    }

    const { escapeTime, periodic } = computeEscapeTime(residue, c, Math.pow(p, depth) || 1);
    return { residue, depth, escapeTime, periodic, children };
  }

  // Root has p children (digits 0, 1, ..., p-1)
  const rootChildren: TreeNode[] = [];
  for (let d = 0; d < p; d++) {
    rootChildren.push(build(d, 1));
  }

  return {
    residue: -1,
    depth: 0,
    escapeTime: MAX_ITER,
    periodic: false,
    children: rootChildren,
  };
}

function getColor(escapeTime: number, periodic: boolean): string {
  if (periodic) {
    // Periodic orbits: amber/gold tones
    return 'fill-amber-400 dark:fill-amber-500';
  }
  // Non-periodic: scale from dark to light based on escape time
  const ratio = escapeTime / MAX_ITER;
  if (ratio >= 0.8) return 'fill-amber-600 dark:fill-amber-400';
  if (ratio >= 0.6) return 'fill-orange-500 dark:fill-orange-400';
  if (ratio >= 0.4) return 'fill-orange-400 dark:fill-orange-300';
  if (ratio >= 0.2) return 'fill-red-400 dark:fill-red-300';
  return 'fill-red-600 dark:fill-red-500';
}

interface PresetOption {
  label: string;
  c: number;
  description: string;
}

const PRESETS: Record<number, PresetOption[]> = {
  2: [
    { label: 'c = 0', c: 0, description: 'Fixed points of z -> z\u00B2' },
    { label: 'c = 1', c: 1, description: 'Rich periodic structure' },
    { label: 'c = -1', c: -1, description: 'Period-2 dynamics' },
    { label: 'c = 3', c: 3, description: 'Interesting branching pattern' },
  ],
  3: [
    { label: 'c = 0', c: 0, description: 'Fixed points of z -> z\u00B2' },
    { label: 'c = 1', c: 1, description: 'Ternary dynamics' },
    { label: 'c = -1', c: -1, description: 'Period-2 orbits' },
    { label: 'c = 2', c: 2, description: 'Mod-3 patterns' },
  ],
  5: [
    { label: 'c = 0', c: 0, description: 'Fixed points of z -> z\u00B2' },
    { label: 'c = 1', c: 1, description: 'Quinary dynamics' },
    { label: 'c = -1', c: -1, description: 'Period-2 orbits' },
    { label: 'c = 3', c: 3, description: 'Complex orbit structure' },
  ],
};

export function PAdicFractalDynamics() {
  const [prime, setPrime] = useState<number>(2);
  const [cValue, setCValue] = useState(0);
  const [depth, setDepth] = useState(4);

  const tree = useMemo(() => buildTree(prime, cValue, depth), [prime, cValue, depth]);

  const handleReset = () => {
    setPrime(2);
    setCValue(0);
    setDepth(4);
  };

  // Compute total leaves for layout
  const totalLeaves = Math.pow(prime, depth);
  const svgWidth = 600;
  const svgHeight = 360;
  const marginTop = 30;
  const marginBottom = 30;
  const marginX = 20;
  const usableWidth = svgWidth - 2 * marginX;
  const usableHeight = svgHeight - marginTop - marginBottom;

  // Recursively render the tree
  function renderNode(
    node: TreeNode,
    xStart: number,
    xEnd: number,
    yLevel: number,
    parentX?: number,
    parentY?: number
  ): React.ReactNode[] {
    const elements: React.ReactNode[] = [];
    const x = (xStart + xEnd) / 2;
    const y = marginTop + (yLevel / depth) * usableHeight;

    // Draw line to parent
    if (parentX !== undefined && parentY !== undefined) {
      elements.push(
        <line
          key={`line-${node.residue}-${node.depth}`}
          x1={parentX}
          y1={parentY}
          x2={x}
          y2={y}
          className="stroke-gray-300 dark:stroke-gray-600"
          strokeWidth={1}
        />
      );
    }

    // Draw node circle
    const r = node.children.length === 0 ? Math.max(3, Math.min(10, usableWidth / totalLeaves * 0.35)) : 5;
    elements.push(
      <circle
        key={`node-${node.residue}-${node.depth}`}
        cx={x}
        cy={y}
        r={r}
        className={getColor(node.escapeTime, node.periodic)}
        stroke="none"
      />
    );

    // Label on leaves (if not too many)
    if (node.children.length === 0 && totalLeaves <= 32) {
      elements.push(
        <text
          key={`label-${node.residue}-${node.depth}`}
          x={x}
          y={y + r + 10}
          textAnchor="middle"
          className="fill-gray-500 dark:fill-gray-400"
          fontSize="7"
          fontFamily="monospace"
        >
          {node.residue}
        </text>
      );
    }

    // Recurse into children
    if (node.children.length > 0) {
      const childWidth = (xEnd - xStart) / node.children.length;
      node.children.forEach((child, i) => {
        elements.push(
          ...renderNode(
            child,
            xStart + i * childWidth,
            xStart + (i + 1) * childWidth,
            yLevel + 1,
            x,
            y
          )
        );
      });
    }

    return elements;
  }

  // Render children of root
  const rootElements: React.ReactNode[] = [];
  const childWidth = usableWidth / tree.children.length;
  tree.children.forEach((child, i) => {
    rootElements.push(
      ...renderNode(
        child,
        marginX + i * childWidth,
        marginX + (i + 1) * childWidth,
        0
      )
    );
  });

  const presets = PRESETS[prime] || PRESETS[2];

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          p-adic Fractal Dynamics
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
        Iterate z &rarr; z&sup2; + c over the p-adic integers. Since the p-adic world is a tree
        (not a plane), the &quot;Mandelbrot set&quot; becomes a colored tree. Each leaf represents a
        residue class mod p<sup>n</sup>, colored by its dynamical behavior.
      </p>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 mb-4">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Prime p
          </label>
          <div className="flex gap-1.5">
            {PRIMES.map((p) => (
              <button
                key={p}
                onClick={() => { setPrime(p); setCValue(0); }}
                className={`w-10 h-10 rounded-lg text-sm font-semibold transition-all ${
                  prime === p
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-foreground/80 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Depth (levels: {depth})
          </label>
          <RangeInput
            min={2}
            max={prime === 2 ? 7 : prime === 3 ? 5 : 4}
            value={depth}
            onChange={(e) => setDepth(parseInt(e.target.value))}
            className="w-32"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Parameter c = {cValue}
          </label>
          <RangeInput
            min={-5}
            max={10}
            value={cValue}
            onChange={(e) => setCValue(parseInt(e.target.value))}
            className="w-32"
          />
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2 mb-4">
        {presets.map((preset) => (
          <ToggleButton
            pressed={cValue === preset.c}
            onPressedChange={() => setCValue(preset.c)}
            key={preset.c}
            title={preset.description}
          >
            {preset.label}
          </ToggleButton>
        ))}
      </div>

      {/* Tree Visualization */}
      <div className="overflow-x-auto mb-4">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full min-w-[500px]"
          aria-label={`p-adic fractal dynamics tree for p=${prime}, c=${cValue}`}
        >
          {/* Background */}
          <rect width={svgWidth} height={svgHeight} rx={8} className="fill-gray-50 dark:fill-gray-900/50" />
          {rootElements}
        </svg>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-amber-400"></div>
          <span>Periodic orbit</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-amber-600"></div>
          <span>Long orbit</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-orange-500"></div>
          <span>Medium orbit</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span>Short orbit / escape</span>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mt-3">
        The tree structure reflects the p-adic topology: nearby branches share more initial
        digits. Compare this to the complex Mandelbrot set -- here the fractal lives on a tree
        rather than in the plane.
      </p>
    </div>
  );
}
