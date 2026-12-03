'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * Step-through demonstration of why the Vitali set is non-measurable.
 * Uses the translation-invariance argument.
 */
export function VitaliSetDemo({ className = '' }: { className?: string }) {
  const [step, setStep] = useState(0);

  const steps = [
    {
      title: 'Step 1: Define an equivalence relation',
      content: 'Say x ~ y if x - y is rational. This partitions [0, 1] into uncountably many equivalence classes. For example: 0 ~ 1/2 ~ 1/3 since their differences are rational, but 0 ≁ √2/2 since √2/2 is irrational.',
      visual: 'equivalence',
    },
    {
      title: 'Step 2: Choose one representative from each class',
      content: 'By the Axiom of Choice, pick exactly one element from each equivalence class to form a set V ⊂ [0, 1]. This is the Vitali set.',
      visual: 'choice',
    },
    {
      title: 'Step 3: Translate V by rationals',
      content: 'For each rational q ∈ [0, 1), define V_q = {v + q mod 1 : v ∈ V}. Each V_q is a translate of V (wrapping around [0, 1]). These translates are pairwise disjoint.',
      visual: 'translate',
    },
    {
      title: 'Step 4: The translates cover [0, 1]',
      content: 'Every x ∈ [0, 1] belongs to exactly one V_q. Why? The representative v of x\'s class is in V, and x - v mod 1 = q for some rational q ∈ [0, 1). So x ∈ V_q. This means [0, 1] = ∪_q V_q (disjoint union).',
      visual: 'cover',
    },
    {
      title: 'Step 5: The contradiction',
      content: 'If V is measurable with measure m(V), then by translation-invariance all V_q have the same measure m(V). By countable additivity: 1 = m([0,1]) = Σ m(V_q). But this is a countable sum of identical terms. If m(V) = 0, the sum is 0 ≠ 1. If m(V) > 0, the sum is ∞ ≠ 1. Contradiction!',
      visual: 'contradiction',
    },
    {
      title: 'Conclusion',
      content: 'The Vitali set cannot be assigned any Lebesgue measure. This is why we need σ-algebras: we must restrict to measurable sets and accept that some subsets of ℝ are simply not measurable. The Axiom of Choice is essential — without it, all subsets of ℝ could be measurable (Solovay model).',
      visual: 'conclusion',
    },
  ];

  const currentStep = steps[step];

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Step indicator */}
      <div className="flex gap-1">
        {steps.map((_, i) => (
          <button
            key={i}
            onClick={() => setStep(i)}
            className={`flex-1 h-1.5 rounded-full transition-colors ${
              i <= step ? 'bg-rose-500' : 'bg-gray-700'
            }`}
          />
        ))}
      </div>

      {/* Content */}
      <div className="bg-gray-800/50 rounded-lg p-6 min-h-[200px]">
        <h3 className="text-lg font-semibold text-rose-400 mb-3"><MathText>{currentStep.title}</MathText></h3>
        <p className="text-gray-300 leading-relaxed"><MathText>{currentStep.content}</MathText></p>

        {/* Visual diagram per step */}
        <div className="mt-4 bg-gray-900 rounded-lg p-4">
          {currentStep.visual === 'equivalence' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {['[0]', '[√2/2]', '[π/4]', '[1/√3]', '...'].map(cls => (
                  <div key={cls} className="px-3 py-1.5 bg-rose-900/30 border border-rose-800 rounded text-xs text-rose-300 font-mono">
                    Class <MathText>{cls}</MathText>: {cls === '[0]' ? '{0, 1/2, 1/3, 2/7, ...}' : cls === '[√2/2]' ? '{√2/2, √2/2+1/3, ...}' : '{...}'}
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500">Uncountably many classes, each containing countably many elements</p>
            </div>
          )}
          {currentStep.visual === 'choice' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {['v₁ ∈ [0]', 'v₂ ∈ [√2/2]', 'v₃ ∈ [π/4]', '...'].map(rep => (
                  <div key={rep} className="px-3 py-1.5 bg-purple-900/30 border border-purple-800 rounded text-xs text-purple-300 font-mono">
                    <MathText>{rep}</MathText>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-500">V = {'{'} v₁, v₂, v₃, ... {'}'} — one from each class (Axiom of Choice)</p>
            </div>
          )}
          {currentStep.visual === 'translate' && (
            <div className="space-y-1">
              {['q=0', 'q=1/2', 'q=2/3', 'q=1/7', '...'].map(q => (
                <div key={q} className="flex items-center gap-2">
                  <span className="text-xs font-mono text-gray-500 w-16"><MathText>{q}</MathText>:</span>
                  <div className="flex-1 h-3 bg-gray-800 rounded-full overflow-hidden">
                    <div className="h-full bg-rose-500 opacity-30 rounded-full" style={{ width: '100%' }} />
                  </div>
                  <span className="text-xs text-gray-500">V_<MathText>{q === 'q=0' ? '0' : q.slice(2)}</MathText></span>
                </div>
              ))}
              <p className="text-xs text-gray-500 mt-2">All V<sub>q</sub> are disjoint and have the same &quot;measure&quot;</p>
            </div>
          )}
          {currentStep.visual === 'cover' && (
            <div className="text-center">
              <div className="inline-block bg-gray-800 rounded-lg px-6 py-3 font-mono text-sm">
                <span className="text-blue-400">[0, 1]</span>
                <span className="text-gray-500"> = </span>
                <span className="text-rose-400">V₀</span>
                <span className="text-gray-500"> ∪ </span>
                <span className="text-rose-400">V<sub>1/2</sub></span>
                <span className="text-gray-500"> ∪ </span>
                <span className="text-rose-400">V<sub>−1/3</sub></span>
                <span className="text-gray-500"> ∪ ··· </span>
              </div>
              <p className="text-xs text-gray-500 mt-2">Countable disjoint union covering all of [0, 1]</p>
            </div>
          )}
          {currentStep.visual === 'contradiction' && (
            <div className="text-center space-y-2">
              <div className="inline-block bg-gray-800 rounded-lg px-6 py-3 font-mono text-sm">
                <div><span className="text-gray-400">1 = m([0,1]) = </span><span className="text-rose-400">Σ m(V<sub>q</sub>)</span><span className="text-gray-400"> = Σ m(V)</span></div>
              </div>
              <div className="grid grid-cols-2 gap-4 mt-3">
                <div className="bg-red-900/20 border border-red-800 rounded p-3">
                  <div className="text-sm text-red-300">If m(V) = 0</div>
                  <div className="text-xs text-gray-400 mt-1">Sum = 0 + 0 + 0 + ··· = 0 ≠ 1</div>
                </div>
                <div className="bg-red-900/20 border border-red-800 rounded p-3">
                  <div className="text-sm text-red-300">If m(V) &gt; 0</div>
                  <div className="text-xs text-gray-400 mt-1">Sum = ε + ε + ε + ··· = ∞ ≠ 1</div>
                </div>
              </div>
            </div>
          )}
          {currentStep.visual === 'conclusion' && (
            <div className="text-center">
              <div className="text-3xl text-rose-400 mb-2">V is non-measurable</div>
              <p className="text-xs text-gray-500">No consistent assignment of measure is possible</p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <ActionButton
          onClick={() => setStep(Math.max(0, step - 1))}
          size="default"
          disabled={step === 0}
        >
          Previous
        </ActionButton>
        <span className="text-xs text-gray-500">Step {step + 1} / {steps.length}</span>
        <ActionButton
          primary
          size="default"
          onClick={() => setStep(Math.min(steps.length - 1, step + 1))}
          disabled={step === steps.length - 1}
        >
          Next
        </ActionButton>
      </div>
    </div>
  );
}
