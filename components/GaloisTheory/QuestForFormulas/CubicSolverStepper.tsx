'use client';

import React, { useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Step {
  title: string;
  description: string;
  formula: string;
}

interface CubicExample {
  id: string;
  label: string;
  b: number;
  c: number;
  d: number;
}

const EXAMPLES: CubicExample[] = [
  { id: 'x3-2', label: 'x³ - 2 = 0', b: 0, c: 0, d: -2 },
  { id: 'x3-3x-2', label: 'x³ - 3x - 2 = 0', b: 0, c: -3, d: -2 },
  { id: 'x3+x2-2', label: 'x³ + x² - 2 = 0', b: 1, c: 0, d: -2 },
  { id: 'x3-6x2+11x-6', label: 'x³ - 6x² + 11x - 6 = 0', b: -6, c: 11, d: -6 },
];

function getSteps(b: number, c: number, d: number): Step[] {
  const shift = b / 3;
  const p = c - (b * b) / 3;
  const q = d - (b * c) / 3 + (2 * b * b * b) / 27;
  const disc = -(4 * p * p * p + 27 * q * q);

  return [
    {
      title: 'Original cubic',
      description: 'Start with the monic cubic equation.',
      formula: `x³ ${b >= 0 ? '+' : ''} ${b}x² ${c >= 0 ? '+' : ''} ${c}x ${d >= 0 ? '+' : ''} ${d} = 0`,
    },
    {
      title: 'Depress the cubic',
      description: `Substitute x = t - ${(shift).toFixed(3)} to eliminate the x² term.`,
      formula: `t³ ${p >= 0 ? '+' : ''} ${p.toFixed(3)}t ${q >= 0 ? '+' : ''} ${q.toFixed(3)} = 0`,
    },
    {
      title: 'Identify p and q',
      description: 'The depressed cubic has the form t³ + pt + q = 0.',
      formula: `p = ${p.toFixed(3)}, q = ${q.toFixed(3)}`,
    },
    {
      title: 'Compute discriminant',
      description: disc > 0 ? 'Discriminant > 0: three distinct real roots.' : disc === 0 ? 'Discriminant = 0: repeated root.' : 'Discriminant < 0: one real root and two complex conjugate roots.',
      formula: `Delta = ${disc.toFixed(3)}`,
    },
    {
      title: 'Cardano\'s substitution',
      description: 'Set t = u + v where uv = -p/3 and u³ + v³ = -q.',
      formula: `u³ + v³ = ${(-q).toFixed(3)}, uv = ${(-p / 3).toFixed(3)}`,
    },
    {
      title: 'Resolvent quadratic',
      description: 'u³ and v³ are roots of w² + qw - p³/27 = 0.',
      formula: `w² ${q >= 0 ? '+' : ''} ${q.toFixed(3)}w ${(-p * p * p / 27) >= 0 ? '+' : ''} ${(-p * p * p / 27).toFixed(3)} = 0`,
    },
    {
      title: 'Extract cube roots',
      description: 'Take cube roots to find u and v, then t = u + v, x = t - b/3.',
      formula: `x = ∛(${(-q / 2).toFixed(3)} + √(...)) + ∛(${(-q / 2).toFixed(3)} - √(...)) ${shift !== 0 ? `- ${shift.toFixed(3)}` : ''}`,
    },
  ];
}

export function CubicSolverStepper() {
  const [exampleIdx, setExampleIdx] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);

  const ex = EXAMPLES[exampleIdx];
  const steps = getSteps(ex.b, ex.c, ex.d);

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap gap-2 mb-2">
          {EXAMPLES.map((e, i) => (
            <ToggleButton
              pressed={i === exampleIdx}
              onPressedChange={() => { setExampleIdx(i); setCurrentStep(0); }}
              key={e.id}
            >
              {e.label}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="p-5">
        {/* Progress dots */}
        <div className="flex gap-1.5 mb-4">
          {steps.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentStep(i)}
              className={`w-2.5 h-2.5 rounded-full transition-colors ${
                i === currentStep
                  ? 'bg-purple-500'
                  : i < currentStep
                    ? 'bg-purple-300 dark:bg-purple-700'
                    : 'bg-gray-200 dark:bg-gray-600'
              }`}
            />
          ))}
        </div>

        {/* Current step */}
        <div className="mb-4">
          <h4 className="text-sm font-semibold text-module mb-1">
            Step {currentStep + 1}: {steps[currentStep].title}
          </h4>
          <p className="text-sm text-foreground/80 mb-3">
            {steps[currentStep].description}
          </p>
          <div className="bg-muted rounded-lg p-3 font-mono text-sm text-foreground">
            {steps[currentStep].formula}
          </div>
        </div>

        {/* Navigation */}
        <div className="flex justify-between">
          <ActionButton
            onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
            size="default"
            disabled={currentStep === 0}
          >
            Previous
          </ActionButton>
          <ActionButton
            onClick={() => setCurrentStep((s) => Math.min(steps.length - 1, s + 1))}
            size="default"
            disabled={currentStep === steps.length - 1}
          >
            Next Step
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
