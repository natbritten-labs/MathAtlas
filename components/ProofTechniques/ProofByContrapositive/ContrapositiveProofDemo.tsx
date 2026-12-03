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
  type: 'setup' | 'assumption' | 'derivation' | 'conclusion';
}

interface ProofExample {
  id: string;
  name: string;
  original: string;
  contrapositive: string;
  steps: ProofStep[];
}

const PROOF_EXAMPLES: ProofExample[] = [
  {
    id: 'even-square',
    name: 'If n² is even, then n is even',
    original: 'If n² is even, then n is even',
    contrapositive: 'If n is odd, then n² is odd',
    steps: [
      {
        id: 0,
        title: 'State the Goal',
        content: 'We want to prove: If n² is even, then n is even.',
        math: 'P → Q where P = "n² is even", Q = "n is even"',
        type: 'setup',
      },
      {
        id: 1,
        title: 'Form the Contrapositive',
        content: 'Instead of proving P → Q directly, we\'ll prove the equivalent ¬Q → ¬P.',
        math: '¬Q → ¬P: "If n is odd, then n² is odd"',
        note: 'This is often easier because we start with concrete information about n',
        type: 'setup',
      },
      {
        id: 2,
        title: 'Assume ¬Q',
        content: 'Assume n is odd. By definition, this means n can be written as:',
        math: 'n = 2k + 1 for some integer k',
        type: 'assumption',
      },
      {
        id: 3,
        title: 'Compute n²',
        content: 'Now we compute n² using our assumption:',
        math: 'n² = (2k + 1)² = 4k² + 4k + 1',
        type: 'derivation',
      },
      {
        id: 4,
        title: 'Factor to Show Oddness',
        content: 'We can rewrite this to show n² is odd:',
        math: 'n² = 2(2k² + 2k) + 1 = 2m + 1 where m = 2k² + 2k',
        note: 'This is exactly the form of an odd number!',
        type: 'derivation',
      },
      {
        id: 5,
        title: 'Conclude ¬P',
        content: 'Since n² = 2m + 1, we have proven that n² is odd.',
        math: '∴ n is odd → n² is odd (¬Q → ¬P) ✓',
        type: 'conclusion',
      },
      {
        id: 6,
        title: 'Final Conclusion',
        content: 'Since we proved the contrapositive ¬Q → ¬P, the original statement P → Q is also proven!',
        math: '∴ If n² is even, then n is even ∎',
        note: 'The contrapositive and original are logically equivalent',
        type: 'conclusion',
      },
    ],
  },
  {
    id: 'product-even',
    name: 'If ab is odd, then both a and b are odd',
    original: 'If ab is odd, then a is odd and b is odd',
    contrapositive: 'If a is even or b is even, then ab is even',
    steps: [
      {
        id: 0,
        title: 'State the Goal',
        content: 'We want to prove: If ab is odd, then both a and b are odd.',
        math: 'P → Q where P = "ab is odd", Q = "a is odd AND b is odd"',
        type: 'setup',
      },
      {
        id: 1,
        title: 'Form the Contrapositive',
        content: 'The contrapositive negates both parts. Note: ¬(A AND B) = (¬A OR ¬B)',
        math: '¬Q → ¬P: "If a is even OR b is even, then ab is even"',
        note: 'De Morgan\'s law transforms AND into OR when negating',
        type: 'setup',
      },
      {
        id: 2,
        title: 'Assume ¬Q',
        content: 'Assume at least one of a or b is even. Without loss of generality, say a is even.',
        math: 'a = 2k for some integer k',
        note: 'The case where b is even works the same way',
        type: 'assumption',
      },
      {
        id: 3,
        title: 'Compute ab',
        content: 'Now we compute the product ab:',
        math: 'ab = (2k)b = 2(kb)',
        type: 'derivation',
      },
      {
        id: 4,
        title: 'Conclude ab is Even',
        content: 'Since ab = 2(kb), the product ab is divisible by 2.',
        math: 'ab = 2m where m = kb',
        note: 'This is exactly the definition of an even number',
        type: 'derivation',
      },
      {
        id: 5,
        title: 'Conclude ¬P',
        content: 'We have shown that if a or b is even, then ab is even.',
        math: '∴ (a even OR b even) → ab even (¬Q → ¬P) ✓',
        type: 'conclusion',
      },
      {
        id: 6,
        title: 'Final Conclusion',
        content: 'Since we proved the contrapositive, the original statement is proven!',
        math: '∴ If ab is odd, then both a and b are odd ∎',
        type: 'conclusion',
      },
    ],
  },
  {
    id: 'divisibility',
    name: 'If n² is divisible by 3, then n is divisible by 3',
    original: 'If 3 | n², then 3 | n',
    contrapositive: 'If 3 ∤ n, then 3 ∤ n²',
    steps: [
      {
        id: 0,
        title: 'State the Goal',
        content: 'We want to prove: If n² is divisible by 3, then n is divisible by 3.',
        math: 'P → Q where P = "3 | n²", Q = "3 | n"',
        type: 'setup',
      },
      {
        id: 1,
        title: 'Form the Contrapositive',
        content: 'We\'ll prove: If n is not divisible by 3, then n² is not divisible by 3.',
        math: '¬Q → ¬P: "If 3 ∤ n, then 3 ∤ n²"',
        type: 'setup',
      },
      {
        id: 2,
        title: 'Assume ¬Q',
        content: 'Assume 3 does not divide n. Then n leaves remainder 1 or 2 when divided by 3.',
        math: 'n = 3k + 1 or n = 3k + 2 for some integer k',
        note: 'We\'ll handle both cases',
        type: 'assumption',
      },
      {
        id: 3,
        title: 'Case 1: n = 3k + 1',
        content: 'If n = 3k + 1, then:',
        math: 'n² = (3k + 1)² = 9k² + 6k + 1 = 3(3k² + 2k) + 1',
        note: 'n² leaves remainder 1 when divided by 3',
        type: 'derivation',
      },
      {
        id: 4,
        title: 'Case 2: n = 3k + 2',
        content: 'If n = 3k + 2, then:',
        math: 'n² = (3k + 2)² = 9k² + 12k + 4 = 3(3k² + 4k + 1) + 1',
        note: 'n² also leaves remainder 1 when divided by 3',
        type: 'derivation',
      },
      {
        id: 5,
        title: 'Conclude ¬P',
        content: 'In both cases, n² is not divisible by 3 (it leaves remainder 1).',
        math: '∴ 3 ∤ n → 3 ∤ n² (¬Q → ¬P) ✓',
        type: 'conclusion',
      },
      {
        id: 6,
        title: 'Final Conclusion',
        content: 'Since we proved the contrapositive, the original is proven!',
        math: '∴ If 3 | n², then 3 | n ∎',
        type: 'conclusion',
      },
    ],
  },
];

export function ContrapositiveProofDemo() {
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
      case 'derivation':
        return 'text-purple-800 dark:text-purple-200';
      case 'conclusion':
        return 'text-green-800 dark:text-green-200';
    }
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        Step-Through Contrapositive Proofs
      </h3>
      <p className="text-muted-foreground mb-4">
        Walk through classic contrapositive proofs step by step. See how assuming ¬Q leads us to
        prove ¬P.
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
      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <div className="p-3 bg-gray-100 dark:bg-gray-900 rounded-lg border border-border">
          <div className="text-xs text-muted-foreground mb-1">Original (P → Q):</div>
          <div className="font-medium text-foreground">{selectedProof.original}</div>
        </div>
        <div className="p-3 bg-rose-100 dark:bg-rose-900/30 rounded-lg border border-rose-200 dark:border-rose-800">
          <div className="text-xs text-rose-600 dark:text-rose-400 mb-1">
            Contrapositive (¬Q → ¬P):
          </div>
          <div className="font-medium text-rose-800 dark:text-rose-200">
            {selectedProof.contrapositive}
          </div>
        </div>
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
