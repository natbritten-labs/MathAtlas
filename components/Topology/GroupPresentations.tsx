'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface PresentationExample {
  id: string;
  name: string;
  originalPresentation: string;
  steps: {
    operation: string;
    presentation: string;
    explanation: string;
  }[];
  finalPresentation: string;
  groupName: string;
}

const PRESENTATION_EXAMPLES: PresentationExample[] = [
  {
    id: 'trefoil',
    name: 'Trefoil Simplification',
    originalPresentation: '⟨x₁, x₂, x₃ | x₁x₂x₁⁻¹ = x₃, x₂x₃x₂⁻¹ = x₁, x₃x₁x₃⁻¹ = x₂⟩',
    steps: [
      {
        operation: 'Eliminate x₃',
        presentation: '⟨x₁, x₂ | x₂x₁x₂x₁⁻¹x₂⁻¹ = x₁⟩',
        explanation: 'Substitute x₃ = x₁x₂x₁⁻¹ into the second relation (the third becomes redundant)',
      },
      {
        operation: 'Simplify relation',
        presentation: '⟨x₁, x₂ | x₂x₁x₂ = x₁x₂x₁⟩',
        explanation: 'Multiply both sides by x₂x₁ on the right',
      },
      {
        operation: 'Rename generators',
        presentation: '⟨a, b | aba = bab⟩',
        explanation: 'Standard form: a = x₁, b = x₂',
      },
    ],
    finalPresentation: '⟨a, b | aba = bab⟩',
    groupName: 'Braid group B₃',
  },
  {
    id: 'unknot',
    name: 'Unknot Simplification',
    originalPresentation: '⟨x, y | y = xxx⁻¹, x = yyy⁻¹⟩',
    steps: [
      {
        operation: 'Simplify relations',
        presentation: '⟨x, y | y = x⟩',
        explanation: 'Each kink conjugates a generator by itself, so both relations reduce to y = x',
      },
      {
        operation: 'Eliminate y',
        presentation: '⟨x | ⟩',
        explanation: 'Substitute y = x and drop the redundant generator (Tietze move)',
      },
    ],
    finalPresentation: '⟨x | ⟩ ≅ ℤ',
    groupName: 'Infinite cyclic group',
  },
  {
    id: 'hopf',
    name: 'Hopf Link',
    originalPresentation: '⟨a, b | aba⁻¹b⁻¹ = e⟩',
    steps: [
      {
        operation: 'Rewrite relation',
        presentation: '⟨a, b | ab = ba⟩',
        explanation: 'The relation says a and b commute',
      },
      {
        operation: 'Abelianization',
        presentation: '⟨a, b | ⟩<sub>ab</sub> ≅ ℤ × ℤ',
        explanation: 'Free abelian group on two generators',
      },
    ],
    finalPresentation: '⟨a, b | ab = ba⟩ ≅ ℤ × ℤ',
    groupName: 'Free abelian group (rank 2)',
  },
];

/**
 * Demo 3: Group Presentations
 * Learn how to work with and simplify group presentations
 */
