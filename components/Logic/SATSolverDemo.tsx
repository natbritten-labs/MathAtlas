'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

type Val = true | false | null;

interface Assignment {
  [key: string]: Val;
}

interface Clause {
  literals: { variable: string; negated: boolean }[];
}

interface TreeNode {
  variable: string;
  value: boolean;
  children: TreeNode[];
  conflict: boolean;
  satisfied: boolean;
  depth: number;
}

interface Preset {
  label: string;
  variables: string[];
  clauses: Clause[];
  satisfiable: boolean;
}

function parseLit(s: string): { variable: string; negated: boolean } {
  if (s.startsWith('\u00ac')) return { variable: s.slice(1), negated: true };
  return { variable: s, negated: false };
}

function makeClause(lits: string[]): Clause {
  return { literals: lits.map(parseLit) };
}

const PRESETS: Preset[] = [
  {
    label: 'Satisfiable',
    variables: ['A', 'B', 'C'],
    clauses: [
      makeClause(['A', 'B']),
      makeClause(['\u00acA', 'C']),
      makeClause(['B', '\u00acC']),
      makeClause(['\u00acB', 'C']),
    ],
    satisfiable: true,
  },
  {
    label: 'Unsatisfiable',
    variables: ['A', 'B'],
    clauses: [
      makeClause(['A', 'B']),
      makeClause(['A', '\u00acB']),
      makeClause(['\u00acA', 'B']),
      makeClause(['\u00acA', '\u00acB']),
    ],
    satisfiable: false,
  },
];

function evalLit(lit: { variable: string; negated: boolean }, assignment: Assignment): Val {
  const v = assignment[lit.variable];
  if (v === null || v === undefined) return null;
  return lit.negated ? !v : v;
}

function evalClause(clause: Clause, assignment: Assignment): 'sat' | 'unsat' | 'unresolved' {
  let hasNull = false;
  for (const lit of clause.literals) {
    const v = evalLit(lit, assignment);
    if (v === true) return 'sat';
    if (v === null) hasNull = true;
  }
  return hasNull ? 'unresolved' : 'unsat';
}

function dpll(variables: string[], clauses: Clause[], assignment: Assignment, trace: TreeNode[]): boolean {
  // Unit propagation
  for (const clause of clauses) {
    const unset: { variable: string; negated: boolean }[] = [];
    let satisfied = false;
    for (const lit of clause.literals) {
      const v = evalLit(lit, assignment);
      if (v === true) { satisfied = true; break; }
      if (v === null) unset.push(lit);
    }
    if (!satisfied && unset.length === 1) {
      const lit = unset[0];
      assignment[lit.variable] = !lit.negated;
    }
  }

  // Check for conflict
  for (const clause of clauses) {
    if (evalClause(clause, assignment) === 'unsat') return false;
  }

  // Check if all satisfied
  if (clauses.every(c => evalClause(c, assignment) === 'sat')) return true;

  // Pick unassigned variable
  const unassigned = variables.find(v => assignment[v] === null || assignment[v] === undefined);
  if (!unassigned) return false;

  for (const val of [true, false]) {
    const next = { ...assignment, [unassigned]: val };
    const node: TreeNode = {
      variable: unassigned, value: val, children: [], conflict: false, satisfied: false,
      depth: Object.values(next).filter(v => v !== null).length,
    };
    trace.push(node);
    if (dpll(variables, clauses, next, node.children)) {
      node.satisfied = true;
      Object.assign(assignment, next);
      return true;
    }
    node.conflict = true;
  }
  return false;
}

