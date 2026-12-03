'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

type StructureId = 'dlo' | 'integers' | 'graph';

interface Element {
  label: string;
  value: number;
}

interface Structure {
  name: string;
  description: string;
  elements: Element[];
  getType: (el: Element) => string[];
  getTypeColor: (el: Element) => string;
}

const STRUCTURES: Record<StructureId, Structure> = {
  dlo: {
    name: '(Q, <)',
    description: 'Dense linear order without endpoints',
    elements: [
      { label: '-3/2', value: -1.5 },
      { label: '-1/4', value: -0.25 },
      { label: '0', value: 0 },
      { label: '1/3', value: 1 / 3 },
      { label: '3/4', value: 0.75 },
      { label: '2', value: 2 },
    ],
    getType: (el: Element) => {
      const formulas: string[] = [];
      if (el.value > 0) formulas.push('x > 0');
      else if (el.value < 0) formulas.push('x < 0');
      else formulas.push('x = 0');
      if (el.value > 1) formulas.push('x > 1');
      if (el.value < 1) formulas.push('x < 1');
      if (el.value > -1) formulas.push('x > -1');
      if (el.value < -1) formulas.push('x < -1');
      formulas.push('\u2203y (y < x)');
      formulas.push('\u2203y (y > x)');
      formulas.push('\u2200y\u2200z (y < x < z \u2192 \u2203w (y < w < x))');
      return formulas;
    },
    getTypeColor: (el: Element) => {
      if (el.value < -1) return 'bg-blue-200 dark:bg-blue-800';
      if (el.value < 0) return 'bg-cyan-200 dark:bg-cyan-800';
      if (el.value === 0) return 'bg-emerald-200 dark:bg-emerald-800';
      if (el.value < 1) return 'bg-yellow-200 dark:bg-yellow-800';
      return 'bg-orange-200 dark:bg-orange-800';
    },
  },
  integers: {
    name: '(Z, +, 0)',
    description: 'Integers with addition',
    elements: [
      { label: '-3', value: -3 },
      { label: '-1', value: -1 },
      { label: '0', value: 0 },
      { label: '1', value: 1 },
      { label: '2', value: 2 },
      { label: '4', value: 4 },
    ],
    // Order is not definable from + alone (negation is an automorphism), so
    // types here are determined by divisibility conditions only \u2014 in
    // particular tp(1) = tp(-1)
    getType: (el: Element) => {
      const formulas: string[] = [];
      if (el.value === 0) formulas.push('x + x = x');
      formulas.push(el.value % 2 === 0 ? '\u2203y (y + y = x)' : '\u00ac\u2203y (y + y = x)');
      formulas.push(el.value % 3 === 0 ? '\u2203y (y + y + y = x)' : '\u00ac\u2203y (y + y + y = x)');
      formulas.push(el.value % 4 === 0 ? '\u2203y (y + y + y + y = x)' : '\u00ac\u2203y (y + y + y + y = x)');
      return formulas;
    },
    getTypeColor: (el: Element) => {
      if (el.value === 0) return 'bg-emerald-200 dark:bg-emerald-800';
      if (el.value % 4 === 0) return 'bg-purple-200 dark:bg-purple-800';
      if (el.value % 2 === 0) return 'bg-blue-200 dark:bg-blue-800';
      if (el.value % 3 === 0) return 'bg-red-200 dark:bg-red-800';
      return 'bg-yellow-200 dark:bg-yellow-800';
    },
  },
  graph: {
    name: 'Small Graph',
    description: 'A graph with 5 vertices',
    elements: [
      { label: 'a', value: 0 },
      { label: 'b', value: 1 },
      { label: 'c', value: 2 },
      { label: 'd', value: 3 },
      { label: 'e', value: 4 },
    ],
    getType: (el: Element) => {
      const edges: [number, number][] = [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4]];
      const neighbors = edges
        .filter(([a, b]) => a === el.value || b === el.value)
        .map(([a, b]) => (a === el.value ? b : a));
      const degree = neighbors.length;
      const formulas: string[] = [];
      formulas.push(`degree(x) = ${degree}`);
      if (degree >= 2) formulas.push('\u2203y\u2203z (E(x,y) \u2227 E(x,z) \u2227 y \u2260 z)');
      const hasTriangle = neighbors.some((n1, i) =>
        neighbors.slice(i + 1).some((n2) => edges.some(([a, b]) => (a === n1 && b === n2) || (a === n2 && b === n1)))
      );
      formulas.push(hasTriangle ? '\u2203y\u2203z (E(x,y) \u2227 E(x,z) \u2227 E(y,z))' : '\u00ac\u2203y\u2203z (E(x,y) \u2227 E(x,z) \u2227 E(y,z))');
      return formulas;
    },
    getTypeColor: (el: Element) => {
      // Degree alone does not determine the type: a, b, and d all have degree 2,
      // but a and b lie in a triangle while d does not, so tp(d) differs.
      const edges: [number, number][] = [[0, 1], [0, 2], [1, 2], [2, 3], [3, 4]];
      const neighbors = edges
        .filter(([a, b]) => a === el.value || b === el.value)
        .map(([a, b]) => (a === el.value ? b : a));
      const degree = neighbors.length;
      const hasTriangle = neighbors.some((n1, i) =>
        neighbors.slice(i + 1).some((n2) => edges.some(([a, b]) => (a === n1 && b === n2) || (a === n2 && b === n1)))
      );
      if (degree === 1) return 'bg-yellow-200 dark:bg-yellow-800';
      if (degree === 2 && hasTriangle) return 'bg-blue-200 dark:bg-blue-800';
      if (degree === 2) return 'bg-purple-200 dark:bg-purple-800';
      if (degree === 3) return 'bg-emerald-200 dark:bg-emerald-800';
      return 'bg-gray-200 dark:bg-gray-600';
    },
  },
};

