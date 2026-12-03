'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Sentence {
  text: string;
  description: string;
}

const THEORY_SENTENCES: Sentence[] = [
  { text: '\u2200x \u2200y \u2200z ((x < y \u2227 y < z) \u2192 x < z)', description: 'Transitivity' },
  { text: '\u2200x \u2200y (x < y \u2228 x = y \u2228 y < x)', description: 'Totality' },
  { text: '\u2200x \u00ACx < x', description: 'Irreflexivity' },
  { text: '\u2200x \u2200y (x < y \u2192 \u2203z (x < z \u2227 z < y))', description: 'Density' },
  { text: '\u2200x \u2203y (x < y)', description: 'No maximum' },
  { text: '\u2200x \u2203y (y < x)', description: 'No minimum' },
  { text: 'c\u2080 \u2260 c\u2081', description: 'At least 2 elements' },
  { text: 'c\u2082 \u2260 c\u2080 \u2227 c\u2082 \u2260 c\u2081', description: 'At least 3 elements' },
  { text: 'c\u2083 \u2260 c\u2080 \u2227 c\u2083 \u2260 c\u2081 \u2227 c\u2083 \u2260 c\u2082', description: 'At least 4 elements' },
];

const FINITE_MODELS: string[][] = [
  ['a < b'],
  ['a < b'],
  ['a < b'],
  ['{a} (density holds vacuously)'],
  ['Q ≥ 0 (no maximum, but a minimum)'],
  ['Q (all rationals)'],
  ['Q with c₀ = 0, c₁ = 1'],
  ['Q with c₀ = 0, c₁ = 1, c₂ = 2'],
  ['Q with c₀ = 0, c₁ = 1, c₂ = 2, c₃ = 3'],
];

export function CompactnessVisualizer() {
  const [addedCount, setAddedCount] = useState(0);

  const handleAdd = () => {
    if (addedCount < THEORY_SENTENCES.length) {
      setAddedCount((c) => c + 1);
    }
  };

  const handleReset = () => {
    setAddedCount(0);
  };

  const allAdded = addedCount === THEORY_SENTENCES.length;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Compactness Visualizer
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
        Build a theory of dense linear orders one axiom at a time. Every finite subset has a
        model -- so by compactness, the entire infinite theory has a model.
      </p>

      <ActionButton primary size="default" onClick={handleAdd} disabled={allAdded} className="mb-6">
        {allAdded ? 'All axioms added' : 'Add Axiom'}
      </ActionButton>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sentences column */}
        <div>
          <h4 className="text-sm font-medium text-muted-foreground mb-2">
            Theory T ({addedCount} sentence{addedCount !== 1 ? 's' : ''})
          </h4>
          <div className="space-y-2">
            {THEORY_SENTENCES.map((s, i) => (
              <div
                key={i}
                className={`flex items-start gap-2 p-2 rounded-lg transition-all duration-300 ${
                  i < addedCount
                    ? 'bg-primary/10 border border-primary/30'
                    : 'bg-gray-50 dark:bg-gray-700/50 border border-border opacity-40'
                }`}
              >
                <span
                  className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                    i < addedCount
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-gray-300 dark:bg-gray-600 text-muted-foreground'
                  }`}
                >
                  {i < addedCount ? '\u2713' : (i + 1)}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-mono text-foreground/80 break-all">
                    {s.text}
                  </p>
                  <p className="text-xs text-muted-foreground">{s.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Finite models column */}
        <div>
          <h4 className="text-sm font-medium text-muted-foreground mb-2">
            Models of finite subsets
          </h4>
          {addedCount === 0 ? (
            <div className="text-sm text-muted-foreground italic p-4">
              Add axioms to see finite models...
            </div>
          ) : (
            <div className="space-y-2">
              {Array.from({ length: addedCount }, (_, i) => (
                <div
                  key={i}
                  className="p-2 rounded-lg bg-primary/10 border border-primary/30"
                >
                  <p className="text-xs text-muted-foreground">
                    {'{'}axioms 1..{i + 1}{'}'} satisfied by:
                  </p>
                  <p className="text-sm font-mono text-module">
                    {FINITE_MODELS[i]}
                  </p>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
                    consistent
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Compactness conclusion */}
      {allAdded && (
        <div className="mt-6 bg-primary/10 rounded-lg p-4 border border-primary/30">
          <p className="text-sm text-emerald-800 dark:text-emerald-200 font-medium mb-1">
            Compactness Theorem applies!
          </p>
          <p className="text-sm text-foreground/80">
            Every finite subset of T has a model, so by the Compactness Theorem, the entire
            theory T has a model. That model is the rational numbers Q with the usual ordering --
            a countable dense linear order without endpoints.
          </p>
        </div>
      )}
    </div>
  );
}