export function GroupPresentations() {
  const [selectedExample, setSelectedExample] = useState<PresentationExample>(
    PRESENTATION_EXAMPLES[0]
  );
  const [currentStep, setCurrentStep] = useState(0);

  const totalSteps = selectedExample.steps.length;

  return (
    <>
      {/* Example Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select an Example
        </label>
        <div className="grid md:grid-cols-3 gap-3">
          {PRESENTATION_EXAMPLES.map((example) => (
            <button
              key={example.id}
              onClick={() => {
                setSelectedExample(example);
                setCurrentStep(0);
              }}
              className={`p-3 rounded-lg border-2 transition-all text-left ${
                selectedExample.id === example.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="font-semibold text-foreground text-sm">
                {example.name}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {example.groupName}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Original Presentation */}
      <div className="mb-6 p-4 bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-950 dark:to-orange-950 rounded-lg border border-red-200 dark:border-red-800">
        <h4 className="font-semibold text-red-900 dark:text-red-200 mb-2">
          Original (Wirtinger) Presentation
        </h4>
        <div className="p-3 bg-card rounded-lg font-mono text-sm text-foreground text-center">
          {selectedExample.originalPresentation}
        </div>
        <p className="text-xs text-red-700 dark:text-red-400 mt-2">
          Directly from the knot diagram - often has redundant generators and relations
        </p>
      </div>

      {/* Step-by-Step Simplification */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-semibold text-foreground">
            Simplification Steps
          </h4>
          <div className="flex items-center gap-2">
            <ActionButton
              primary
              size="default"
              onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
              disabled={currentStep === 0}
            >
              ← Previous
            </ActionButton>
            <span className="text-sm text-muted-foreground">
              Step {currentStep + 1} / {totalSteps}
            </span>
            <ActionButton
              primary
              size="default"
              onClick={() => setCurrentStep(Math.min(totalSteps - 1, currentStep + 1))}
              disabled={currentStep === totalSteps - 1}
            >
              Next →
            </ActionButton>
          </div>
        </div>

        <div className="space-y-4">
          {selectedExample.steps.map((step, index) => (
            <div
              key={index}
              className={`p-4 rounded-lg border-2 transition-all ${
                index === currentStep
                  ? 'bg-primary/10 border-purple-500'
                  : index < currentStep
                    ? 'bg-green-50 dark:bg-green-900/20 border-green-300 dark:border-green-700 opacity-60'
                    : 'bg-muted border-border opacity-40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="font-semibold text-foreground">
                  {index + 1}. {step.operation}
                </div>
                {index < currentStep && (
                  <span className="text-green-600 dark:text-green-400 text-sm">✓</span>
                )}
                {index === currentStep && (
                  <span className="text-module text-sm">
                    Current Step
                  </span>
                )}
              </div>
              <div className="p-3 bg-card rounded font-mono text-sm text-foreground mb-2">
                {step.presentation}
              </div>
              <p className="text-sm text-foreground/80">
                {step.explanation}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Final Presentation */}
      <div className="mb-6 p-4 bg-gradient-to-r from-green-50 to-cyan-50 dark:from-green-950 dark:to-cyan-950 rounded-lg border border-green-200 dark:border-green-800">
        <h4 className="font-semibold text-green-900 dark:text-green-200 mb-2">
          Final (Simplified) Presentation
        </h4>
        <div className="p-3 bg-card rounded-lg font-mono text-lg text-foreground text-center mb-2">
          {selectedExample.finalPresentation}
        </div>
        <p className="text-sm text-green-800 dark:text-green-300 text-center">
          This is the <strong>{selectedExample.groupName}</strong>
        </p>
      </div>

      {/* Tietze Transformations */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-3">
          Tietze Transformations
        </h4>
        <p className="text-sm text-blue-800 dark:text-blue-300 mb-3">
          The allowed operations that preserve the group isomorphism class:
        </p>
        <div className="space-y-2">
          <div className="p-3 bg-card rounded">
            <div className="font-semibold text-blue-900 dark:text-blue-200 text-sm mb-1">
              T1: Add/Remove Generator
            </div>
            <div className="text-xs text-blue-700 dark:text-blue-400">
              Add a new generator with a relation defining it in terms of existing generators (or
              remove such a generator)
            </div>
          </div>
          <div className="p-3 bg-card rounded">
            <div className="font-semibold text-blue-900 dark:text-blue-200 text-sm mb-1">
              T2: Add/Remove Relation
            </div>
            <div className="text-xs text-blue-700 dark:text-blue-400">
              Add a relation that follows from existing relations (or remove a redundant relation)
            </div>
          </div>
          <div className="p-3 bg-card rounded">
            <div className="font-semibold text-blue-900 dark:text-blue-200 text-sm mb-1">
              T3: Substitute
            </div>
            <div className="text-xs text-blue-700 dark:text-blue-400">
              Replace a generator everywhere with an expression in terms of other generators
            </div>
          </div>
          <div className="p-3 bg-card rounded">
            <div className="font-semibold text-blue-900 dark:text-blue-200 text-sm mb-1">
              T4: Conjugate/Multiply Relations
            </div>
            <div className="text-xs text-blue-700 dark:text-blue-400">
              Replace a relation with its conjugate or product with another relation
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="mb-6 overflow-hidden rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-primary/10">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Example
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-purple-900 dark:text-purple-200">
                Original Generators
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-purple-900 dark:text-purple-200">
                Final Generators
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Result
              </th>
            </tr>
          </thead>
          <tbody>
            {PRESENTATION_EXAMPLES.map((example, index) => (
              <tr
                key={example.id}
                className={`border-t border-border ${
                  index % 2 === 0 ? 'bg-card' : 'bg-muted'
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground">
                  {example.name}
                </td>
                <td className="px-4 py-3 text-center font-mono text-sm text-foreground/80">
                  {example.id === 'trefoil' ? '3' : '2'}
                </td>
                <td className="px-4 py-3 text-center font-mono text-sm text-foreground/80">
                  {example.id === 'unknot' ? '1' : '2'}
                </td>
                <td className="px-4 py-3 text-sm text-foreground/80">
                  {example.groupName}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </>
  );
}
