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
  type: 'setup' | 'assumption' | 'construction' | 'contradiction' | 'conclusion';
}

interface ProofExample {
  id: string;
  name: string;
  statement: string;
  steps: ProofStep[];
}

const PROOF_EXAMPLES: ProofExample[] = [
  {
    id: 'prime-factorization',
    name: 'Every n ≥ 2 is a product of primes',
    statement: 'Every integer n ≥ 2 can be written as a product of prime numbers',
    steps: [
      {
        id: 0,
        title: 'State the Goal',
        content: 'We want to prove that every integer n ≥ 2 can be expressed as a product of primes.',
        math: 'P(n): n can be written as p₁ × p₂ × ... × pₖ where each pᵢ is prime',
        type: 'setup',
      },
      {
        id: 1,
        title: 'Assume Failure (for contradiction)',
        content: 'Suppose the statement is false for some integers. Let S be the set of all integers ≥ 2 that CANNOT be written as a product of primes.',
        math: 'S = { n ∈ ℤ : n ≥ 2 and n is not a product of primes }',
        note: 'We are assuming our statement fails somewhere',
        type: 'assumption',
      },
      {
        id: 2,
        title: 'Apply the Well-Ordering Principle',
        content: 'Since we assumed S is non-empty, by the Well-Ordering Principle, S has a smallest element. Call it m.',
        math: 'Let m = min(S), the smallest counterexample',
        note: 'This is the key step! We use WOP to get the SMALLEST failing case',
        type: 'construction',
      },
      {
        id: 3,
        title: 'Analyze m - Is it prime?',
        content: 'Case 1: If m is prime, then m is trivially a product of primes (a product of one prime: itself).',
        math: 'm prime ⟹ m = m (a product of one prime)',
        note: 'But this contradicts m ∈ S!',
        type: 'construction',
      },
      {
        id: 4,
        title: 'Analyze m - Is it composite?',
        content: 'Case 2: If m is composite, then m = a × b where 2 ≤ a, b < m.',
        math: 'm = a × b, where 2 ≤ a < m and 2 ≤ b < m',
        type: 'construction',
      },
      {
        id: 5,
        title: 'Use the Minimality of m',
        content: 'Since a < m and b < m, and m is the SMALLEST element of S, neither a nor b can be in S. So both a and b CAN be written as products of primes!',
        math: 'a = p₁ × ... × pⱼ and b = q₁ × ... × qₖ',
        note: 'This is where minimality is crucial!',
        type: 'construction',
      },
      {
        id: 6,
        title: 'Derive the Contradiction',
        content: 'But then m = a × b = (p₁ × ... × pⱼ) × (q₁ × ... × qₖ), which IS a product of primes!',
        math: 'm = p₁ × ... × pⱼ × q₁ × ... × qₖ',
        note: 'This contradicts m ∈ S (m cannot be written as a product of primes)',
        type: 'contradiction',
      },
      {
        id: 7,
        title: 'Conclude',
        content: 'In both cases, we get a contradiction. Therefore, S must be empty, meaning every n ≥ 2 CAN be written as a product of primes.',
        math: 'S = ∅, so P(n) is true for all n ≥ 2 ∎',
        type: 'conclusion',
      },
    ],
  },
  {
    id: 'division-algorithm',
    name: 'Division Algorithm Exists',
    statement: 'For any integers a and b with b > 0, there exist unique integers q and r such that a = bq + r and 0 ≤ r < b',
    steps: [
      {
        id: 0,
        title: 'State the Goal',
        content: 'We want to prove that for any a ∈ ℤ and b > 0, we can write a = bq + r with 0 ≤ r < b.',
        math: '∀a ∈ ℤ, ∀b > 0: ∃q, r such that a = bq + r and 0 ≤ r < b',
        type: 'setup',
      },
      {
        id: 1,
        title: 'Consider the Set of Remainders',
        content: 'Consider the set S of all non-negative integers of the form a - bq for various integers q.',
        math: 'S = { a - bq : q ∈ ℤ and a - bq ≥ 0 }',
        note: 'These are all possible "remainders" we could get',
        type: 'construction',
      },
      {
        id: 2,
        title: 'S is Non-Empty',
        content: 'We can always find a q that makes a - bq ≥ 0. For instance, if a ≥ 0, use q = 0. If a < 0, use q = a (since a - ba = a(1-b) ≥ 0 when b ≥ 1).',
        math: 'S ≠ ∅',
        type: 'construction',
      },
      {
        id: 3,
        title: 'Apply the Well-Ordering Principle',
        content: 'Since S is a non-empty set of non-negative integers, by WOP it has a smallest element. Call this smallest element r.',
        math: 'r = min(S), so r = a - bq₀ for some q₀',
        note: 'We use WOP to guarantee a MINIMUM remainder exists',
        type: 'assumption',
      },
      {
        id: 4,
        title: 'Prove r < b (by contradiction)',
        content: 'Suppose r ≥ b. Then r - b = a - bq₀ - b = a - b(q₀ + 1) would also be in S.',
        math: 'If r ≥ b, then r - b = a - b(q₀ + 1) ∈ S',
        type: 'construction',
      },
      {
        id: 5,
        title: 'Derive the Contradiction',
        content: 'But r - b < r, which contradicts r being the minimum element of S!',
        math: '0 ≤ r - b < r contradicts r = min(S)',
        note: 'The minimality of r forces r < b',
        type: 'contradiction',
      },
      {
        id: 6,
        title: 'Conclude',
        content: 'Therefore r < b. With q = q₀ and r = a - bq₀, we have a = bq + r with 0 ≤ r < b.',
        math: 'a = bq₀ + r, where 0 ≤ r < b ∎',
        note: 'Uniqueness requires a separate argument',
        type: 'conclusion',
      },
    ],
  },
  {
    id: 'strong-induction',
    name: 'Strong Induction via WOP',
    statement: 'If P(1) is true and P(1)∧P(2)∧...∧P(k) → P(k+1) for all k, then P(n) is true for all n ≥ 1',
    steps: [
      {
        id: 0,
        title: 'State the Goal',
        content: 'We want to prove Strong Induction is valid using the Well-Ordering Principle.',
        math: '[P(1) ∧ (∀k: P(1)∧...∧P(k) → P(k+1))] → ∀n: P(n)',
        type: 'setup',
      },
      {
        id: 1,
        title: 'Assume the Hypotheses',
        content: 'Assume P(1) is true, and assume that whenever P(1), P(2), ..., P(k) are all true, then P(k+1) is also true.',
        math: 'Given: P(1) and [P(1)∧...∧P(k) → P(k+1)] for all k',
        type: 'assumption',
      },
      {
        id: 2,
        title: 'Suppose Strong Induction Fails',
        content: 'For contradiction, suppose P(n) is false for some positive integer n. Let S be the set of all positive integers where P fails.',
        math: 'S = { n ∈ ℤ⁺ : P(n) is false }',
        note: 'We assume the conclusion fails',
        type: 'assumption',
      },
      {
        id: 3,
        title: 'Apply WOP',
        content: 'If S is non-empty, then by the Well-Ordering Principle, S has a smallest element m.',
        math: 'm = min(S)',
        note: 'm is the smallest integer where P fails',
        type: 'construction',
      },
      {
        id: 4,
        title: 'Case: m = 1',
        content: 'If m = 1, then P(1) is false. But we assumed P(1) is true! Contradiction.',
        math: 'm = 1 ⟹ P(1) false, but P(1) is given as true',
        type: 'contradiction',
      },
      {
        id: 5,
        title: 'Case: m > 1',
        content: 'If m > 1, then for all k < m, we have k ∉ S, meaning P(1), P(2), ..., P(m-1) are all TRUE.',
        math: 'm > 1 ⟹ P(1), P(2), ..., P(m-1) are all true',
        note: 'Because m is the SMALLEST counterexample',
        type: 'construction',
      },
      {
        id: 6,
        title: 'Apply the Inductive Hypothesis',
        content: 'Since P(1)∧...∧P(m-1) is true, by our hypothesis, P(m) must also be true.',
        math: 'P(1)∧...∧P(m-1) → P(m), so P(m) is true',
        note: 'This is where we use the strong induction hypothesis',
        type: 'construction',
      },
      {
        id: 7,
        title: 'Derive Contradiction',
        content: 'But m ∈ S means P(m) is false! This contradicts what we just derived.',
        math: 'P(m) true contradicts m ∈ S',
        type: 'contradiction',
      },
      {
        id: 8,
        title: 'Conclude',
        content: 'Both cases lead to contradiction, so S must be empty. Therefore P(n) is true for all positive integers n.',
        math: 'S = ∅, so P(n) is true for all n ≥ 1 ∎',
        type: 'conclusion',
      },
    ],
  },
];

