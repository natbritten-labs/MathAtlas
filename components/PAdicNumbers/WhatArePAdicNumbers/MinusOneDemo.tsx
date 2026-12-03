'use client';

import React, { useState } from 'react';
import { RotateCcw, ChevronRight } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const PRIMES = [2, 3, 5, 7] as const;
const MAX_STEPS = 8;

interface StepData {
  k: number;
  partialSum: bigint;
  formula: string;
  modValue: bigint;
  expected: bigint;
  matches: boolean;
}

function computeSteps(p: number): StepData[] {
  const steps: StepData[] = [];
  let partialSum = BigInt(0);
  const bp = BigInt(p);

  for (let k = 0; k < MAX_STEPS; k++) {
    partialSum += (bp - BigInt(1)) * bp ** BigInt(k); // (p-1) + (p-1)p + ... + (p-1)p^k
    const modulus = bp ** BigInt(k + 1); // p^(k+1)
    const modValue = ((partialSum % modulus) + modulus) % modulus;
    const expected = ((BigInt(-1) % modulus) + modulus) % modulus; // -1 mod p^(k+1)

    steps.push({
      k,
      partialSum,
      formula: k === 0 ? `${p - 1}` : `${p}^${k + 1} - 1`,
      modValue,
      expected,
      matches: modValue === expected,
    });
  }
  return steps;
}