export function TypeCalculator() {
  const [structureId, setStructureId] = useState<StructureId>('dlo');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const structure = STRUCTURES[structureId];
  const selectedEl = selectedIdx !== null ? structure.elements[selectedIdx] : null;

  const handleReset = () => {
    setSelectedIdx(null);
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Type Calculator</h3>
        <ActionButton onClick={handleReset} size="default" className="gap-1">
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </ActionButton>
      </div>

      {/* Structure selector */}
      <div className="flex gap-2 mb-4">
        {(Object.keys(STRUCTURES) as StructureId[]).map((id) => (
          <ToggleButton
            pressed={structureId === id}
            onPressedChange={() => { setStructureId(id); setSelectedIdx(null); }}
            size="default"
            key={id}
          >
            {STRUCTURES[id].name}
          </ToggleButton>
        ))}
      </div>
      <p className="text-sm text-muted-foreground mb-4">{structure.description}</p>

      {/* Elements as colored points */}
      <div className="mb-4">
        <p className="text-sm font-medium text-foreground mb-2">Select an element:</p>
        <div className="flex gap-3 flex-wrap">
          {structure.elements.map((el, i) => (
            <button key={el.label} onClick={() => setSelectedIdx(i)} className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-mono font-bold border-2 transition-all ${selectedIdx === i ? 'border-emerald-500 ring-2 ring-emerald-300 dark:ring-emerald-700 scale-110' : 'border-transparent'} ${structure.getTypeColor(el)} text-foreground`}>
              {el.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Elements with the same color share the same type.
        </p>
      </div>

      {/* Type display */}
      {selectedEl && (
        <div className="bg-muted/50 rounded-lg p-4 border border-border">
          <h4 className="text-sm font-semibold text-module mb-2">
            tp({selectedEl.label}) in {structure.name}
          </h4>
          <ul className="space-y-1">
            {structure.getType(selectedEl).map((formula, i) => (
              <li key={i} className="text-sm font-mono text-foreground/80 flex items-start gap-2">
                <span className="text-emerald-500 mt-0.5">&bull;</span>
                {formula}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!selectedEl && (
        <div className="text-center py-6 text-muted-foreground text-sm">
          Click an element above to compute its complete type.
        </div>
      )}
    </div>
  );
}