export function MinimumCounterexampleDemo() {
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
      case 'construction':
        return 'bg-indigo-50 dark:bg-indigo-950 border-indigo-300 dark:border-indigo-700';
      case 'contradiction':
        return 'bg-red-50 dark:bg-red-950 border-red-300 dark:border-red-700';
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
      case 'construction':
        return 'text-indigo-800 dark:text-indigo-200';
      case 'contradiction':
        return 'text-red-800 dark:text-red-200';
      case 'conclusion':
        return 'text-green-800 dark:text-green-200';
    }
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        Proof by Minimum Counterexample
      </h3>
      <p className="text-muted-foreground mb-4">
        The classic WOP proof technique: assume a counterexample exists, take the smallest one, and
        derive a contradiction.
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
        <div className="text-xs text-rose-600 dark:text-rose-400 mb-1">Statement to prove:</div>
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
          <div className="p-3 bg-card rounded border border-border font-mono text-center text-base overflow-x-auto">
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
          <span className="text-muted-foreground">Construction</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-red-200 dark:bg-red-800 border border-red-400"></div>
          <span className="text-muted-foreground">Contradiction</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-green-200 dark:bg-green-800 border border-green-400"></div>
          <span className="text-muted-foreground">Conclusion</span>
        </div>
      </div>
    </div>
  );
}
