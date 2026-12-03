'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { ChevronRight, ChevronLeft, Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

interface ProofChainExample {
  id: string;
  name: string;
  statement: string;
  p: string;
  q: string;
  steps: {
    label: string;
    description: string;
  }[];
}

const CHAIN_EXAMPLES: ProofChainExample[] = [
  {
    id: 'even-squared',
    name: 'n even implies n² even',
    statement: 'If n is even, then n² is even',
    p: 'n is even',
    q: 'n² is even',
    steps: [
      { label: 'P', description: 'Assume n is even' },
      { label: 'n = 2k', description: 'By definition, n = 2k for some integer k' },
      { label: 'n² = (2k)²', description: 'Square both sides' },
      { label: 'n² = 4k²', description: 'Expand the square' },
      { label: 'n² = 2(2k²)', description: 'Factor out 2' },
      { label: 'Q', description: 'n² is 2 times an integer, so n² is even' },
    ],
  },
  {
    id: 'sum-even',
    name: 'Sum of two even numbers',
    statement: 'The sum of two even numbers is even',
    p: 'm and n are even',
    q: 'm + n is even',
    steps: [
      { label: 'P', description: 'Assume m and n are both even' },
      { label: 'm = 2j, n = 2k', description: 'By definition, m = 2j and n = 2k for integers j, k' },
      { label: 'm + n = 2j + 2k', description: 'Add the two expressions' },
      { label: 'm + n = 2(j + k)', description: 'Factor out 2' },
      { label: 'Q', description: 'm + n is 2 times an integer, so m + n is even' },
    ],
  },
  {
    id: 'divisibility-transitive',
    name: 'Divisibility is transitive',
    statement: 'If a | b and b | c, then a | c',
    p: 'a | b and b | c',
    q: 'a | c',
    steps: [
      { label: 'P', description: 'Assume a divides b and b divides c' },
      { label: 'b = a·j', description: 'By definition, b = a·j for some integer j' },
      { label: 'c = b·k', description: 'By definition, c = b·k for some integer k' },
      { label: 'c = (a·j)·k', description: 'Substitute b = a·j into c = b·k' },
      { label: 'c = a·(jk)', description: 'Regroup: c = a times an integer' },
      { label: 'Q', description: 'Since c = a·(jk), we have a | c' },
    ],
  },
];

