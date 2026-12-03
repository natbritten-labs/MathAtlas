'use client';

import React, { useState, useMemo } from 'react';
import { Plus, Calculator, RotateCcw, Check, X, ChevronRight } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

const AVAILABLE_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23];

interface DivisibilityCheck {
  prime: number;
  quotient: number;
  remainder: number;
}

export function InfinitePrimesDemo() {
  const [selectedPrimes, setSelectedPrimes] = useState<number[]>([2, 3, 5]);
  const [showCalculation, setShowCalculation] = useState(false);
  const [showDivisibility, setShowDivisibility] = useState(false);
  const [currentCheckIndex, setCurrentCheckIndex] = useState(0);

  // Calculate N = (product of all primes) + 1
  const product = useMemo(() => {
    return selectedPrimes.reduce((acc, p) => acc * p, 1);
  }, [selectedPrimes]);

  const N = product + 1;

  // Calculate divisibility for each prime
  const divisibilityChecks: DivisibilityCheck[] = useMemo(() => {
    return selectedPrimes.map((prime) => ({
      prime,
      quotient: Math.floor(N / prime),
      remainder: N % prime,
    }));
  }, [selectedPrimes, N]);

  const addPrime = (prime: number) => {
    if (!selectedPrimes.includes(prime)) {
      setSelectedPrimes((prev) => [...prev, prime].sort((a, b) => a - b));
      setShowCalculation(false);
      setShowDivisibility(false);
      setCurrentCheckIndex(0);
    }
  };

  const removePrime = (prime: number) => {
    if (selectedPrimes.length > 1) {
      setSelectedPrimes((prev) => prev.filter((p) => p !== prime));
      setShowCalculation(false);
      setShowDivisibility(false);
      setCurrentCheckIndex(0);
    }
  };

  const handleCalculateN = () => {
    setShowCalculation(true);
  };

  const handleCheckDivisibility = () => {
    setShowDivisibility(true);
    setCurrentCheckIndex(0);
  };

  const handleNextCheck = () => {
    if (currentCheckIndex < divisibilityChecks.length - 1) {
      setCurrentCheckIndex((prev) => prev + 1);
    }
  };

  const handleReset = () => {
    setSelectedPrimes([2, 3, 5]);
    setShowCalculation(false);
    setShowDivisibility(false);
    setCurrentCheckIndex(0);
  };

  const allChecksComplete = showDivisibility && currentCheckIndex >= divisibilityChecks.length - 1;
  const allRemainderOne = divisibilityChecks.every((check) => check.remainder === 1);

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <h3 className="text-xl font-bold text-foreground mb-2">
        Euclid&apos;s Proof: Infinite Primes
      </h3>
      <p className="text-muted-foreground mb-4">
        Suppose we had a &quot;complete list&quot; of all primes. We&apos;ll construct a number N
        that contradicts this assumption!
      </p>

      {/* Step 1: Build the prime list */}
      <div className="mb-6">
        <h4 className="font-semibold text-foreground mb-2">
          Step 1: Assume this is the complete list of primes
        </h4>
        <div className="bg-muted/50 rounded-lg p-4 border border-border">
          {/* Selected primes */}
          <div className="flex flex-wrap gap-2 mb-3">
            {selectedPrimes.map((prime) => (
              <button
                key={prime}
                onClick={() => removePrime(prime)}
                disabled={selectedPrimes.length <= 1}
                className="flex items-center gap-1 px-3 py-1.5 bg-rose-100 dark:bg-rose-900 text-rose-800 dark:text-rose-200 rounded-full font-mono text-lg hover:bg-rose-200 dark:hover:bg-rose-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {prime}
                {selectedPrimes.length > 1 && <X className="w-3 h-3" />}
              </button>
            ))}
          </div>

          {/* Add primes */}
          <div className="flex flex-wrap gap-2">
            <span className="text-sm text-muted-foreground self-center mr-2">
              Add prime:
            </span>
            {AVAILABLE_PRIMES.filter((p) => !selectedPrimes.includes(p)).map((prime) => (
              <ActionButton
                onClick={() => addPrime(prime)}
                size="default"
                key={prime}
                className="gap-1"
              >
                <Plus className="w-3 h-3" />
                {prime}
              </ActionButton>
            ))}
          </div>
        </div>
      </div>

      {/* Step 2: Calculate N */}
      <div className="mb-6">
        <h4 className="font-semibold text-foreground mb-2">
          Step 2: Construct N = (product of all primes) + 1
        </h4>

        {!showCalculation ? (
          <ActionButton
            primary
            tone="blue"
            size="default"
            onClick={handleCalculateN}
            className="gap-2"
          >
            <Calculator className="w-4 h-4" />
            <span>Calculate N</span>
          </ActionButton>
        ) : (
          <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
            <div className="font-mono text-lg text-center mb-3">
              <span className="text-muted-foreground">N = (</span>
              {selectedPrimes.map((p, i) => (
                <span key={p}>
                  <span className="text-rose-600 dark:text-rose-400 font-bold">{p}</span>
                  {i < selectedPrimes.length - 1 && (
                    <span className="text-muted-foreground"> × </span>
                  )}
                </span>
              ))}
              <span className="text-muted-foreground">) + 1</span>
            </div>
            <div className="font-mono text-lg text-center mb-3">
              <span className="text-muted-foreground">N = </span>
              <span className="text-blue-600 dark:text-blue-400 font-bold">{product}</span>
              <span className="text-muted-foreground"> + 1 = </span>
              <span className="text-green-600 dark:text-green-400 font-bold text-2xl">{N}</span>
            </div>
            <p className="text-sm text-blue-700 dark:text-blue-300 text-center">
              Now let&apos;s check if any prime in our &quot;complete list&quot; divides N
            </p>
          </div>
        )}
      </div>

      {/* Step 3: Check divisibility */}
      {showCalculation && (
        <div className="mb-6">
          <h4 className="font-semibold text-foreground mb-2">
            Step 3: Check divisibility by each prime
          </h4>

          {!showDivisibility ? (
            <ActionButton
              primary
              tone="purple"
              size="default"
              onClick={handleCheckDivisibility}
              className="gap-2"
            >
              <Check className="w-4 h-4" />
              <span>Check Divisibility</span>
            </ActionButton>
          ) : (
            <div className="space-y-3">
              {/* Divisibility table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-3 text-foreground/80">
                        Prime
                      </th>
                      <th className="text-left py-2 px-3 text-foreground/80">
                        Division
                      </th>
                      <th className="text-left py-2 px-3 text-foreground/80">
                        Remainder
                      </th>
                      <th className="text-left py-2 px-3 text-foreground/80">
                        Divides N?
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {divisibilityChecks.map((check, index) => {
                      const isVisible = index <= currentCheckIndex;
                      const isActive = index === currentCheckIndex;

                      return (
                        <tr
                          key={check.prime}
                          className={`border-b border-gray-100 dark:border-gray-800 transition-all duration-300 ${
                            !isVisible
                              ? 'opacity-20'
                              : isActive
                                ? 'bg-yellow-50 dark:bg-yellow-900/20'
                                : ''
                          }`}
                        >
                          <td className="py-2 px-3 font-mono font-bold text-rose-600 dark:text-rose-400">
                            {check.prime}
                          </td>
                          <td className="py-2 px-3 font-mono text-muted-foreground">
                            {isVisible ? `${N} ÷ ${check.prime} = ${check.quotient} r ${check.remainder}` : '—'}
                          </td>
                          <td className="py-2 px-3">
                            {isVisible && (
                              <span
                                className={`font-mono font-bold ${
                                  check.remainder === 1
                                    ? 'text-green-600 dark:text-green-400'
                                    : 'text-red-600 dark:text-red-400'
                                }`}
                              >
                                {check.remainder}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3">
                            {isVisible && (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                                  check.remainder === 0
                                    ? 'bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200'
                                    : 'bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200'
                                }`}
                              >
                                {check.remainder === 0 ? (
                                  <>
                                    <Check className="w-3 h-3" /> Yes
                                  </>
                                ) : (
                                  <>
                                    <X className="w-3 h-3" /> No
                                  </>
                                )}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Next check button */}
              {!allChecksComplete && (
                <ActionButton
                  primary
                  tone="purple"
                  size="default"
                  onClick={handleNextCheck}
                  className="gap-2"
                >
                  <span>Check next prime</span>
                  <ChevronRight className="w-4 h-4" />
                </ActionButton>
              )}

              {/* Explanation */}
              {allChecksComplete && allRemainderOne && (
                <div className="p-4 bg-red-50 dark:bg-red-950 rounded-lg border border-red-200 dark:border-red-800">
                  <h5 className="font-bold text-red-800 dark:text-red-200 mb-2">
                    CONTRADICTION!
                  </h5>
                  <p className="text-red-700 dark:text-red-300 mb-2">
                    N = {N} has remainder 1 when divided by ANY prime in our list!
                  </p>
                  <p className="text-red-700 dark:text-red-300">
                    This means either:
                  </p>
                  <ul className="list-disc list-inside text-red-700 dark:text-red-300 mt-1 space-y-1">
                    <li>N is itself prime (and not in our &quot;complete&quot; list), OR</li>
                    <li>N is divisible by some prime not in our list</li>
                  </ul>
                  <p className="text-red-700 dark:text-red-300 mt-2 font-semibold">
                    Either way, our list was NOT complete!
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Conclusion */}
      {allChecksComplete && (
        <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg border border-green-200 dark:border-green-800 mb-4">
          <h4 className="font-semibold text-green-800 dark:text-green-200 mb-2">
            Conclusion: There are infinitely many primes!
          </h4>
          <p className="text-green-700 dark:text-green-300 text-sm">
            No matter what finite list of primes we start with, we can always construct N that
            either IS a new prime or is divisible by a new prime. Therefore, no finite list can
            contain ALL primes, proving there are infinitely many!
          </p>
        </div>
      )}

      {/* Reset button */}
      <ActionButton onClick={handleReset} size="default" className="gap-2">
        <RotateCcw className="w-4 h-4" />
        <span>Try Different Primes</span>
      </ActionButton>

      {/* Key insight */}
      <div className="mt-4 p-4 bg-rose-50 dark:bg-rose-950 rounded-lg border border-rose-200 dark:border-rose-800">
        <h4 className="font-semibold text-rose-800 dark:text-rose-200 mb-1">Why Remainder 1?</h4>
        <p className="text-sm text-rose-700 dark:text-rose-300">
          Since N = (p₁ × p₂ × ... × pₖ) + 1, dividing N by any pᵢ gives remainder 1. The product
          part is divisible by pᵢ, but then we added 1, leaving remainder 1. This guarantees N
          cannot be divisible by any prime in our list!
        </p>
      </div>
    </div>
  );
}
