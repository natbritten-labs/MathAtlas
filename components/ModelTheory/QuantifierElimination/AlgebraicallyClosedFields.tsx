'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Example {
  label: string;
  original: string;
  steps: { description: string; formula: string }[];
  result: string;
  parameterDescription: string;
}

const EXAMPLES: Example[] = [
  {
    label: 'Quadratic: ax\u00b2 + bx + c = 0',
    original: '\u2203x (ax\u00b2 + bx + c = 0)',
    steps: [
      { description: 'Start with the existential formula', formula: '\u2203x (ax\u00b2 + bx + c = 0)' },
      { description: 'Case split on leading coefficient a', formula: '(a \u2260 0 \u2227 \u2203x(...)) \u2228 (a = 0 \u2227 \u2203x(bx + c = 0))' },
      { description: 'If a \u2260 0: polynomial is quadratic, so in ACF it always has a root', formula: '(a \u2260 0) \u2228 (a = 0 \u2227 \u2203x(bx + c = 0))' },
      { description: 'If a = 0 and b \u2260 0: linear, has root x = -c/b', formula: '(a \u2260 0) \u2228 (a = 0 \u2227 b \u2260 0) \u2228 (a = 0 \u2227 b = 0 \u2227 c = 0)' },
      { description: 'Final quantifier-free form', formula: 'a \u2260 0 \u2228 b \u2260 0 \u2228 c = 0' },
    ],
    result: 'a \u2260 0 \u2228 b \u2260 0 \u2228 c = 0',
    parameterDescription: 'The polynomial has a root iff it does not degenerate to a nonzero constant, i.e., at least one of a, b is nonzero, or c is also zero.',
  },
  {
    label: 'Linear: ax + b = 0',
    original: '\u2203x (ax + b = 0)',
    steps: [
      { description: 'Start with the existential formula', formula: '\u2203x (ax + b = 0)' },
      { description: 'Case split: a \u2260 0 or a = 0', formula: '(a \u2260 0 \u2227 \u2203x(ax + b = 0)) \u2228 (a = 0 \u2227 b = 0)' },
      { description: 'If a \u2260 0, the root x = -b/a always exists', formula: '(a \u2260 0) \u2228 (a = 0 \u2227 b = 0)' },
      { description: 'Simplified quantifier-free form', formula: 'a \u2260 0 \u2228 b = 0' },
    ],
    result: 'a \u2260 0 \u2228 b = 0',
    parameterDescription: 'A linear equation has a solution iff the leading coefficient is nonzero, or the equation is trivially 0 = 0.',
  },
  {
    label: 'Cubic: ax\u00b3 + bx\u00b2 + cx + d = 0',
    original: '\u2203x (ax\u00b3 + bx\u00b2 + cx + d = 0)',
    steps: [
      { description: 'Start with the existential formula', formula: '\u2203x (ax\u00b3 + bx\u00b2 + cx + d = 0)' },
      { description: 'If a \u2260 0: cubic polynomial, always has a root in ACF', formula: '(a \u2260 0) \u2228 (a = 0 \u2227 \u2203x(bx\u00b2 + cx + d = 0))' },
      { description: 'Reduce to quadratic case when a = 0', formula: '(a \u2260 0) \u2228 (b \u2260 0) \u2228 (a = 0 \u2227 b = 0 \u2227 \u2203x(cx + d = 0))' },
      { description: 'Reduce to linear case', formula: '(a \u2260 0) \u2228 (b \u2260 0) \u2228 (c \u2260 0) \u2228 (a = 0 \u2227 b = 0 \u2227 c = 0 \u2227 d = 0)' },
      { description: 'Final quantifier-free form', formula: 'a \u2260 0 \u2228 b \u2260 0 \u2228 c \u2260 0 \u2228 d = 0' },
    ],
    result: 'a \u2260 0 \u2228 b \u2260 0 \u2228 c \u2260 0 \u2228 d = 0',
    parameterDescription: 'A cubic has a root iff it is not the trivial polynomial 0 = d with d nonzero.',
  },
];