export function DirectProofLogicChainDemo() {
  const [selectedExample, setSelectedExample] = useState<ProofChainExample>(CHAIN_EXAMPLES[0]);
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const totalSteps = selectedExample.steps.length;

  const handleNext = useCallback(() => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      setIsPlaying(false);
    }
  }, [currentStep, totalSteps]);

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const handleSelectExample = (example: ProofChainExample) => {
    setSelectedExample(example);
    setCurrentStep(0);
    setIsPlaying(false);
  };

  const togglePlay = () => {
    if (currentStep === totalSteps - 1) {
      setCurrentStep(0);
    }
    setIsPlaying(!isPlaying);
  };

  // Auto-play effect
  useEffect(() => {
    if (isPlaying) {
      const timer = setInterval(() => {
        handleNext();
      }, 1500);
      return () => clearInterval(timer);
    }
  }, [isPlaying, handleNext]);

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        Building a Proof Chain
      </h3>
      <p className="text-muted-foreground mb-4">
        Direct proof builds a logical chain from P to Q. Each step follows from the previous one,
        creating an unbroken path of reasoning.
      </p>

      {/* Example selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a proof:
        </label>
        <div className="grid md:grid-cols-3 gap-2">
          {CHAIN_EXAMPLES.map((example) => (
            <button
              key={example.id}
              onClick={() => handleSelectExample(example)}
              className={`p-3 text-left rounded-lg border-2 transition-all text-sm ${
                selectedExample.id === example.id
                  ? 'border-rose-500 bg-rose-50 dark:bg-rose-950'
                  : 'border-border hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              <div className="font-medium text-foreground">{example.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Statement display */}
      <div className="p-4 bg-gradient-to-r from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg border border-rose-200 dark:border-rose-800 mb-6">
        <div className="text-center">
          <div className="text-xs text-rose-600 dark:text-rose-400 mb-1 font-medium">
            Statement to prove:
          </div>
          <div className="text-lg font-semibold text-rose-800 dark:text-rose-200">
            {selectedExample.statement}
          </div>
        </div>
      </div>

      {/* Visual chain */}
      <div className="mb-6 overflow-x-auto pb-4">
        <div className="flex items-center justify-start gap-2 min-w-max px-4">
          {selectedExample.steps.map((step, index) => {
            const isActive = index === currentStep;
            const isPast = index < currentStep;
            const isFuture = index > currentStep;
            const isP = index === 0;
            const isQ = index === totalSteps - 1;

            return (
              <React.Fragment key={index}>
                {/* Step node */}
                <div
                  className={`relative flex flex-col items-center transition-all duration-300 ${
                    isFuture ? 'opacity-30' : 'opacity-100'
                  }`}
                >
                  <div
                    className={`w-16 h-16 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                      isActive
                        ? isP
                          ? 'bg-blue-500 text-white scale-110 ring-4 ring-blue-200 dark:ring-blue-800'
                          : isQ
                            ? 'bg-green-500 text-white scale-110 ring-4 ring-green-200 dark:ring-green-800'
                            : 'bg-purple-500 text-white scale-110 ring-4 ring-purple-200 dark:ring-purple-800'
                        : isPast
                          ? isP
                            ? 'bg-blue-400 text-white'
                            : isQ
                              ? 'bg-green-400 text-white'
                              : 'bg-purple-400 text-white'
                          : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {step.label}
                  </div>
                  {isActive && (
                    <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap">
                      <span className="text-xs font-medium text-muted-foreground">
                        Step {index + 1}
                      </span>
                    </div>
                  )}
                </div>

                {/* Arrow between steps */}
                {index < totalSteps - 1 && (
                  <div
                    className={`flex items-center transition-all duration-300 ${
                      index < currentStep
                        ? 'text-purple-500'
                        : 'text-gray-300 dark:text-gray-600'
                    }`}
                  >
                    <div
                      className={`w-8 h-0.5 transition-colors duration-300 ${
                        index < currentStep
                          ? 'bg-purple-500'
                          : 'bg-gray-300 dark:bg-gray-600'
                      }`}
                    />
                    <ChevronRight className="w-4 h-4 -ml-1" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Current step explanation */}
      <div className="mb-6 p-4 bg-muted/50 rounded-lg border border-border min-h-[100px]">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold shrink-0 ${
              currentStep === 0
                ? 'bg-blue-500'
                : currentStep === totalSteps - 1
                  ? 'bg-green-500'
                  : 'bg-purple-500'
            }`}
          >
            {selectedExample.steps[currentStep].label.length > 3
              ? currentStep + 1
              : selectedExample.steps[currentStep].label}
          </div>
          <div>
            <h4 className="font-semibold text-foreground mb-1">
              {selectedExample.steps[currentStep].label}
            </h4>
            <p className="text-muted-foreground">
              {selectedExample.steps[currentStep].description}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation controls */}
      <div className="flex flex-wrap gap-2">
        <ActionButton
          onClick={handlePrev}
          size="default"
          disabled={currentStep === 0}
          className="gap-2"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </ActionButton>

        <ActionButton
          primary
          tone={isPlaying ? 'amber' : 'rose'}
          size="default"
          onClick={togglePlay}
          className="gap-2"
        >
          {isPlaying ? (
            <>
              <Pause className="w-4 h-4" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              <span>Auto-play</span>
            </>
          )}
        </ActionButton>

        <ActionButton
          primary
          tone="rose"
          size="default"
          onClick={handleNext}
          disabled={currentStep === totalSteps - 1}
          className="gap-2"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </ActionButton>

        <ActionButton onClick={handleReset} size="default" className="gap-2 ml-auto">
          <RotateCcw className="w-4 h-4" />
          <span>Restart</span>
        </ActionButton>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-blue-500"></div>
          <span className="text-muted-foreground">P (Hypothesis)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-purple-500"></div>
          <span className="text-muted-foreground">Intermediate Steps</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-green-500"></div>
          <span className="text-muted-foreground">Q (Conclusion)</span>
        </div>
      </div>

      {/* Key insight */}
      <div className="mt-4 p-4 bg-rose-50 dark:bg-rose-950 rounded-lg border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-800 dark:text-rose-200 mb-1">Key Insight</h4>
        <p className="text-sm text-rose-700 dark:text-rose-300">
          In a direct proof, every step must follow logically from the previous one. We start by
          <strong> assuming P is true</strong>, then use definitions, algebra, and logic to transform
          our statements until we reach Q. The chain P → ... → Q forms an unbroken path of valid
          reasoning.
        </p>
      </div>
    </div>
  );
}
