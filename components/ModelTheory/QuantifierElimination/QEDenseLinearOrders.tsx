'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Formula {
  label: string;
  original: string;
  steps: { description: string; formula: string }[];
  result: string;
}

const FORMULAS: Formula[] = [
  {
    label: '\u2203y (x < y \u2227 y < z)',
    original: '\u2203y (x < y \u2227 y < z)',
    steps: [
      { description: 'Start with the original formula', formula: '\u2203y (x < y \u2227 y < z)' },
      { description: 'The quantifier \u2203y asks: is there an element between x and z?', formula: '\u2203y (x < y \u2227 y < z)' },
      { description: 'By density of DLO: between any two ordered elements, there exists another', formula: 'x < z \u2192 \u2203y (x < y \u2227 y < z)' },
      { description: 'The existential is equivalent to the order condition on the free variables', formula: 'x < z' },
    ],
    result: 'x < z',
  },
  {
    label: '\u2200y (y < x \u2228 x < y \u2228 x = y)',
    original: '\u2200y (y < x \u2228 x < y \u2228 x = y)',
    steps: [
      { description: 'Start with the original formula', formula: '\u2200y (y < x \u2228 x < y \u2228 x = y)' },
      { description: 'This says: for every y, either y < x, x < y, or x = y', formula: '\u2200y (y < x \u2228 x < y \u2228 x = y)' },
      { description: 'This is exactly the totality axiom for linear orders', formula: '\u2200y (y < x \u2228 x < y \u2228 x = y)' },
      { description: 'Since DLO includes totality as an axiom, this is always true', formula: '\u22a4 (True)' },
    ],
    result: '\u22a4 (True)',
  },
  {
    label: '\u2203y (x < y)',
    original: '\u2203y (x < y)',
    steps: [
      { description: 'Start with the original formula', formula: '\u2203y (x < y)' },
      { description: 'The quantifier \u2203y asks: is there an element greater than x?', formula: '\u2203y (x < y)' },
      { description: 'By the no-right-endpoint axiom of DLO: for every element, there is a greater one', formula: 'no-right-endpoint \u2192 \u2203y (x < y)' },
      { description: 'The formula is always true in any DLO', formula: '\u22a4 (True)' },
    ],
    result: '\u22a4 (True)',
  },
];

export function QEDenseLinearOrders() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);

  const formula = FORMULAS[selectedIdx];

  const handleReset = () => {
    setSelectedIdx(0);
    setCurrentStep(0);
  };

  const handleSelectFormula = (idx: number) => {
    setSelectedIdx(idx);
    setCurrentStep(0);
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          QE in Dense Linear Orders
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
        Choose a formula about a dense linear order and step through the elimination process.
      </p>

      {/* Formula selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {FORMULAS.map((f, i) => (
          <ToggleButton
            pressed={selectedIdx === i}
            onPressedChange={() => handleSelectFormula(i)}
            size="default"
            key={i}
            className="font-mono"
          >
            {f.label}
          </ToggleButton>
        ))}
      </div>

      {/* Side-by-side display */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-muted/50 rounded-lg p-4">
          <div className="text-xs font-medium text-muted-foreground mb-2">
            Original Formula
          </div>
          <div className="font-mono text-lg text-foreground">
            {formula.original}
          </div>
        </div>
        <div className="bg-primary/10 rounded-lg p-4">
          <div className="text-xs font-medium text-module mb-2">
            Current Form
          </div>
          <div className="font-mono text-lg text-module">
            {formula.steps[currentStep].formula}
          </div>
        </div>
      </div>

      {/* Steps */}
      <div className="mb-6 space-y-2">
        {formula.steps.map((step, i) => (
          <div
            key={i}
            className={`flex items-start gap-3 p-3 rounded-lg transition-colors ${
              i === currentStep
                ? 'bg-primary/10 border border-primary/30'
                : i < currentStep
                  ? 'bg-gray-50 dark:bg-gray-700/30 opacity-60'
                  : 'bg-gray-50 dark:bg-gray-700/30 opacity-30'
            }`}
          >
            <span
              className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                i === currentStep
                  ? 'bg-primary text-primary-foreground'
                  : i < currentStep
                    ? 'bg-emerald-200 dark:bg-emerald-800 text-module'
                    : 'bg-gray-200 dark:bg-gray-600 text-muted-foreground'
              }`}
            >
              {i + 1}
            </span>
            <div>
              <p className="text-sm text-foreground/80">{step.description}</p>
              <p className="font-mono text-sm text-module mt-1">
                {step.formula}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Step controls */}
      <div className="flex items-center gap-3">
        <ActionButton
          onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
          size="default"
          disabled={currentStep === 0}
        >
          Previous
        </ActionButton>
        <span className="text-sm text-muted-foreground">
          Step {currentStep + 1} of {formula.steps.length}
        </span>
        <ActionButton
          primary
          size="default"
          onClick={() => setCurrentStep(Math.min(formula.steps.length - 1, currentStep + 1))}
          disabled={currentStep === formula.steps.length - 1}
        >
          Next Step
        </ActionButton>
      </div>

      {/* Result */}
      {currentStep === formula.steps.length - 1 && (
        <div className="mt-4 bg-primary/10 rounded-lg p-4 border border-primary/30">
          <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">
            Quantifier-free result:{' '}
            <span className="font-mono text-base">{formula.result}</span>
          </p>
        </div>
      )}
    </div>
  );
}
