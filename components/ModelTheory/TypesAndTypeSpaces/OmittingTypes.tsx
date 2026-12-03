'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface ModelElement {
  value: number;
  label: string;
  reason: string;
}

const TYPE_TO_OMIT = {
  name: 'The "right endpoint" type',
  description: 'p(x) = { x > a : for every a in the model } -- the type of an element greater than everything.',
  formulas: ['x > a for all a'],
};

const CONSTRUCTION_STEPS: { requirement: string; witness: ModelElement }[] = [
  { requirement: 'Start: place an initial element', witness: { value: 0, label: '0', reason: 'Seed element; does not realize the endpoint type since the model is not yet built.' } },
  { requirement: 'Satisfy: \u2203y (y > 0)', witness: { value: 1, label: '1', reason: 'Witnesses y > 0. Not a right endpoint because we will add elements above 1 later.' } },
  { requirement: 'Satisfy: \u2203y (y < 0)', witness: { value: -1, label: '-1', reason: 'Witnesses y < 0. Avoids the endpoint type (needs elements above everything).' } },
  { requirement: 'Satisfy: \u2203y (0 < y < 1)', witness: { value: 0.5, label: '1/2', reason: 'Density witness between 0 and 1. The endpoint type requires being above all elements, but 1 is still above 1/2.' } },
  { requirement: 'Satisfy: \u2203y (y > 1)', witness: { value: 2, label: '2', reason: 'Witnesses y > 1. Avoids endpoint type: we will later add elements above 2.' } },
  { requirement: 'Satisfy: \u2203y (1 < y < 2)', witness: { value: 1.5, label: '3/2', reason: 'Density witness between 1 and 2. Still not a right endpoint because 2 > 3/2.' } },
  { requirement: 'Satisfy: \u2203y (y > 2)', witness: { value: 3, label: '3', reason: 'Extends the model rightward. Avoids endpoint type: more elements will come.' } },
  { requirement: 'Satisfy: \u2203y (y < -1)', witness: { value: -2, label: '-2', reason: 'Extends leftward. Clearly not a right endpoint.' } },
  { requirement: 'Satisfy: \u2203y (-1 < y < 0)', witness: { value: -0.5, label: '-1/2', reason: 'Density between -1 and 0. Not an endpoint: elements above exist.' } },
  { requirement: 'Satisfy: \u2203y (y > 3)', witness: { value: 4, label: '4', reason: 'Extends rightward again. At every step we can always go further, so no element is ever the largest.' } },
];

export function OmittingTypes() {
  const [step, setStep] = useState(0);

  const currentElements = CONSTRUCTION_STEPS.slice(0, step + 1)
    .map((s) => s.witness)
    .sort((a, b) => a.value - b.value);

  const minVal = Math.min(...currentElements.map((e) => e.value)) - 1;
  const maxVal = Math.max(...currentElements.map((e) => e.value)) + 1;
  const range = maxVal - minVal;

  const handleNext = () => {
    if (step < CONSTRUCTION_STEPS.length - 1) setStep((s) => s + 1);
  };

  const handlePrev = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  const handleReset = () => {
    setStep(0);
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Omitting Types Construction</h3>
        <ActionButton onClick={handleReset} size="default" className="gap-1">
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </ActionButton>
      </div>

      {/* Type to omit */}
      <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-3 mb-4 border border-red-200 dark:border-red-800">
        <p className="text-sm font-semibold text-red-700 dark:text-red-400 mb-1">Type to omit: {TYPE_TO_OMIT.name}</p>
        <p className="text-xs text-muted-foreground">{TYPE_TO_OMIT.description}</p>
      </div>

      {/* Number line visualization */}
      <div className="mb-4">
        <div className="relative h-16 bg-muted/50 rounded-lg border border-border overflow-hidden">
          {/* Axis line */}
          <div className="absolute top-1/2 left-4 right-4 h-0.5 bg-gray-300 dark:bg-gray-600" />
          {/* Arrows */}
          <div className="absolute top-1/2 left-2 w-0 h-0 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent border-r-[8px] border-r-gray-400 dark:border-r-gray-500 -translate-y-1/2" />
          <div className="absolute top-1/2 right-2 w-0 h-0 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent border-l-[8px] border-l-gray-400 dark:border-l-gray-500 -translate-y-1/2" />

          {/* Elements */}
          {currentElements.map((el, i) => {
            const pct = ((el.value - minVal) / range) * 88 + 6;
            const isNew = el.value === CONSTRUCTION_STEPS[step].witness.value;
            return (
              <div key={i} className="absolute -translate-x-1/2 flex flex-col items-center" style={{ left: `${pct}%`, top: '8px' }}>
                <div className={`w-4 h-4 rounded-full border-2 ${isNew ? 'bg-emerald-500 border-emerald-600 ring-2 ring-emerald-300 dark:ring-emerald-700' : 'bg-emerald-400 dark:bg-emerald-600 border-emerald-500 dark:border-emerald-500'}`} />
                <span className="text-[10px] font-mono text-foreground/80 mt-0.5 whitespace-nowrap">{el.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Current step info */}
      <div className="bg-muted/50 rounded-lg p-4 border border-border mb-4">
        <p className="text-sm font-medium text-foreground mb-1">
          Step {step + 1}: {CONSTRUCTION_STEPS[step].requirement}
        </p>
        <p className="text-sm text-module mb-1">
          Witness chosen: <span className="font-mono font-bold">{CONSTRUCTION_STEPS[step].witness.label}</span>
        </p>
        <p className="text-xs text-muted-foreground">
          {CONSTRUCTION_STEPS[step].witness.reason}
        </p>
      </div>

      {/* Status */}
      <div className="flex items-center gap-4 mb-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-emerald-500" />
          <span className="text-foreground/80">Realized types: cuts of the current model</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-400 dark:bg-red-600" />
          <span className="text-foreground/80">Omitted: right endpoint type</span>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <ActionButton onClick={handlePrev} size="default" disabled={step === 0}>
          Previous
        </ActionButton>
        <span className="text-sm text-muted-foreground">
          {step + 1} / {CONSTRUCTION_STEPS.length}
        </span>
        <ActionButton
          primary
          size="default"
          onClick={handleNext}
          disabled={step === CONSTRUCTION_STEPS.length - 1}
        >
          Next Step
        </ActionButton>
      </div>
    </div>
  );
}
