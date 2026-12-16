'use client';

import React, { useState, useMemo, useRef } from 'react';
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
    <div className="bg-card rounded-lg p-4 sm:p-6 border border-border">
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
            aria-label="n (nodes/pairs)"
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

        <div className="flex flex-wrap gap-2" role="group" aria-label="Representations to show">
          {(['all', 'trees', 'paths', 'parens'] as ViewMode[]).map((mode) => (
            <ToggleButton
              pressed={viewMode === mode}
              onPressedChange={() => setViewMode(mode)}
              tone="emerald"
              size="default"
              className="h-11 px-3 sm:h-9"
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
          <div className="whitespace-nowrap">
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
        <StructureSelector count={catalanN} index={safeIndex} onSelect={setSelectedIndex} />
      )}

      {/* Visualizations */}
      <div className={`grid grid-cols-1 gap-6 ${viewMode === 'all' ? 'md:grid-cols-3' : ''}`}>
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

const NAV_BUTTON =
  'inline-flex h-11 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium text-foreground/80 ' +
  'hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ' +
  'focus-visible:ring-offset-card';

/**
 * Previous/next stepping plus one numbered button per structure. The numbers form a
 * radio group with a roving tab stop, and the whole selector is a keyboard scope:
 * the arrow keys step through structures here instead of changing the lesson.
 */
function StructureSelector({
  count,
  index,
  onSelect,
}: {
  count: number;
  index: number;
  onSelect: (index: number) => void;
}) {
  const radios = useRef<Array<HTMLButtonElement | null>>([]);

  const select = (next: number, focusRadio: boolean) => {
    const wrapped = (next + count) % count;
    onSelect(wrapped);
    if (focusRadio) {
      const radio = radios.current[wrapped];
      radio?.focus();
      radio?.scrollIntoView?.({ block: 'nearest' });
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const inRadios = e.target instanceof HTMLElement && e.target.getAttribute('role') === 'radio';
    let next: number | null = null;
    if (e.key === 'ArrowRight' || (inRadios && e.key === 'ArrowDown')) next = index + 1;
    else if (e.key === 'ArrowLeft' || (inRadios && e.key === 'ArrowUp')) next = index - 1;
    else if (inRadios && e.key === 'Home') next = 0;
    else if (inRadios && e.key === 'End') next = count - 1;
    if (next === null || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    select(next, inRadios);
  };

  return (
    <div className="mb-6" data-keyboard-scope onKeyDown={onKeyDown}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <button type="button" className={NAV_BUTTON} onClick={() => select(index - 1, false)} aria-label="Previous structure">
          ‹ Prev
        </button>
        <button type="button" className={NAV_BUTTON} onClick={() => select(index + 1, false)} aria-label="Next structure">
          Next ›
        </button>
        <output aria-live="polite" className="px-1 text-sm font-medium tabular-nums text-foreground/80">
          Structure {index + 1} of {count}
        </output>
      </div>
      <div
        role="radiogroup"
        aria-label={`Structure, 1 to ${count}`}
        className="flex max-h-[9.5rem] flex-wrap gap-1.5 overflow-y-auto p-1"
      >
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            ref={(el) => {
              radios.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={i === index}
            aria-label={`Structure ${i + 1}`}
            tabIndex={i === index ? 0 : -1}
            onClick={() => onSelect(i)}
            className={`h-10 min-w-10 rounded text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-card ${
              i === index
                ? 'bg-emerald-600 text-white'
                : 'bg-secondary text-foreground/80 hover:bg-muted'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  );
}

const TREE_COLUMN = 26;
const TREE_LEVEL = 40;
const TREE_PAD = 14;
/** Drawings scale up to 1.5× their natural size, and never past their panel. */
const MAX_SCALE = 1.5;

/**
 * Binary tree, laid out by in-order position: every node (internal and leaf) gets its
 * own column, so the drawing is 2n + 1 columns wide instead of growing as 2^depth.
 */
function TreeVisualization({ tree }: { tree: BinaryTreeNode }) {
  const { nodes, edges, width, height } = useMemo(() => {
    const nodes: Array<{ x: number; y: number; isLeaf: boolean }> = [];
    const edges: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    let column = 0;
    let maxDepth = 0;

    function layout(node: BinaryTreeNode, depth: number): { x: number; y: number } {
      maxDepth = Math.max(maxDepth, depth);
      const left = node.left ? layout(node.left, depth + 1) : null;
      const pos = { x: TREE_PAD + column * TREE_COLUMN, y: TREE_PAD + depth * TREE_LEVEL };
      column += 1;
      const right = node.right ? layout(node.right, depth + 1) : null;
      nodes.push({ ...pos, isLeaf: !node.left && !node.right });
      for (const child of [left, right]) {
        if (child) edges.push({ x1: pos.x, y1: pos.y, x2: child.x, y2: child.y });
      }
      return pos;
    }

    layout(tree, 0);
    return {
      nodes,
      edges,
      width: 2 * TREE_PAD + (column - 1) * TREE_COLUMN,
      height: 2 * TREE_PAD + maxDepth * TREE_LEVEL,
    };
  }, [tree]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      className="block h-auto"
      style={{ maxWidth: width * MAX_SCALE }}
      role="img"
      aria-label={`Binary tree with ${nodes.filter((n) => !n.isLeaf).length} internal nodes`}
    >
      {edges.map((edge, i) => (
        <line
          key={i}
          {...edge}
          stroke="currentColor"
          className="text-muted-foreground"
          strokeWidth={2.5}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {nodes.map((node) => (
        <circle
          key={`${node.x},${node.y}`}
          cx={node.x}
          cy={node.y}
          r={node.isLeaf ? 6 : 11}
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
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      className="block h-auto"
      style={{ maxWidth: width * MAX_SCALE }}
      role="img"
      aria-label="Dyck path"
    >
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
            className="flex min-w-0 items-end justify-center w-6"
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