const REGION_COLORS = {
  hasSolution: 'bg-emerald-200 dark:bg-emerald-700/40',
  noSolution: 'bg-red-100 dark:bg-red-900/20',
};

export function AlgebraicallyClosedFields() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [coeffA, setCoeffA] = useState(1);
  const [coeffB, setCoeffB] = useState(0);
  const [coeffC, setCoeffC] = useState(-1);

  const example = EXAMPLES[selectedIdx];

  const handleReset = () => {
    setSelectedIdx(0);
    setCurrentStep(0);
    setCoeffA(1);
    setCoeffB(0);
    setCoeffC(-1);
  };

  const handleSelectExample = (idx: number) => {
    setSelectedIdx(idx);
    setCurrentStep(0);
  };

  const hasSolution = coeffA !== 0 || coeffB !== 0 || coeffC === 0;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          QE in Algebraically Closed Fields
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
        Choose a polynomial equation and watch the quantifier elimination process. Then
        experiment with coefficients to see which parameter values yield solutions.
      </p>

      {/* Example selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {EXAMPLES.map((ex, i) => (
          <ToggleButton
            pressed={selectedIdx === i}
            onPressedChange={() => handleSelectExample(i)}
            size="default"
            key={i}
          >
            {ex.label}
          </ToggleButton>
        ))}
      </div>

      {/* Step-by-step elimination */}
      <div className="mb-6 space-y-2">
        {example.steps.map((step, i) => (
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
      <div className="flex items-center gap-3 mb-6">
        <ActionButton
          onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
          size="default"
          disabled={currentStep === 0}
        >
          Previous
        </ActionButton>
        <span className="text-sm text-muted-foreground">
          Step {currentStep + 1} of {example.steps.length}
        </span>
        <ActionButton
          primary
          size="default"
          onClick={() => setCurrentStep(Math.min(example.steps.length - 1, currentStep + 1))}
          disabled={currentStep === example.steps.length - 1}
        >
          Next Step
        </ActionButton>
      </div>

      {/* Interactive coefficient explorer (for quadratic) */}
      {selectedIdx === 0 && (
        <div className="border-t border-border pt-5">
          <h4 className="text-sm font-semibold text-foreground/80 mb-3">
            Coefficient Explorer: ax&sup2; + bx + c = 0 in ACF
          </h4>
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                a = {coeffA}
              </label>
              <RangeInput
                min={-3}
                max={3}
                value={coeffA}
                onChange={(e) => setCoeffA(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                b = {coeffB}
              </label>
              <RangeInput
                min={-3}
                max={3}
                value={coeffB}
                onChange={(e) => setCoeffB(Number(e.target.value))}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                c = {coeffC}
              </label>
              <RangeInput
                min={-3}
                max={3}
                value={coeffC}
                onChange={(e) => setCoeffC(Number(e.target.value))}
                className="w-full"
              />
            </div>
          </div>

          {/* Solution region visualization */}
          <div className={`rounded-lg p-4 ${hasSolution ? REGION_COLORS.hasSolution : REGION_COLORS.noSolution}`}>
            <div className="flex items-center gap-2 mb-2">
              <span className={`w-3 h-3 rounded-full ${hasSolution ? 'bg-emerald-500' : 'bg-red-400'}`} />
              <span className="text-sm font-medium text-foreground">
                {hasSolution ? 'Solution exists in ACF' : 'No solution (0 = c with c \u2260 0)'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-mono">
              QE result: a {'\u2260'} 0 {'\u2228'} b {'\u2260'} 0 {'\u2228'} c = 0
              {' \u2192 '}
              {coeffA} {'\u2260'} 0 {'\u2228'} {coeffB} {'\u2260'} 0 {'\u2228'} {coeffC} = 0
              {' \u2192 '}
              {coeffA !== 0 ? 'True' : coeffB !== 0 ? 'True' : coeffC === 0 ? 'True' : 'False'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
