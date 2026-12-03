'use client';

import React, { useState } from 'react';
import { ChevronRight, ChevronLeft, RotateCcw, Check } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface ProofStep {
  id: number;
  title: string;
  content: string;
  math?: string;
  note?: string;
  type: 'setup' | 'assumption' | 'definition' | 'derivation' | 'conclusion';
}

interface ProofExample {
  id: string;
  name: string;
  statement: string;
  steps: ProofStep[];
}

const PROOF_EXAMPLES: ProofExample[] = [
  {
    id: 'sum-even',
    name: 'Sum of two even numbers is even',
    statement: 'If m and n are even integers, then m + n is even',
    steps: [
      {
        id: 0,
        title: 'State the Goal',
        content: 'We want to prove: If m and n are even, then m + n is even.',
        math: 'P → Q where P = "m and n are even", Q = "m + n is even"',
        type: 'setup',
      },
      {
        id: 1,
        title: 'Assume P',
        content: 'Assume m and n are both even integers.',
        math: 'Let m and n be even integers',
        note: 'In direct proof, we always start by assuming the hypothesis P is true',
        type: 'assumption',
      },
      {
        id: 2,
        title: 'Apply the Definition',
        content: 'By the definition of even numbers, we can write:',
        math: 'm = 2j and n = 2k, for some integers j and k',
        note: 'Always translate "even" into the algebraic form "2 times something"',
        type: 'definition',
      },
      {
        id: 3,
        title: 'Compute m + n',
        content: 'Now we compute the sum:',
        math: 'm + n = 2j + 2k',
        type: 'derivation',
      },
      {
        id: 4,
        title: 'Factor the Result',
        content: 'Factor out the common factor of 2:',
        math: 'm + n = 2(j + k)',
        note: 'This step is crucial—we need to show m + n has the form 2 × (integer)',
        type: 'derivation',
      },
      {
        id: 5,
        title: 'Recognize the Form',
        content: 'Since j and k are integers, (j + k) is also an integer. Let t = j + k.',
        math: 'm + n = 2t, where t is an integer',
        type: 'derivation',
      },
      {
        id: 6,
        title: 'Conclude Q',
        content: 'Since m + n = 2t for some integer t, m + n is even by definition.',
        math: '∴ m + n is even ∎',
        note: 'We have derived Q from P using only valid logical steps',
        type: 'conclusion',
      },
    ],
  },
  {
    id: 'even-squared',
    name: 'Square of an even number is even',
    statement: 'If n is even, then n² is even',
    steps: [
      {
        id: 0,
        title: 'State the Goal',
        content: 'We want to prove: If n is even, then n² is even.',
        math: 'P → Q where P = "n is even", Q = "n² is even"',
        type: 'setup',
      },
      {
        id: 1,
        title: 'Assume P',
        content: 'Assume n is an even integer.',
        math: 'Let n be an even integer',
        type: 'assumption',
      },
      {
        id: 2,
        title: 'Apply the Definition',
        content: 'By the definition of even numbers:',
        math: 'n = 2k, for some integer k',
        type: 'definition',
      },
      {
        id: 3,
        title: 'Compute n²',
        content: 'Square both sides of n = 2k:',
        math: 'n² = (2k)² = 4k²',
        type: 'derivation',
      },
      {
        id: 4,
        title: 'Factor the Result',
        content: 'Rewrite to show n² is twice an integer:',
        math: 'n² = 4k² = 2(2k²)',
        note: 'We factor out 2 to reveal the "even" structure',
        type: 'derivation',
      },
      {
        id: 5,
        title: 'Recognize the Form',
        content: 'Since k is an integer, 2k² is also an integer. Let t = 2k².',
        math: 'n² = 2t, where t = 2k² is an integer',
        type: 'derivation',
      },
      {
        id: 6,
        title: 'Conclude Q',
        content: 'Since n² = 2t for some integer t, n² is even by definition.',
        math: '∴ n² is even ∎',
        type: 'conclusion',
      },
    ],
  },
  {
    id: 'odd-product',
    name: 'Product of two odd numbers is odd',
    statement: 'If m and n are odd integers, then mn is odd',
    steps: [
      {
        id: 0,
        title: 'State the Goal',
        content: 'We want to prove: If m and n are odd, then mn is odd.',
        math: 'P → Q where P = "m and n are odd", Q = "mn is odd"',
        type: 'setup',
      },
      {
        id: 1,
        title: 'Assume P',
        content: 'Assume m and n are both odd integers.',
        math: 'Let m and n be odd integers',
        type: 'assumption',
      },
      {
        id: 2,
        title: 'Apply the Definition',
        content: 'By the definition of odd numbers:',
        math: 'm = 2j + 1 and n = 2k + 1, for some integers j and k',
        note: 'Odd means "2 times something, plus 1"',
        type: 'definition',
      },
      {
        id: 3,
        title: 'Compute mn',
        content: 'Multiply the two expressions:',
        math: 'mn = (2j + 1)(2k + 1)',
        type: 'derivation',
      },
      {
        id: 4,
        title: 'Expand the Product',
        content: 'Use FOIL or distribution to expand:',
        math: 'mn = 4jk + 2j + 2k + 1',
        type: 'derivation',
      },
      {
        id: 5,
        title: 'Factor Strategically',
        content: 'Group terms to reveal the odd structure:',
        math: 'mn = 2(2jk + j + k) + 1',
        note: 'We factor out 2 from the first three terms',
        type: 'derivation',
      },
      {
        id: 6,
        title: 'Recognize the Form',
        content: 'Let t = 2jk + j + k, which is an integer.',
        math: 'mn = 2t + 1, where t is an integer',
        note: 'This is exactly the form of an odd number!',
        type: 'derivation',
      },
      {
        id: 7,
        title: 'Conclude Q',
        content: 'Since mn = 2t + 1 for some integer t, mn is odd by definition.',
        math: '∴ mn is odd ∎',
        type: 'conclusion',
      },
    ],
  },
];

