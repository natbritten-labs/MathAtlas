'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface EvalNode {
  id: string;
  label: string;
  detail: string;
  value: boolean | null;
  children: string[];
}

interface Structure {
  name: string;
  domain: string[];
  relation: [string, string][];
  description: string;
}

interface FormulaPreset {
  label: string;
  display: string;
  buildTree: (structure: Structure) => EvalNode[];
}

const STRUCTURES: Structure[] = [
  {
    name: 'Small Graph',
    domain: ['a', 'b', 'c'],
    relation: [['a', 'b'], ['b', 'c'], ['c', 'a']],
    description: 'R = {(a,b), (b,c), (c,a)}',
  },
  {
    name: 'Small Order',
    domain: ['1', '2', '3'],
    relation: [['1', '2'], ['1', '3'], ['2', '3']],
    description: 'R = {(1,2), (1,3), (2,3)} (strict <)',
  },
];

function makeForallExistsTree(s: Structure): EvalNode[] {
  // forall x exists y R(x,y)
  const nodes: EvalNode[] = [];
  const rootChildren: string[] = [];

  for (const x of s.domain) {
    const existsChildren: string[] = [];
    let existsTrue = false;
    for (const y of s.domain) {
      const atomVal = s.relation.some(([a, b]) => a === x && b === y);
      const atomId = `atom-${x}-${y}`;
      nodes.push({ id: atomId, label: `R(${x},${y})`, detail: atomVal ? 'true' : 'false', value: atomVal, children: [] });
      existsChildren.push(atomId);
      if (atomVal) existsTrue = true;
    }
    const existsId = `exists-${x}`;
    nodes.push({ id: existsId, label: `\u2203y R(${x},y)`, detail: existsTrue ? 'witness found' : 'no witness', value: existsTrue, children: existsChildren });
    rootChildren.push(existsId);
  }
  const allTrue = rootChildren.every((id) => nodes.find((n) => n.id === id)!.value);
  nodes.push({ id: 'root', label: '\u2200x\u2203y R(x,y)', detail: allTrue ? 'all satisfied' : 'some failed', value: allTrue, children: rootChildren });
  return nodes;
}

function makeExistsForallTree(s: Structure): EvalNode[] {
  const nodes: EvalNode[] = [];
  const rootChildren: string[] = [];

  for (const x of s.domain) {
    const forallChildren: string[] = [];
    let forallTrue = true;
    for (const y of s.domain) {
      const atomVal = s.relation.some(([a, b]) => a === x && b === y);
      const atomId = `atom-${x}-${y}`;
      nodes.push({ id: atomId, label: `R(${x},${y})`, detail: atomVal ? 'true' : 'false', value: atomVal, children: [] });
      forallChildren.push(atomId);
      if (!atomVal) forallTrue = false;
    }
    const forallId = `forall-${x}`;
    nodes.push({ id: forallId, label: `\u2200y R(${x},y)`, detail: forallTrue ? 'all true' : 'counterexample', value: forallTrue, children: forallChildren });
    rootChildren.push(forallId);
  }
  const anyTrue = rootChildren.some((id) => nodes.find((n) => n.id === id)!.value);
  nodes.push({ id: 'root', label: '\u2203x\u2200y R(x,y)', detail: anyTrue ? 'witness found' : 'no witness', value: anyTrue, children: rootChildren });
  return nodes;
}

function makeReflexiveTree(s: Structure): EvalNode[] {
  const nodes: EvalNode[] = [];
  const rootChildren: string[] = [];

  for (const x of s.domain) {
    const atomVal = s.relation.some(([a, b]) => a === x && b === x);
    const atomId = `atom-${x}`;
    nodes.push({ id: atomId, label: `R(${x},${x})`, detail: atomVal ? 'true' : 'false', value: atomVal, children: [] });
    rootChildren.push(atomId);
  }
  const allTrue = rootChildren.every((id) => nodes.find((n) => n.id === id)!.value);
  nodes.push({ id: 'root', label: '\u2200x R(x,x)', detail: allTrue ? 'reflexive' : 'not reflexive', value: allTrue, children: rootChildren });
  return nodes;
}

function makeExistsSymTree(s: Structure): EvalNode[] {
  const nodes: EvalNode[] = [];
  const a = s.domain[0];
  const rootChildren: string[] = [];

  for (const x of s.domain) {
    const rxa = s.relation.some(([u, v]) => u === x && v === a);
    const rax = s.relation.some(([u, v]) => u === a && v === x);
    const conjVal = rxa && rax;
    const rxaId = `rxa-${x}`;
    const raxId = `rax-${x}`;
    const conjId = `conj-${x}`;
    nodes.push({ id: rxaId, label: `R(${x},${a})`, detail: rxa ? 'true' : 'false', value: rxa, children: [] });
    nodes.push({ id: raxId, label: `R(${a},${x})`, detail: rax ? 'true' : 'false', value: rax, children: [] });
    nodes.push({ id: conjId, label: `R(${x},${a})\u2227R(${a},${x})`, detail: conjVal ? 'true' : 'false', value: conjVal, children: [rxaId, raxId] });
    rootChildren.push(conjId);
  }
  const anyTrue = rootChildren.some((id) => nodes.find((n) => n.id === id)!.value);
  nodes.push({ id: 'root', label: `\u2203x(R(x,${a})\u2227R(${a},x))`, detail: anyTrue ? 'witness found' : 'no witness', value: anyTrue, children: rootChildren });
  return nodes;
}

