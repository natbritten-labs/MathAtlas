'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Check, AlertCircle } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface ProofExample {
  id: string;
  title: string;
  statement: string;
  baseCase: {
    n: number;
    lhs: string;
    rhs: string;
    explanation: string;
  };
  inductiveHypothesis: string;
  inductiveStep: {
    goal: string;
    steps: string[];
  };
}

const PROOF_EXAMPLES: ProofExample[] = [
  {
    id: 'sum',
    title: 'Sum of First n Integers',
    statement: 'For all n ≥ 1: 1 + 2 + 3 + ... + n = n(n+1)/2',
    baseCase: {
      n: 1,
      lhs: '1',
      rhs: '1(1+1)/2 = 1',
      explanation: 'When n=1, both sides equal 1.',
    },
    inductiveHypothesis: 'Assume P(k) is true: 1 + 2 + ... + k = k(k+1)/2',
    inductiveStep: {
      goal: 'Prove P(k+1): 1 + 2 + ... + k + (k+1) = (k+1)(k+2)/2',
      steps: [
        '1 + 2 + ... + k + (k+1)',
        '= k(k+1)/2 + (k+1)     [by inductive hypothesis]',
        '= k(k+1)/2 + 2(k+1)/2  [common denominator]',
        '= (k+1)(k+2)/2         [factor out (k+1)]',
        '= (k+1)((k+1)+1)/2     [this is P(k+1)] ✓',
      ],
    },
  },
  {
    id: 'squares',
    title: 'Sum of First n Squares',
    statement: 'For all n ≥ 1: 1² + 2² + ... + n² = n(n+1)(2n+1)/6',
    baseCase: {
      n: 1,
      lhs: '1² = 1',
      rhs: '1(2)(3)/6 = 1',
      explanation: 'When n=1, both sides equal 1.',
    },
    inductiveHypothesis: 'Assume P(k) is true: 1² + 2² + ... + k² = k(k+1)(2k+1)/6',
    inductiveStep: {
      goal: 'Prove P(k+1): 1² + ... + k² + (k+1)² = (k+1)(k+2)(2k+3)/6',
      steps: [
        '1² + 2² + ... + k² + (k+1)²',
        '= k(k+1)(2k+1)/6 + (k+1)²  [by inductive hypothesis]',
        '= (k+1)[k(2k+1)/6 + (k+1)]  [factor out (k+1)]',
        '= (k+1)[k(2k+1) + 6(k+1)]/6',
        '= (k+1)(2k² + 7k + 6)/6',
        '= (k+1)(k+2)(2k+3)/6       [factor] ✓',
      ],
    },
  },
  {
    id: 'power',
    title: 'Powers of 2',
    statement: 'For all n ≥ 0: 2⁰ + 2¹ + 2² + ... + 2ⁿ = 2ⁿ⁺¹ - 1',
    baseCase: {
      n: 0,
      lhs: '2⁰ = 1',
      rhs: '2¹ - 1 = 1',
      explanation: 'When n=0, both sides equal 1.',
    },
    inductiveHypothesis: 'Assume P(k) is true: 2⁰ + 2¹ + ... + 2ᵏ = 2ᵏ⁺¹ - 1',
    inductiveStep: {
      goal: 'Prove P(k+1): 2⁰ + 2¹ + ... + 2ᵏ + 2ᵏ⁺¹ = 2ᵏ⁺² - 1',
      steps: [
        '2⁰ + 2¹ + ... + 2ᵏ + 2ᵏ⁺¹',
        '= (2ᵏ⁺¹ - 1) + 2ᵏ⁺¹    [by inductive hypothesis]',
        '= 2 · 2ᵏ⁺¹ - 1          [combine like terms]',
        '= 2ᵏ⁺² - 1              [simplify] ✓',
      ],
    },
  },
];

