'use client';

import React, { useState } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

interface Step {
  title: string;
  visual: string;
  explanation: string;
  insight: string;
}

const STEPS: Step[] = [
  {
    title: 'Step 1: Encoding Formulas as Numbers',
    visual: '\u2200x (x = x)  \u2192  G\u00f6del number: 2\u2078 \u00d7 3\u00b9\u00b3 \u00d7 5\u2076 \u00d7 ...',
    explanation: 'Every formula in our formal system can be assigned a unique natural number — its G\u00f6del number. This turns syntax into arithmetic.',
    insight: 'Formulas become numbers. We can do arithmetic ON formulas.',
  },
  {
    title: 'Step 2: Formulas About G\u00f6del Numbers',
    visual: 'Proof(p, s)  means  "p encodes a proof of sentence s"',
    explanation: 'Since formulas are numbers, we can write formulas ABOUT other formulas by referring to their G\u00f6del numbers. The system can talk about itself!',
    insight: 'The system can express: "sentence #4,817,293 is provable."',
  },
  {
    title: 'Step 3: The Diagonal Lemma',
    visual: 'For any property P(x), there exists G such that:\n    G  \u2194  P(\u231cG\u231d)',
    explanation: 'This is the key technical result. For ANY property expressible in the system, we can construct a sentence G that says "I have property P." Here \u231cG\u231d denotes the G\u00f6del number of G itself.',
    insight: 'Self-reference is unavoidable in any sufficiently powerful system.',
  },
  {
    title: 'Step 4: The G\u00f6del Sentence',
    visual: 'Let P(x) = "\u00acProvable(x)"\nThen G says: G \u2194 \u00acProvable(\u231cG\u231d)\n\nG says: "I am not provable"',
    explanation: 'We apply the Diagonal Lemma with P(x) = "x is not provable." This gives us a sentence G that asserts its own unprovability.',
    insight: 'G is a perfectly valid sentence of arithmetic — it just happens to talk about itself.',
  },
  {
    title: 'Step 5: The Incompleteness Conclusion',
    visual: 'If G is provable \u2192 "G is not provable" is true \u2192 \u22a5\nIf \u00acG is provable \u2192 "G is provable" is true \u2192 \u22a5\n\n\u2234 G is TRUE but UNPROVABLE',
    explanation: 'Assume G is provable. Then what G says is true: "G is not provable" — contradiction! Assume \u00acG is provable. Then G IS provable, but \u00acG says so too — the system is inconsistent. If the system is consistent, G is true but unprovable.',
    insight: 'Any consistent system strong enough to encode arithmetic is incomplete.',
  },
];

export function SelfReferenceMachineDemo() {
  const [currentStep, setCurrentStep] = useState(0);

  const svgWidth = 580;
  const svgHeight = 320;

  return (
    <>
      {/* Progress indicators */}
      <div className="flex gap-2 mb-4 justify-center">
        {STEPS.map((_, i) => (
          <button key={i} onClick={() => setCurrentStep(i)}
            className={`w-8 h-8 rounded-full text-sm font-bold transition-all ${
              i <= currentStep
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground'
            } ${i === currentStep ? 'ring-2 ring-blue-400 ring-offset-2 dark:ring-offset-gray-900' : ''}`}>
            {i + 1}
          </button>
        ))}
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto">
          {/* Title */}
          <text x={svgWidth / 2} y={30} textAnchor="middle"
            className="fill-blue-800 dark:fill-blue-200 text-sm font-bold">
            {STEPS[currentStep].title}
          </text>

          {/* Visual box */}
          <rect x={30} y={50} width={svgWidth - 60} height={120} rx={10}
            className="fill-white dark:fill-gray-800 stroke-blue-300 dark:stroke-blue-700" strokeWidth={2} />

          {/* Visual text — split by newlines */}
          {STEPS[currentStep].visual.split('\n').map((line, i) => (
            <text key={i} x={svgWidth / 2} y={85 + i * 22} textAnchor="middle"
              className="fill-blue-900 dark:fill-blue-100 text-[11px] font-mono">
              {line}
            </text>
          ))}

          {/* Explanation */}
          <foreignObject x={30} y={185} width={svgWidth - 60} height={70}>
            <div className="text-xs text-foreground/80 leading-relaxed px-2">
              {STEPS[currentStep].explanation}
            </div>
          </foreignObject>

          {/* Insight box */}
          <rect x={30} y={260} width={svgWidth - 60} height={44} rx={8}
            className="fill-blue-100 dark:fill-blue-900 stroke-blue-400 dark:stroke-blue-600" strokeWidth={1.5} />
          <text x={42} y={278} className="fill-blue-600 dark:fill-blue-300 text-[10px] font-bold">Key Insight:</text>
          <text x={42} y={294} className="fill-blue-800 dark:fill-blue-200 text-[10px]">
            {STEPS[currentStep].insight}
          </text>
        </svg>
      </div>

      {/* Navigation buttons */}
      <div className="flex justify-between">
        <ActionButton
          onClick={() => setCurrentStep(s => Math.max(0, s - 1))}
          size="default"
          disabled={currentStep === 0}
        >
          Previous
        </ActionButton>
        <span className="text-sm text-muted-foreground self-center">
          {currentStep + 1} / {STEPS.length}
        </span>
        <ActionButton
          primary
          size="default"
          onClick={() => setCurrentStep(s => Math.min(STEPS.length - 1, s + 1))}
          disabled={currentStep === STEPS.length - 1}
        >
          Next
        </ActionButton>
      </div>
    </>
  );
}