export function SATSolverDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [presetIdx, setPresetIdx] = useState(0);
  const [step, setStep] = useState(0);

  const preset = PRESETS[presetIdx];

  const solveResult = useCallback(() => {
    const assignment: Assignment = {};
    for (const v of preset.variables) assignment[v] = null;
    const trace: TreeNode[] = [];
    const result = dpll(preset.variables, preset.clauses, { ...assignment }, trace);
    // Flatten trace for step-by-step
    const steps: { assignment: Assignment; label: string }[] = [{ assignment: { ...assignment }, label: 'Start' }];
    function flatten(nodes: TreeNode[], current: Assignment) {
      for (const node of nodes) {
        const next = { ...current, [node.variable]: node.value };
        steps.push({
          assignment: { ...next },
          label: `Set ${node.variable}=${node.value}${node.conflict ? ' (conflict!)' : node.satisfied ? ' (solved!)' : ''}`,
        });
        flatten(node.children, next);
        if (node.conflict) {
          steps.push({ assignment: { ...current }, label: `Backtrack ${node.variable}` });
        }
      }
    }
    flatten(trace, assignment);
    return { result, steps };
  }, [preset]);

  const { result, steps } = solveResult();
  const currentStep = Math.min(step, steps.length - 1);
  const currentAssignment = steps[currentStep].assignment;

  const canvasW = 600;
  const canvasH = 280;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvasW, canvasH);

    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvasW * dpr;
    canvas.height = canvasH * dpr;
    ctx.scale(dpr, dpr);

    // Draw clauses
    ctx.font = 'bold 13px system-ui';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Clauses:', 20, 25);

    preset.clauses.forEach((clause, i) => {
      const y = 50 + i * 42;
      const status = evalClause(clause, currentAssignment);
      const bg = status === 'sat' ? '#1e40af' : status === 'unsat' ? '#991b1b' : '#374151';
      const border = status === 'sat' ? '#3b82f6' : status === 'unsat' ? '#ef4444' : '#6b7280';

      ctx.fillStyle = bg;
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(20, y - 14, canvasW - 40, 32, 6);
      ctx.fill();
      ctx.stroke();

      const text = '(' + clause.literals.map(l =>
        (l.negated ? '\u00ac' : '') + l.variable
      ).join(' \u2228 ') + ')';

      ctx.fillStyle = status === 'sat' ? '#93c5fd' : status === 'unsat' ? '#fca5a5' : '#d1d5db';
      ctx.font = '13px monospace';
      ctx.fillText(text, 30, y + 4);

      const statusText = status === 'sat' ? '\u2713 Satisfied' : status === 'unsat' ? '\u2717 Conflict' : '? Unresolved';
      ctx.fillText(statusText, canvasW - 140, y + 4);
    });

    // Draw current assignment
    const assignY = canvasH - 40;
    ctx.font = 'bold 13px system-ui';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Assignment:', 20, assignY);

    preset.variables.forEach((v, i) => {
      const x = 130 + i * 100;
      const val = currentAssignment[v];
      ctx.fillStyle = val === true ? '#1e40af' : val === false ? '#991b1b' : '#374151';
      ctx.strokeStyle = val === true ? '#3b82f6' : val === false ? '#ef4444' : '#6b7280';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, assignY - 14, 70, 28, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '12px monospace';
      ctx.fillText(`${v}=${val === null ? '?' : val}`, x + 8, assignY + 4);
    });

    // Step label
    ctx.fillStyle = '#60a5fa';
    ctx.font = 'italic 11px system-ui';
    ctx.fillText(steps[currentStep].label, 20, canvasH - 8);
  }, [currentAssignment, preset, currentStep, steps, canvasW, canvasH]);

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={presetIdx === i}
            onPressedChange={() => { setPresetIdx(i); setStep(0); }}
            size="default"
            key={i}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-lg p-3 border-2 border-primary/30 mb-4">
        <canvas ref={canvasRef} style={{ width: canvasW, height: canvasH }}
          className="w-full h-auto bg-gray-900 rounded" />
      </div>

      <div className="flex items-center gap-3 mb-4">
        <ActionButton
          onClick={() => setStep(s => Math.max(0, s - 1))}
          size="default"
          disabled={step === 0}
        >
          Back
        </ActionButton>
        <ActionButton
          primary
          size="default"
          onClick={() => setStep(s => Math.min(steps.length - 1, s + 1))}
          disabled={step >= steps.length - 1}
        >
          Step
        </ActionButton>
        <ActionButton primary size="default" onClick={() => setStep(steps.length - 1)}>
          Solve
        </ActionButton>
        <ActionButton onClick={() => setStep(0)} size="default">
          Reset
        </ActionButton>
        <span className="text-sm text-muted-foreground ml-auto">
          Step {currentStep}/{steps.length - 1}
        </span>
      </div>

      <div className={`rounded-lg p-3 text-sm font-semibold ${
        result ? 'bg-primary/10 text-module border border-primary/30'
          : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
      }`}>
        Result: {result ? 'SATISFIABLE' : 'UNSATISFIABLE'}
      </div>
    </>
  );
}