const FORMULAS: FormulaPreset[] = [
  { label: '\u2200x\u2203y R(x,y)', display: '\u2200x\u2203y R(x,y)', buildTree: makeForallExistsTree },
  { label: '\u2203x\u2200y R(x,y)', display: '\u2203x\u2200y R(x,y)', buildTree: makeExistsForallTree },
  { label: '\u2200x R(x,x)', display: '\u2200x R(x,x)', buildTree: makeReflexiveTree },
  { label: '\u2203x(R(x,a)\u2227R(a,x))', display: '\u2203x(R(x,a)\u2227R(a,x))', buildTree: makeExistsSymTree },
];

export function FormulaEvaluator() {
  const [structIdx, setStructIdx] = useState(0);
  const [formulaIdx, setFormulaIdx] = useState(0);
  const [step, setStep] = useState(0);

  const structure = STRUCTURES[structIdx];
  const formula = FORMULAS[formulaIdx];
  const tree = formula.buildTree(structure);
  const root = tree.find((n) => n.id === 'root')!;

  // BFS order from leaves to root for stepping
  const ordered: EvalNode[] = [];
  const visited = new Set<string>();
  function addInOrder(id: string) {
    const node = tree.find((n) => n.id === id)!;
    if (visited.has(id)) return;
    visited.add(id);
    for (const c of node.children) addInOrder(c);
    ordered.push(node);
  }
  addInOrder('root');
  const maxStep = ordered.length;
  const revealedIds = new Set(ordered.slice(0, step).map((n) => n.id));

  const handleReset = () => { setStep(0); };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Formula Evaluator
        </h3>
        <button onClick={handleReset} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
          <RotateCcw className="w-4 h-4" /> Reset
        </button>
      </div>
      <p className="text-sm text-foreground/80 mb-4">
        Choose a structure and formula, then step through Tarski&apos;s recursive evaluation.
        Truth values propagate from atomic formulas up through quantifiers.
      </p>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Structure</label>
          <div className="flex gap-1.5">
            {STRUCTURES.map((s, i) => (
              <ToggleButton
                pressed={structIdx === i}
                onPressedChange={() => { setStructIdx(i); setStep(0); }}
                size="default"
                key={i}
                className="font-semibold"
              >
                {s.name}
              </ToggleButton>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">Formula</label>
          <div className="flex flex-wrap gap-1.5">
            {FORMULAS.map((f, i) => (
              <ToggleButton
                pressed={formulaIdx === i}
                onPressedChange={() => { setFormulaIdx(i); setStep(0); }}
                size="default"
                key={i}
                className="font-semibold"
              >
                {f.label}
              </ToggleButton>
            ))}
          </div>
        </div>
      </div>

      {/* Structure display */}
      <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-sm text-foreground/80">
        <strong>{structure.name}:</strong> Domain = {'{' + structure.domain.join(', ') + '}'}, {structure.description}
      </div>

      {/* Step controls */}
      <div className="flex items-center gap-3 mb-4">
        <ActionButton
          primary
          size="default"
          onClick={() => setStep(Math.min(step + 1, maxStep))}
          disabled={step >= maxStep}
          className="font-semibold"
        >
          Step ({step}/{maxStep})
        </ActionButton>
        <ActionButton onClick={() => setStep(maxStep)} size="default" className="font-semibold">
          Show All
        </ActionButton>
      </div>

      {/* Evaluation tree */}
      <div className="space-y-1">
        {/* Root */}
        <div className={`p-3 rounded-lg border-2 font-semibold text-sm ${
          !revealedIds.has(root.id) ? 'border-border bg-gray-50 dark:bg-gray-700/50 text-muted-foreground'
            : root.value ? 'border-emerald-400 bg-primary/10 text-module'
            : 'border-red-400 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300'
        }`}>
          {root.label} {revealedIds.has(root.id) && <span className="ml-2">= {root.value ? 'TRUE' : 'FALSE'} ({root.detail})</span>}
        </div>

        {/* Children grouped by quantifier */}
        <div className="ml-4 space-y-1">
          {root.children.map((cid) => {
            const child = tree.find((n) => n.id === cid)!;
            return (
              <div key={cid}>
                <div className={`p-2 rounded-lg border text-sm ${
                  !revealedIds.has(cid) ? 'border-border text-muted-foreground'
                    : child.value ? 'border-emerald-300 bg-emerald-50/50 dark:bg-emerald-900/20 text-module'
                    : 'border-red-300 bg-red-50/50 dark:bg-red-900/20 text-red-700 dark:text-red-300'
                }`}>
                  {child.label} {revealedIds.has(cid) && <span className="ml-1 text-xs">({child.detail})</span>}
                </div>
                {child.children.length > 0 && (
                  <div className="ml-4 flex flex-wrap gap-1 mt-1">
                    {child.children.map((gid) => {
                      const gc = tree.find((n) => n.id === gid)!;
                      return (
                        <span key={gid} className={`inline-block px-2 py-0.5 rounded text-xs font-mono ${
                          !revealedIds.has(gid) ? 'bg-secondary text-muted-foreground'
                            : gc.value ? 'bg-primary/10 text-module'
                            : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                        }`}>
                          {gc.label}{revealedIds.has(gid) ? (gc.value ? ' \u2713' : ' \u2717') : ''}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
