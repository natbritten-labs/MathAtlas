'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Theory {
  name: string;
  abbreviation: string;
  hasQE: boolean;
  description: string;
  qfDefinable: string[];
  foDefinable: string[];
  extraNote: string;
}

const THEORIES: Theory[] = [
  {
    name: 'Dense Linear Orders',
    abbreviation: 'DLO',
    hasQE: true,
    description: 'The theory of dense linear orders without endpoints, such as (\u211a, <).',
    qfDefinable: [
      'Finite unions of intervals: x < y',
      'Equality conditions: x = y',
      'Boolean combinations: x < y \u2227 y < z',
    ],
    foDefinable: [
      'Finite unions of intervals: x < y',
      'Equality conditions: x = y',
      'Boolean combinations: x < y \u2227 y < z',
    ],
    extraNote: 'QE holds: quantifier-free and first-order definable sets coincide. Every definable set is a finite union of points and intervals.',
  },
  {
    name: 'Algebraically Closed Fields',
    abbreviation: 'ACF',
    hasQE: true,
    description: 'The theory of algebraically closed fields (e.g., \u2102), in a given characteristic.',
    qfDefinable: [
      'Polynomial zero sets: x\u00b2 + y\u00b2 = 1',
      'Non-vanishing conditions: x \u2260 0',
      'Boolean combinations of the above',
    ],
    foDefinable: [
      'Polynomial zero sets: x\u00b2 + y\u00b2 = 1',
      'Non-vanishing conditions: x \u2260 0',
      'Boolean combinations of the above',
    ],
    extraNote: 'QE holds (Chevalley): definable sets are exactly the constructible sets -- Boolean combinations of Zariski-closed sets (varieties).',
  },
  {
    name: 'Real Closed Fields',
    abbreviation: 'RCF',
    hasQE: true,
    description: 'The theory of real closed fields, such as (\u211d, +, \u00d7, <, 0, 1).',
    qfDefinable: [
      'Semialgebraic sets: x\u00b2 + y\u00b2 < 1',
      'Polynomial equalities: x\u00b3 = y',
      'Boolean combinations of polynomial inequalities',
    ],
    foDefinable: [
      'Semialgebraic sets: x\u00b2 + y\u00b2 < 1',
      'Polynomial equalities: x\u00b3 = y',
      'Boolean combinations of polynomial inequalities',
    ],
    extraNote: 'QE holds (Tarski): definable sets are exactly the semialgebraic sets. This implies the decidability of the first-order theory of the reals.',
  },
  {
    name: 'Presburger Arithmetic',
    abbreviation: 'Pr',
    hasQE: false,
    description: 'The theory of (\u2124, +, 0, 1, <) -- integers with addition but not multiplication.',
    qfDefinable: [
      'Linear equations: x + y = z',
      'Order conditions: x < y',
      'Boolean combinations of the above',
    ],
    foDefinable: [
      'Linear equations: x + y = z',
      'Order conditions: x < y',
      'Divisibility conditions: \u2203k (x = 2k)',
      'Ultimately periodic sets',
    ],
    extraNote: 'No QE in the language {+, <, 0, 1}: the set of even numbers is first-order definable but not quantifier-free definable. However, QE holds after adding divisibility predicates.',
  },
];

export function DefinableSetsGallery() {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [showMode, setShowMode] = useState<'qf' | 'fo'>('qf');

  const handleReset = () => {
    setExpandedIdx(null);
    setShowMode('qf');
  };

  const toggleExpand = (idx: number) => {
    setExpandedIdx(expandedIdx === idx ? null : idx);
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Definable Sets Gallery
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
        Compare quantifier-free definable sets with first-order definable sets across theories.
        For theories with QE, these classes are identical.
      </p>

      {/* Toggle */}
      <div className="flex items-center gap-2 mb-6">
        <ToggleButton
          pressed={showMode === 'qf'}
          onPressedChange={() => setShowMode('qf')}
          size="default"
        >
          Quantifier-Free Definable
        </ToggleButton>
        <ToggleButton
          pressed={showMode === 'fo'}
          onPressedChange={() => setShowMode('fo')}
          size="default"
        >
          First-Order Definable
        </ToggleButton>
      </div>

      {/* Theory cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {THEORIES.map((theory, i) => {
          const isExpanded = expandedIdx === i;
          const sets = showMode === 'qf' ? theory.qfDefinable : theory.foDefinable;
          const hasExtra = showMode === 'fo' && !theory.hasQE && theory.foDefinable.length > theory.qfDefinable.length;

          return (
            <div
              key={i}
              onClick={() => toggleExpand(i)}
              className={`rounded-lg border-2 p-4 cursor-pointer transition-all ${
                isExpanded
                  ? 'border-emerald-400 dark:border-emerald-600 bg-emerald-50/50 dark:bg-emerald-900/10'
                  : 'border-border hover:border-emerald-300 dark:hover:border-emerald-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-foreground">
                    {theory.name}
                  </span>
                  <span className="px-2 py-0.5 text-xs rounded-full font-mono bg-secondary text-muted-foreground">
                    {theory.abbreviation}
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 text-xs rounded-full font-medium ${
                    theory.hasQE
                      ? 'bg-primary/10 text-module'
                      : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {theory.hasQE ? 'Has QE' : 'No QE'}
                </span>
              </div>

              <p className="text-xs text-muted-foreground mb-3">
                {theory.description}
              </p>

              <ul className="space-y-1.5">
                {sets.map((s, j) => {
                  const isExtraSet = showMode === 'fo' && !theory.hasQE && j >= theory.qfDefinable.length;
                  return (
                    <li
                      key={j}
                      className={`text-xs font-mono px-2 py-1 rounded ${
                        isExtraSet
                          ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                          : 'bg-gray-50 dark:bg-gray-700/50 text-foreground/80'
                      }`}
                    >
                      {s}
                      {isExtraSet && (
                        <span className="ml-1 text-amber-500 font-sans text-[10px]">
                          (requires quantifiers)
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>

              {hasExtra && showMode === 'fo' && (
                <p className="mt-2 text-[10px] text-amber-600 dark:text-amber-400">
                  Highlighted sets are not quantifier-free definable
                </p>
              )}

              {isExpanded && (
                <div className="mt-3 pt-3 border-t border-border">
                  <p className="text-xs text-muted-foreground">
                    {theory.extraNote}
                  </p>
                  {theory.hasQE && showMode === 'fo' && (
                    <p className="mt-2 text-xs text-module font-medium">
                      Since {theory.abbreviation} has QE, these are the same sets as the
                      quantifier-free definable sets.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