export function DirectProofStepThroughDemo() {
  const [selectedProof, setSelectedProof] = useState<ProofExample>(PROOF_EXAMPLES[0]);
  const [currentStep, setCurrentStep] = useState(0);

  const step = selectedProof.steps[currentStep];
  const isComplete = currentStep === selectedProof.steps.length - 1;

  const handleNext = () => {
    if (currentStep < selectedProof.steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
  };

  const handleSelectProof = (proof: ProofExample) => {
    setSelectedProof(proof);
    setCurrentStep(0);
  };

  const getStepColor = (type: ProofStep['type']) => {
    switch (type) {
      case 'setup':
        return 'bg-blue-50 dark:bg-blue-950 border-blue-300 dark:border-blue-700';
      case 'assumption':
        return 'bg-yellow-50 dark:bg-yellow-950 border-yellow-300 dark:border-yellow-700';
      case 'definition':
        return 'bg-indigo-50 dark:bg-indigo-950 border-indigo-300 dark:border-indigo-700';
      case 'derivation':
        return 'bg-purple-50 dark:bg-purple-950 border-purple-300 dark:border-purple-700';
      case 'conclusion':
        return 'bg-green-50 dark:bg-green-950 border-green-300 dark:border-green-700';
    }
  };

  const getStepTextColor = (type: ProofStep['type']) => {
    switch (type) {
      case 'setup':
        return 'text-blue-800 dark:text-blue-200';
      case 'assumption':
        return 'text-yellow-800 dark:text-yellow-200';
      case 'definition':
        return 'text-indigo-800 dark:text-indigo-200';
      case 'derivation':
        return 'text-purple-800 dark:text-purple-200';
      case 'conclusion':
        return 'text-green-800 dark:text-green-200';
    }
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        Step-Through Direct Proofs
      </h3>
      <p className="text-muted-foreground mb-4">
        Walk through complete direct proofs step by step. See how we assume P and logically derive Q.
      </p>

      {/* Proof selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a proof:
        </label>
        <div className="grid md:grid-cols-3 gap-2">
          {PROOF_EXAMPLES.map((proof) => (
            <button
              key={proof.id}
              onClick={() => handleSelectProof(proof)}
              className={`p-3 text-left rounded-lg border-2 transition-all text-sm ${
                selectedProof.id === proof.id
                  ? 'border-rose-500 bg-rose-50 dark:bg-rose-950'
                  : 'border-border hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              <div className="font-medium text-foreground">{proof.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Statement display */}
      <div className="p-3 bg-rose-100 dark:bg-rose-900/30 rounded-lg border border-rose-200 dark:border-rose-800 mb-6">
        <div className="text-xs text-rose-600 dark:text-rose-400 mb-1">Statement (P → Q):</div>
        <div className="font-medium text-rose-800 dark:text-rose-200">{selectedProof.statement}</div>
      </div>

      {/* Progress indicator */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
          <span>
            Step {currentStep + 1} of {selectedProof.steps.length}
          </span>
          <span>{step.title}</span>
        </div>
        <div className="flex gap-1">
          {selectedProof.steps.map((s, index) => (
            <button
              key={s.id}
              onClick={() => setCurrentStep(index)}
              className={`flex-1 h-2 rounded-full transition-all ${
                index < currentStep
                  ? 'bg-rose-500'
                  : index === currentStep
                    ? 'bg-rose-400'
                    : 'bg-muted'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Current step */}
      <div className={`p-4 rounded-lg border-2 mb-4 ${getStepColor(step.type)}`}>
        <div className="flex items-center gap-2 mb-2">
          <span
            className={`text-xs font-medium px-2 py-0.5 rounded-full ${getStepTextColor(step.type)} bg-white/50 dark:bg-black/20`}
          >
            {step.type.charAt(0).toUpperCase() + step.type.slice(1)}
          </span>
          <h4 className={`font-bold ${getStepTextColor(step.type)}`}>{step.title}</h4>
        </div>

        <p className={`mb-3 ${getStepTextColor(step.type)}`}>{step.content}</p>

        {step.math && (
          <div className="p-3 bg-card rounded border border-border font-mono text-center text-lg">
            {step.math}
          </div>
        )}

        {step.note && (
          <p className="mt-3 text-sm italic text-muted-foreground">{step.note}</p>
        )}
      </div>

      {/* Navigation */}
      <div className="flex gap-2">
        <ActionButton
          onClick={handlePrev}
          size="default"
          disabled={currentStep === 0}
          className="gap-2"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </ActionButton>

        {!isComplete ? (
          <ActionButton primary tone="rose" size="default" onClick={handleNext} className="gap-2">
            <span>Next Step</span>
            <ChevronRight className="w-4 h-4" />
          </ActionButton>
        ) : (
          <ActionButton
            primary
            tone="emerald"
            size="default"
            onClick={handleReset}
            className="gap-2"
          >
            <Check className="w-4 h-4" />
            <span>Proof Complete!</span>
          </ActionButton>
        )}

        <ActionButton onClick={handleReset} size="default" className="gap-2 ml-auto">
          <RotateCcw className="w-4 h-4" />
          <span>Restart</span>
        </ActionButton>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-3 text-xs">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-blue-200 dark:bg-blue-800 border border-blue-400"></div>
          <span className="text-muted-foreground">Setup</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-yellow-200 dark:bg-yellow-800 border border-yellow-400"></div>
          <span className="text-muted-foreground">Assumption</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-indigo-200 dark:bg-indigo-800 border border-indigo-400"></div>
          <span className="text-muted-foreground">Definition</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-purple-200 dark:bg-purple-800 border border-purple-400"></div>
          <span className="text-muted-foreground">Derivation</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-green-200 dark:bg-green-800 border border-green-400"></div>
          <span className="text-muted-foreground">Conclusion</span>
        </div>
      </div>
    </div>
  );
}