export function InductionProofBuilder() {
  const [selectedExample, setSelectedExample] = useState<ProofExample>(PROOF_EXAMPLES[0]);
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
  const [expandedSection, setExpandedSection] = useState<string | null>('base');

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const markComplete = (stepId: string) => {
    setCompletedSteps((prev) => new Set(prev).add(stepId));
  };

  const resetProof = (example: ProofExample) => {
    setSelectedExample(example);
    setCompletedSteps(new Set());
    setExpandedSection('base');
  };

  const isStepComplete = (stepId: string) => completedSteps.has(stepId);
  const allComplete =
    isStepComplete('base') && isStepComplete('hypothesis') && isStepComplete('step');

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        Induction Proof Builder
      </h3>
      <p className="text-muted-foreground mb-4">
        Walk through complete induction proofs step by step. Understand each part before moving on.
      </p>

      {/* Example selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {PROOF_EXAMPLES.map((example) => (
          <ToggleButton
            pressed={selectedExample.id === example.id}
            onPressedChange={() => resetProof(example)}
            tone="rose"
            size="default"
            key={example.id}
          >
            {example.title}
          </ToggleButton>
        ))}
      </div>

      {/* Statement */}
      <div className="mb-6 p-4 bg-muted/50 rounded-lg border-l-4 border-rose-500">
        <h4 className="font-semibold text-foreground mb-1">Statement to Prove</h4>
        <p className="text-foreground/80 font-mono">{selectedExample.statement}</p>
      </div>

      {/* Proof structure */}
      <div className="space-y-3">
        {/* Base Case */}
        <div
          className={`border rounded-lg transition-colors ${
            isStepComplete('base')
              ? 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20'
              : expandedSection === 'base'
                ? 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-900/20'
                : 'border-border'
          }`}
        >
          <button
            onClick={() => toggleSection('base')}
            className="w-full flex items-center gap-3 p-4 text-left"
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                isStepComplete('base')
                  ? 'bg-green-500 text-white'
                  : 'bg-rose-500 text-white'
              }`}
            >
              {isStepComplete('base') ? <Check className="w-5 h-5" /> : '1'}
            </div>
            <span className="flex-1 font-semibold text-foreground">
              Base Case (n = {selectedExample.baseCase.n})
            </span>
            {expandedSection === 'base' ? (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronRight className="w-5 h-5 text-gray-500" />
            )}
          </button>

          {expandedSection === 'base' && (
            <div className="px-4 pb-4">
              <div className="ml-11 space-y-3">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                    <div className="text-xs text-blue-600 dark:text-blue-400 mb-1">Left side</div>
                    <div className="font-mono text-blue-800 dark:text-blue-200">
                      {selectedExample.baseCase.lhs}
                    </div>
                  </div>
                  <div className="p-3 bg-purple-50 dark:bg-purple-900/30 rounded-lg">
                    <div className="text-xs text-purple-600 dark:text-purple-400 mb-1">Right side</div>
                    <div className="font-mono text-purple-800 dark:text-purple-200">
                      {selectedExample.baseCase.rhs}
                    </div>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  {selectedExample.baseCase.explanation}
                </p>
                {!isStepComplete('base') && (
                  <ActionButton onClick={() => markComplete('base')} size="default">
                    I understand the base case
                  </ActionButton>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Inductive Hypothesis */}
        <div
          className={`border rounded-lg transition-colors ${
            isStepComplete('hypothesis')
              ? 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20'
              : expandedSection === 'hypothesis'
                ? 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-900/20'
                : 'border-border'
          }`}
        >
          <button
            onClick={() => toggleSection('hypothesis')}
            className="w-full flex items-center gap-3 p-4 text-left"
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                isStepComplete('hypothesis')
                  ? 'bg-green-500 text-white'
                  : 'bg-rose-500 text-white'
              }`}
            >
              {isStepComplete('hypothesis') ? <Check className="w-5 h-5" /> : '2'}
            </div>
            <span className="flex-1 font-semibold text-foreground">
              Inductive Hypothesis
            </span>
            {expandedSection === 'hypothesis' ? (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronRight className="w-5 h-5 text-gray-500" />
            )}
          </button>

          {expandedSection === 'hypothesis' && (
            <div className="px-4 pb-4">
              <div className="ml-11 space-y-3">
                <div className="p-3 bg-yellow-50 dark:bg-yellow-900/30 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-yellow-800 dark:text-yellow-200 font-mono">
                      {selectedExample.inductiveHypothesis}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  We assume the statement is true for some arbitrary k. This is what we&apos;ll use
                  to prove the next case.
                </p>
                {!isStepComplete('hypothesis') && (
                  <ActionButton onClick={() => markComplete('hypothesis')} size="default">
                    I understand the hypothesis
                  </ActionButton>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Inductive Step */}
        <div
          className={`border rounded-lg transition-colors ${
            isStepComplete('step')
              ? 'border-green-300 dark:border-green-700 bg-green-50 dark:bg-green-900/20'
              : expandedSection === 'step'
                ? 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-900/20'
                : 'border-border'
          }`}
        >
          <button
            onClick={() => toggleSection('step')}
            className="w-full flex items-center gap-3 p-4 text-left"
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                isStepComplete('step')
                  ? 'bg-green-500 text-white'
                  : 'bg-rose-500 text-white'
              }`}
            >
              {isStepComplete('step') ? <Check className="w-5 h-5" /> : '3'}
            </div>
            <span className="flex-1 font-semibold text-foreground">
              Inductive Step (k → k+1)
            </span>
            {expandedSection === 'step' ? (
              <ChevronDown className="w-5 h-5 text-gray-500" />
            ) : (
              <ChevronRight className="w-5 h-5 text-gray-500" />
            )}
          </button>

          {expandedSection === 'step' && (
            <div className="px-4 pb-4">
              <div className="ml-11 space-y-3">
                <div className="p-3 bg-purple-50 dark:bg-purple-900/30 rounded-lg">
                  <div className="text-xs text-purple-600 dark:text-purple-400 mb-1">Goal</div>
                  <p className="font-mono text-sm text-purple-800 dark:text-purple-200">
                    {selectedExample.inductiveStep.goal}
                  </p>
                </div>

                <div className="space-y-1 font-mono text-sm">
                  {selectedExample.inductiveStep.steps.map((step, i) => (
                    <div
                      key={i}
                      className={`p-2 rounded ${
                        i === selectedExample.inductiveStep.steps.length - 1
                          ? 'bg-green-100 dark:bg-green-900/50 text-green-800 dark:text-green-200'
                          : 'text-foreground/80'
                      }`}
                    >
                      {step}
                    </div>
                  ))}
                </div>

                {!isStepComplete('step') && (
                  <ActionButton onClick={() => markComplete('step')} size="default">
                    I understand the inductive step
                  </ActionButton>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Completion message */}
      {allComplete && (
        <div className="mt-6 p-4 bg-green-100 dark:bg-green-900/50 rounded-lg border border-green-200 dark:border-green-800">
          <h4 className="font-semibold text-green-800 dark:text-green-200 mb-1">
            Proof Complete!
          </h4>
          <p className="text-sm text-green-700 dark:text-green-300">
            By mathematical induction, the statement is true for all n ≥ {selectedExample.baseCase.n}.
            The base case establishes P({selectedExample.baseCase.n}), and the inductive step shows
            P(k) → P(k+1) for all k, so the statement holds for every value.
          </p>
        </div>
      )}
    </div>
  );
}
