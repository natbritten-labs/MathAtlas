'use client'

import React, { useState } from 'react';
import { getGroupOrderCalculation, CUBE_GROUP_ORDER } from '@/lib/solver';

/**
 * Interactive breakdown of how the Rubik's Cube group order is calculated
 * Shows the mathematics behind 43,252,003,274,489,856,000 possible states
 */
export function GroupSizeCalculation() {
  const [currentStep, setCurrentStep] = useState(0);
  const steps = getGroupOrderCalculation();

  const handleNextStep = () => {
    setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const handlePrevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  const handleReset = () => {
    setCurrentStep(0);
  };

  const handleJumpToEnd = () => {
    setCurrentStep(steps.length - 1);
  };

  return (
    <div className="space-y-6">
      {/* Main Calculation Display */}
      <div className="bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-6">
        <h3 className="text-2xl font-bold text-purple-900 dark:text-purple-200 mb-4 text-center">
          The Rubik&apos;s Cube Group
        </h3>

        <div className="bg-white dark:bg-gray-900 rounded-lg p-6 mb-6 text-center">
          <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
            Total Possible States
          </div>
          <div className="text-4xl font-bold text-purple-900 dark:text-purple-200 font-mono">
            {CUBE_GROUP_ORDER.toLocaleString()}
          </div>
          <div className="text-lg text-gray-700 dark:text-gray-300 mt-2">
            43 Quintillion States!
          </div>
        </div>

        {/* Step-by-step breakdown */}
        <div className="space-y-4">
          <h4 className="font-semibold text-purple-900 dark:text-purple-200 text-center">
            How We Calculate This Number
          </h4>

          <div className="space-y-3">
            {steps.map((step, index) => (
              <div
                key={index}
                className={`p-4 rounded-lg transition-all ${
                  index <= currentStep
                    ? index === steps.length - 1
                      ? 'bg-gradient-to-r from-green-100 to-emerald-100 dark:from-green-900/30 dark:to-emerald-900/30 border-2 border-green-500 dark:border-green-600'
                      : 'bg-purple-100 dark:bg-purple-900/30 border-2 border-purple-400 dark:border-purple-600'
                    : 'bg-gray-100 dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 opacity-40'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                        index <= currentStep
                          ? index === steps.length - 1
                            ? 'bg-green-600 text-white'
                            : 'bg-purple-600 text-white'
                          : 'bg-gray-400 text-white'
                      }`}
                    >
                      {index === steps.length - 1 ? '✓' : index + 1}
                    </div>
                    <h5 className="font-semibold text-gray-900 dark:text-white">
                      {step.step}
                    </h5>
                  </div>
                  <code
                    className={`text-lg font-mono px-3 py-1 rounded ${
                      index <= currentStep
                        ? 'bg-white dark:bg-gray-900 text-purple-900 dark:text-purple-200'
                        : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
                    }`}
                  >
                    {step.value}
                  </code>
                </div>
                {index <= currentStep && (
                  <p className="text-sm text-gray-700 dark:text-gray-300 ml-11 mt-2">
                    {step.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="flex gap-3 mt-6 justify-center flex-wrap">
          <button
            onClick={handlePrevStep}
            disabled={currentStep === 0}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white rounded-md transition-colors focus:ring-2 focus:ring-purple-400"
            aria-label="Previous step"
          >
            ← Previous Step
          </button>

          <button
            onClick={handleNextStep}
            disabled={currentStep === steps.length - 1}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 text-white rounded-md transition-colors focus:ring-2 focus:ring-purple-400"
            aria-label="Next step"
          >
            Next Step →
          </button>

          <button
            onClick={handleJumpToEnd}
            disabled={currentStep === steps.length - 1}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-md transition-colors focus:ring-2 focus:ring-green-400"
            aria-label="Jump to final result"
          >
            Jump to Result
          </button>

          <button
            onClick={handleReset}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-gray-400"
            aria-label="Reset to beginning"
          >
            Reset
          </button>
        </div>

        <div className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
          Step {currentStep + 1} of {steps.length}
        </div>
      </div>

      {/* Fun Facts */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
          Mind-Blowing Facts About This Number
        </h4>
        <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-300 list-disc list-inside">
          <li>
            <strong>More than grains of sand:</strong> There are more cube positions than grains of sand on all of Earth&apos;s beaches (~7.5 quintillion)!
          </li>
          <li>
            <strong>Age of the universe:</strong> If you tried one position per second since the Big Bang,
            you&apos;d still have barely scratched the surface.
          </li>
          <li>
            <strong>But still solvable:</strong> Despite this huge number, any position can be solved in
            20 moves or less (God&apos;s Number)!
          </li>
          <li>
            <strong>Group structure:</strong> This isn&apos;t just a random number - it&apos;s the precise
            order of a mathematical group with beautiful symmetry and structure.
          </li>
        </ul>
      </div>

      {/* Mathematical Details */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
        <h4 className="font-semibold text-amber-900 dark:text-amber-200 mb-2">
          Why The Parity Constraint?
        </h4>
        <div className="space-y-2 text-sm text-amber-800 dark:text-amber-300">
          <p>
            The &quot;divide by 2&quot; step is crucial! It comes from a deep mathematical fact:
            the corner permutation and edge permutation must have the <strong>same parity</strong>.
          </p>
          <p>
            <strong>What is parity?</strong> Every permutation is either &quot;even&quot; (can be made with an
            even number of swaps) or &quot;odd&quot; (needs an odd number of swaps).
          </p>
          <p>
            <strong>The constraint:</strong> You can&apos;t have an even corner permutation with an odd edge
            permutation, or vice versa. Any legal Rubik&apos;s Cube move preserves this parity relationship.
          </p>
          <p>
            This is why you can&apos;t solve a cube with just two pieces swapped - that would violate parity!
          </p>
        </div>
      </div>
    </div>
  );
}
