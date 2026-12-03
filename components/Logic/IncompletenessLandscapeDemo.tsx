'use client';

import React, { useState } from 'react';

interface Theory {
  id: string;
  name: string;
  signature: string;
  complete: boolean;
  decidable: boolean;
  axiomatizable: boolean;
  color: 'green' | 'yellow' | 'red';
  description: string;
}

const THEORIES: Theory[] = [
  {
    id: 'prop', name: 'Propositional Logic', signature: 'p, q, r, \u2227, \u2228, \u00ac, \u2192',
    complete: true, decidable: true, axiomatizable: true, color: 'green',
    description: 'The simplest logic. Every tautology is provable, and we can always decide if a formula is a tautology (e.g., via truth tables). Fully tame.',
  },
  {
    id: 'pres', name: 'Presburger Arithmetic', signature: '(\u2115, +)',
    complete: true, decidable: true, axiomatizable: true, color: 'green',
    description: 'Natural numbers with addition only (no multiplication). Surprisingly, this is complete and decidable — you can always determine truth. Quantifier elimination works here.',
  },
  {
    id: 'pa', name: 'Peano Arithmetic', signature: '(\u2115, +, \u00d7)',
    complete: false, decidable: false, axiomatizable: true, color: 'red',
    description: 'Adding multiplication to addition is what triggers G\u00f6del\'s theorem. There are true statements about natural numbers that PA cannot prove. This is where incompleteness lives.',
  },
  {
    id: 'true', name: 'True Arithmetic', signature: 'Th(\u2115, +, \u00d7)',
    complete: true, decidable: false, axiomatizable: false, color: 'yellow',
    description: 'The set of ALL true sentences about \u2115. It\'s complete by definition (every sentence or its negation is true), but there\'s no algorithm to list the axioms — it\'s not effectively axiomatizable.',
  },
  {
    id: 'zfc', name: 'ZFC Set Theory', signature: '\u2208, =',
    complete: false, decidable: false, axiomatizable: true, color: 'red',
    description: 'The foundation of modern mathematics. If consistent, it\'s incomplete: the Continuum Hypothesis is independent. Much more expressive than arithmetic, but pays the price of incompleteness.',
  },
];

const COLOR_CLASSES = {
  green: {
    bg: 'bg-green-50 dark:bg-green-950 border-green-300 dark:border-green-700',
    selected: 'ring-green-400',
    badge: 'bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200',
    label: 'Complete + Decidable',
  },
  yellow: {
    bg: 'bg-amber-50 dark:bg-amber-950 border-amber-300 dark:border-amber-700',
    selected: 'ring-amber-400',
    badge: 'bg-amber-200 dark:bg-amber-800 text-amber-800 dark:text-amber-200',
    label: 'Complete but Not Axiomatizable',
  },
  red: {
    bg: 'bg-red-50 dark:bg-red-950 border-red-300 dark:border-red-700',
    selected: 'ring-red-400',
    badge: 'bg-red-200 dark:bg-red-800 text-red-800 dark:text-red-200',
    label: 'Incomplete',
  },
};

function PropBadge({ label, value }: { label: string; value: boolean }) {
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium mr-1 ${
      value
        ? 'bg-green-200 dark:bg-green-900 text-green-800 dark:text-green-200'
        : 'bg-red-200 dark:bg-red-900 text-red-800 dark:text-red-200'
    }`}>
      {value ? '\u2713' : '\u2717'} {label}
    </span>
  );
}

export function IncompletenessLandscapeDemo() {
  const [selected, setSelected] = useState<string | null>(null);

  const selectedTheory = THEORIES.find(t => t.id === selected);

  return (
    <>
      {/* Spectrum label */}
      <div className="flex justify-between text-xs text-muted-foreground mb-2 px-1">
        <span className="text-green-600 dark:text-green-400 font-semibold">Fully Tame</span>
        <span className="text-gray-400">← spectrum →</span>
        <span className="text-red-600 dark:text-red-400 font-semibold">Wild</span>
      </div>

      {/* Gradient bar */}
      <div className="h-2 rounded-full mb-4 bg-gradient-to-r from-green-400 via-amber-400 to-red-400" />

      {/* Theory cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
        {THEORIES.map(theory => {
          const colors = COLOR_CLASSES[theory.color];
          const isSelected = selected === theory.id;
          return (
            <button key={theory.id}
              onClick={() => setSelected(isSelected ? null : theory.id)}
              className={`text-left p-3 rounded-lg border-2 transition-all ${colors.bg} ${
                isSelected ? `ring-2 ${colors.selected} ring-offset-1 dark:ring-offset-gray-900` : ''
              } hover:shadow-md`}>
              <div className="font-semibold text-sm text-foreground mb-1">{theory.name}</div>
              <div className="text-[10px] font-mono text-muted-foreground mb-2">{theory.signature}</div>
              <div className="flex flex-wrap gap-0.5">
                <PropBadge label="Complete" value={theory.complete} />
                <PropBadge label="Decidable" value={theory.decidable} />
                <PropBadge label="Axiomatizable" value={theory.axiomatizable} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Expanded detail */}
      {selectedTheory && (
        <div className={`rounded-lg p-4 border-2 mb-4 ${COLOR_CLASSES[selectedTheory.color].bg}`}>
          <div className="flex items-center gap-2 mb-2">
            <span className="font-bold text-foreground">{selectedTheory.name}</span>
            <span className={`text-xs px-2 py-0.5 rounded ${COLOR_CLASSES[selectedTheory.color].badge}`}>
              {COLOR_CLASSES[selectedTheory.color].label}
            </span>
          </div>
          <p className="text-sm text-foreground/80 leading-relaxed">{selectedTheory.description}</p>
        </div>
      )}

      {/* Legend */}
      <div className="bg-muted/50 rounded-lg p-3">
        <div className="text-xs font-semibold text-muted-foreground mb-2">Property Definitions:</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-muted-foreground">
          <div><strong>Complete:</strong> Every true sentence is provable</div>
          <div><strong>Decidable:</strong> An algorithm can determine truth</div>
          <div><strong>Axiomatizable:</strong> Axioms can be listed by algorithm</div>
        </div>
      </div>
    </>
  );
}
