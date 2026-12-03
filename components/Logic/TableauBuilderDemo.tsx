'use client';

import React, { useState, useCallback, useMemo } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface TableauNode {
  id: number;
  formula: string;
  children: TableauNode[];
  closed: boolean;
  closedBy?: string;
}

interface Preset {
  label: string;
  desc: string;
  formulas: string[];
  expected: string;
}

const PRESETS: Preset[] = [
  { label: 'p → (q → p)', desc: 'tautology', formulas: ['¬(p → (q → p))'], expected: 'Unsatisfiable' },
  { label: 'p ∧ ¬p', desc: 'contradiction', formulas: ['p ∧ ¬p'], expected: 'Unsatisfiable' },
  { label: '(p → q) ∧ p ∧ ¬q', desc: 'unsatisfiable', formulas: ['(p → q) ∧ p ∧ ¬q'], expected: 'Unsatisfiable' },
  { label: 'p ∨ q', desc: 'satisfiable', formulas: ['p ∨ q'], expected: 'Satisfiable' },
];

type StepEntry = { parentId: number; rule: string; results: string[][]; };

function buildFullTableau(initial: string[]): { root: TableauNode; steps: StepEntry[] } {
  let nextId = 0;
  const makeNode = (f: string): TableauNode => ({ id: nextId++, formula: f, children: [], closed: false });

  const root = makeNode(initial[0]);
  let leaves: { node: TableauNode; literals: string[] }[] = [{ node: root, literals: [] }];
  const steps: StepEntry[] = [];

  // Add remaining initial formulas
  for (let i = 1; i < initial.length; i++) {
    const newLeaves: typeof leaves = [];
    for (const leaf of leaves) {
      const child = makeNode(initial[i]);
      leaf.node.children = [child];
      newLeaves.push({ node: child, literals: [...leaf.literals] });
    }
    leaves = newLeaves;
  }

  // Structure-aware decomposition: find the main (lowest-precedence, top-level)
  // connective instead of naively splitting the string, so nested formulas like
  // ¬(p → (q → p)) or (p → q) ∧ p ∧ ¬q decompose correctly.
  const stripParens = (f: string): string => {
    let s = f.trim();
    while (s.startsWith('(') && s.endsWith(')')) {
      let depth = 0;
      let wrapsWhole = true;
      for (let i = 0; i < s.length; i++) {
        if (s[i] === '(') depth++;
        else if (s[i] === ')') {
          depth--;
          if (depth === 0 && i < s.length - 1) { wrapsWhole = false; break; }
        }
      }
      if (!wrapsWhole) break;
      s = s.slice(1, -1).trim();
    }
    return s;
  };

  // Main connective of an already-stripped formula: → binds loosest, then ∨, then ∧.
  const findMain = (f: string): { op: string; left: string; right: string } | null => {
    for (const op of ['→', '∨', '∧']) {
      let depth = 0;
      for (let i = 0; i < f.length; i++) {
        const ch = f[i];
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        else if (depth === 0 && ch === op) {
          return { op, left: f.slice(0, i).trim(), right: f.slice(i + 1).trim() };
        }
      }
    }
    return null;
  };

  const clean = (s: string): string => stripParens(s);
  const neg = (s: string): string => {
    const t = stripParens(s);
    return findMain(t) ? `¬(${t})` : `¬${t}`;
  };

  const expandF = (f0: string): { type: 'alpha' | 'beta'; results: string[][] } | null => {
    const f = stripParens(f0);
    const main = findMain(f);
    if (main) {
      const { op, left, right } = main;
      if (op === '∧') return { type: 'alpha', results: [[clean(left), clean(right)]] };
      if (op === '∨') return { type: 'beta', results: [[clean(left)], [clean(right)]] };
      return { type: 'beta', results: [[neg(left)], [clean(right)]] };
    }
    if (f.startsWith('¬')) {
      const inner = stripParens(f.slice(1));
      if (inner.startsWith('¬')) {
        return { type: 'alpha', results: [[clean(inner.slice(1))]] };
      }
      const im = findMain(inner);
      if (im) {
        const { op, left, right } = im;
        if (op === '∧') return { type: 'beta', results: [[neg(left)], [neg(right)]] };
        if (op === '∨') return { type: 'alpha', results: [[neg(left), neg(right)]] };
        return { type: 'alpha', results: [[clean(left), neg(right)]] };
      }
    }
    return null;
  };

  const expandable = (f: string): boolean => expandF(f) !== null;
  const expand = (f: string): { type: 'alpha' | 'beta'; results: string[][] } =>
    expandF(f) ?? { type: 'alpha', results: [[f]] };

  // Track all formulas on each branch for contradiction checking
  const branchFormulas: Map<typeof leaves[0], string[]> = new Map();
  for (const leaf of leaves) {
    branchFormulas.set(leaf, [...initial]);
  }

  const contradicts = (formulas: string[]): string | null => {
    for (const f of formulas) {
      if (f.startsWith('¬') && formulas.includes(f.slice(1))) return f.slice(1);
      if (formulas.includes('¬' + f)) return f;
    }
    return null;
  };

  let iterations = 0;
  while (iterations < 20) {
    iterations++;
    let expanded = false;

    const newLeaves: typeof leaves = [];
    const newBranchFormulas: typeof branchFormulas = new Map();

    for (const leaf of leaves) {
      const bFormulas = branchFormulas.get(leaf) || [];
      const contra = contradicts(bFormulas);
      if (contra) {
        leaf.node.closed = true;
        leaf.node.closedBy = contra;
        continue;
      }

      const toExpand = bFormulas.find(f => expandable(f));
      if (!toExpand) {
        newLeaves.push(leaf);
        newBranchFormulas.set(leaf, bFormulas);
        continue;
      }

      expanded = true;
      const { type, results } = expand(toExpand);
      const remaining = bFormulas.filter(f => f !== toExpand);

      if (type === 'alpha') {
        const newFormulas = [...remaining, ...results[0]];
        const lastNode = leaf.node;
        let current = lastNode;
        for (const r of results[0]) {
          const child = makeNode(r);
          current.children = [child];
          current = child;
        }
        const newLeaf = { node: current, literals: [...leaf.literals] };
        newLeaves.push(newLeaf);
        newBranchFormulas.set(newLeaf, newFormulas);
        steps.push({ parentId: lastNode.id, rule: `α: ${toExpand}`, results });
      } else {
        const lastNode = leaf.node;
        for (const branch of results) {
          const child = makeNode(branch[0]);
          lastNode.children.push(child);
          const newFormulas = [...remaining, ...branch];
          const newLeaf = { node: child, literals: [...leaf.literals] };
          newLeaves.push(newLeaf);
          newBranchFormulas.set(newLeaf, newFormulas);
        }
        steps.push({ parentId: lastNode.id, rule: `β: ${toExpand}`, results });
      }
    }

    leaves = newLeaves;
    branchFormulas.clear();
    for (const [k, v] of newBranchFormulas) branchFormulas.set(k, v);

    if (!expanded) {
      // Check remaining for contradictions
      for (const leaf of leaves) {
        const bFormulas = branchFormulas.get(leaf) || [];
        const contra = contradicts(bFormulas);
        if (contra) {
          leaf.node.closed = true;
          leaf.node.closedBy = contra;
        }
      }
      break;
    }
  }

  return { root, steps };
}