export function MinusOneDemo() {
  const [prime, setPrime] = useState<number>(2);
  const [currentStep, setCurrentStep] = useState(0);

  const steps = computeSteps(prime);
  const visibleSteps = steps.slice(0, currentStep + 1);

  const handleNextStep = () => {
    if (currentStep < MAX_STEPS - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleReset = () => {
    setCurrentStep(0);
  };

  const handlePrimeChange = (p: number) => {
    setPrime(p);
    setCurrentStep(0);
  };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          ...<MathText>{String(prime - 1).repeat(4)}</MathText> Equals Minus One
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        The series (p-1) + (p-1)p + (p-1)p&sup2; + ... -- the number whose base-p
        digits are all p-1 -- converges to -1 in the p-adic numbers. Step through
        to see how partial sums approach -1 modulo increasing powers of p.
      </p>

      {/* Prime selector */}
      <div className="mb-6">
        <label className="block text-xs font-medium text-muted-foreground mb-1.5">
          Choose prime p
        </label>
        <div className="flex gap-2">
          {PRIMES.map((p) => (
            <ToggleButton
              pressed={prime === p}
              onPressedChange={() => handlePrimeChange(p)}
              size="default"
              key={p}
              className="font-semibold"
            >
              p = {p}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Digit representation */}
      <div className="bg-primary/10 rounded-lg p-3 mb-5 text-center">
        <span className="text-xs text-muted-foreground block mb-1">
          {prime}-adic representation of -1
        </span>
        <span className="font-mono text-xl font-bold text-module">
          ...<MathText>{prime - 1 >= 10 ? `(${prime - 1})` : String(prime - 1)}</MathText><MathText>{prime - 1 >= 10 ? `(${prime - 1})` : String(prime - 1)}</MathText><MathText>{prime - 1 >= 10 ? `(${prime - 1})` : String(prime - 1)}</MathText><MathText>{prime - 1 >= 10 ? `(${prime - 1})` : String(prime - 1)}</MathText>
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto mb-5">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b-2 border-border">
              <th className="text-left py-2 px-2 text-muted-foreground font-medium text-xs">k</th>
              <th className="text-left py-2 px-2 text-muted-foreground font-medium text-xs">
                Partial sum S<sub>k</sub>
              </th>
              <th className="text-left py-2 px-2 text-muted-foreground font-medium text-xs">
                S<sub>k</sub> value
              </th>
              <th className="text-left py-2 px-2 text-muted-foreground font-medium text-xs">
                S<sub>k</sub> mod {prime}<sup>k+1</sup>
              </th>
              <th className="text-left py-2 px-2 text-muted-foreground font-medium text-xs">
                -1 mod {prime}<sup>k+1</sup>
              </th>
              <th className="text-center py-2 px-2 text-muted-foreground font-medium text-xs">
                Match?
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleSteps.map((step, idx) => (
              <tr
                key={step.k}
                className={`border-b border-gray-100 dark:border-gray-700 transition-all duration-300 ${
                  idx === visibleSteps.length - 1
                    ? 'bg-primary/10'
                    : ''
                }`}
              >
                <td className="py-2 px-2 font-mono text-foreground/80">
                  {step.k}
                </td>
                <td className="py-2 px-2 font-mono text-xs text-muted-foreground">
                  {step.k === 0 && `${prime - 1}`}
                  {step.k === 1 && `${prime - 1} + ${prime - 1}\u00b7${prime}`}
                  {step.k === 2 && `${prime - 1} + ${prime - 1}\u00b7${prime} + ${prime - 1}\u00b7${prime}\u00b2`}
                  {step.k >= 3 && `${prime - 1} + ${prime - 1}\u00b7${prime} + ... + ${prime - 1}\u00b7${prime}^${step.k}`}
                </td>
                <td className="py-2 px-2 font-mono font-semibold text-foreground">
                  <MathText>{step.partialSum.toString()}</MathText>
                </td>
                <td className="py-2 px-2 font-mono font-bold text-module">
                  <MathText>{step.modValue.toString()}</MathText>
                </td>
                <td className="py-2 px-2 font-mono font-bold text-module">
                  <MathText>{step.expected.toString()}</MathText>
                </td>
                <td className="py-2 px-2 text-center">
                  {step.matches ? (
                    <span className="inline-block w-6 h-6 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 leading-6 text-xs font-bold">
                      =
                    </span>
                  ) : (
                    <span className="inline-block w-6 h-6 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 leading-6 text-xs font-bold">
                      !=
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Explanation for current step */}
      {currentStep >= 0 && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 mb-4 text-sm text-foreground/80">
          <span className="font-medium text-foreground">Step {currentStep}:</span>{' '}
          S<sub>{currentStep}</sub> = <MathText>{visibleSteps[currentStep].partialSum.toString()}</MathText> ={' '}
          {prime}<sup>{currentStep + 1}</sup> - 1.{' '}
          Adding 1 gives {prime}<sup>{currentStep + 1}</sup> = <MathText>{(BigInt(prime) ** BigInt(currentStep + 1)).toString()}</MathText>,{' '}
          so modulo {prime}<sup>{currentStep + 1}</sup> the partial sum equals{' '}
          <MathText>{visibleSteps[currentStep].modValue.toString()}</MathText>,{' '}
          which is exactly -1 mod <MathText>{(BigInt(prime) ** BigInt(currentStep + 1)).toString()}</MathText> = <MathText>{visibleSteps[currentStep].expected.toString()}</MathText>.
        </div>
      )}

      {/* All steps complete message */}
      {currentStep >= MAX_STEPS - 1 && (
        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3 mb-4 border border-green-200 dark:border-green-800">
          <p className="text-sm font-semibold text-green-700 dark:text-green-400 mb-1">
            Convergence confirmed!
          </p>
          <p className="text-sm text-green-600 dark:text-green-500">
            At every level of precision, the partial sums agree with -1. In the{' '}
            {prime}-adic metric, the infinite digit string ...<MathText>{String(prime - 1).repeat(3)}</MathText>{' '}
            really does equal -1.
          </p>
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center gap-3">
        <ActionButton
          primary
          size="default"
          onClick={handleNextStep}
          disabled={currentStep >= MAX_STEPS - 1}
          className="gap-1.5"
        >
          <ChevronRight className="w-4 h-4" />
          Next Step
        </ActionButton>
        <ActionButton onClick={handleReset} size="default" className="gap-1.5">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </ActionButton>
        <span className="text-sm text-muted-foreground ml-auto">
          Step {currentStep + 1} / {MAX_STEPS}
        </span>
      </div>
    </div>
  );
}