function layoutTree(node: TableauNode, x: number, y: number, spread: number): { x: number; y: number; formula: string; closed: boolean; closedBy?: string; children: { x: number; y: number }[] }[] {
  const result: ReturnType<typeof layoutTree> = [];
  const childPositions: { x: number; y: number }[] = [];
  const childY = y + 50;

  if (node.children.length === 1) {
    const childLayouts = layoutTree(node.children[0], x, childY, spread);
    childPositions.push({ x, y: childY });
    result.push(...childLayouts);
  } else if (node.children.length === 2) {
    const leftX = x - spread;
    const rightX = x + spread;
    const leftLayouts = layoutTree(node.children[0], leftX, childY, spread * 0.6);
    const rightLayouts = layoutTree(node.children[1], rightX, childY, spread * 0.6);
    childPositions.push({ x: leftX, y: childY }, { x: rightX, y: childY });
    result.push(...leftLayouts, ...rightLayouts);
  }

  result.push({ x, y, formula: node.formula, closed: node.closed, closedBy: node.closedBy, children: childPositions });
  return result;
}

export function TableauBuilderDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [stepCount, setStepCount] = useState(0);

  const preset = PRESETS[presetIdx];
  const { root, steps } = useMemo(() => buildFullTableau(preset.formulas), [preset]);

  const maxSteps = steps.length;
  const allClosed = useCallback((node: TableauNode, depth: number): boolean => {
    if (depth <= 0 && node.children.length > 0) return false;
    if (node.closed) return true;
    if (node.children.length === 0) return node.closed;
    return node.children.every(c => allClosed(c, depth - 1));
  }, []);

  const hasOpenBranch = !allClosed(root, Infinity);
  const verdict = hasOpenBranch ? 'Satisfiable' : 'Unsatisfiable';

  const nodes = useMemo(() => layoutTree(root, 250, 30, 100), [root]);

  const svgHeight = Math.max(200, nodes.reduce((m, n) => Math.max(m, n.y), 0) + 60);

  const visibleSteps = Math.min(stepCount, maxSteps);

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={presetIdx === i}
            onPressedChange={() => { setPresetIdx(i); setStepCount(0); }}
            size="default"
            key={i}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <p className="text-sm text-muted-foreground mb-2">
        Testing satisfiability of: <strong className="text-module">{preset.formulas[0]}</strong>
        {' '}({preset.desc})
      </p>

      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox={`0 0 500 ${svgHeight}`} className="w-full h-auto" style={{ minHeight: 180 }}>
          {nodes.map((n, i) => (
            <g key={i}>
              {n.children.map((c, j) => (
                <line key={j} x1={n.x} y1={n.y + 10} x2={c.x} y2={c.y - 10}
                  className="stroke-blue-400 dark:stroke-blue-600" strokeWidth="1.5" />
              ))}
            </g>
          ))}
          {nodes.map((n, i) => (
            <g key={`n-${i}`}>
              <rect x={n.x - 55} y={n.y - 12} width={110} height={24} rx={4}
                className={n.closed ? 'fill-red-100 dark:fill-red-900/40 stroke-red-400' : 'fill-white dark:fill-gray-800 stroke-blue-400'}
                strokeWidth="1" />
              <text x={n.x} y={n.y + 4} textAnchor="middle"
                className={`text-[10px] font-mono ${n.closed ? 'fill-red-600 dark:fill-red-400' : 'fill-blue-800 dark:fill-blue-200'}`}>
                {n.formula}
              </text>
              {n.closed && (
                <text x={n.x} y={n.y + 22} textAnchor="middle"
                  className="fill-red-600 dark:fill-red-400 text-xs font-bold">✗</text>
              )}
            </g>
          ))}
        </svg>
      </div>

      <div className="flex items-center gap-4 mb-4">
        <ActionButton
          primary
          size="default"
          onClick={() => setStepCount(Math.min(stepCount + 1, maxSteps))}
          disabled={stepCount >= maxSteps}
        >
          Next Step
        </ActionButton>
        <ActionButton onClick={() => setStepCount(0)} size="default">
          Reset
        </ActionButton>
        <span className="text-sm text-muted-foreground">Step {visibleSteps}/{maxSteps}</span>
      </div>

      <div className={`text-center p-3 rounded-lg border ${
        verdict === 'Unsatisfiable'
          ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
          : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
      }`}>
        <span className={`font-bold text-sm ${
          verdict === 'Unsatisfiable' ? 'text-red-700 dark:text-red-300' : 'text-green-700 dark:text-green-300'
        }`}>
          Verdict: {verdict} — {verdict === 'Unsatisfiable' ? 'All branches close (contain contradictions)' : 'An open branch exists — formula can be made true'}
        </span>
      </div>
    </>
  );
}
