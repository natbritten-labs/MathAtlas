'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

const PRIMES = [2, 3, 5, 7, 11];

interface FactorizationStep {
  quotient: number;
  divided: boolean;
}

function computeValuation(n: number, p: number): number {
  if (n === 0) return Infinity;
  let val = 0;
  let m = Math.abs(n);
  while (m % p === 0) {
    val++;
    m = m / p;
  }
  return val;
}

function primeFactorization(n: number): Map<number, number> {
  const factors = new Map<number, number>();
  if (n <= 1) return factors;
  let m = n;
  for (let d = 2; d * d <= m; d++) {
    while (m % d === 0) {
      factors.set(d, (factors.get(d) || 0) + 1);
      m = m / d;
    }
  }
  if (m > 1) {
    factors.set(m, 1);
  }
  return factors;
}

function gcd(a: number, b: number): number {
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

function formatFraction(num: number, den: number): string {
  if (den === 1) return `${num}`;
  const g = gcd(num, den);
  return `${num / g}/${den / g}`;
}

export function ValuationCalculator() {
  const [inputValue, setInputValue] = useState('12');
  const [selectedPrime, setSelectedPrime] = useState(2);
  const [animationSteps, setAnimationSteps] = useState<FactorizationStep[]>([]);
  const [currentStep, setCurrentStep] = useState(-1);
  const [isAnimating, setIsAnimating] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const n = parseInt(inputValue) || 0;
  const valuation = computeValuation(n, selectedPrime);
  const factors = n > 1 ? primeFactorization(Math.abs(n)) : new Map<number, number>();

  const startAnimation = useCallback(() => {
    if (n === 0 || Math.abs(n) < 2) return;

    const steps: FactorizationStep[] = [];
    let m = Math.abs(n);
    while (m % selectedPrime === 0) {
      steps.push({ quotient: m, divided: true });
      m = m / selectedPrime;
    }
    steps.push({ quotient: m, divided: false });

    setAnimationSteps(steps);
    setCurrentStep(0);
    setIsAnimating(true);
  }, [n, selectedPrime]);

  useEffect(() => {
    if (isAnimating && currentStep < animationSteps.length - 1) {
      timerRef.current = setTimeout(() => {
        setCurrentStep((prev) => prev + 1);
      }, 600);
    } else if (currentStep >= animationSteps.length - 1) {
      setIsAnimating(false);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isAnimating, currentStep, animationSteps.length]);

  const handleReset = () => {
    setInputValue('12');
    setSelectedPrime(2);
    setAnimationSteps([]);
    setCurrentStep(-1);
    setIsAnimating(false);
  };

  // Bar chart data: valuations for numbers 1-30
  const barData = Array.from({ length: 30 }, (_, i) => ({
    n: i + 1,
    val: computeValuation(i + 1, selectedPrime),
  }));

  const maxVal = Math.max(...barData.map((d) => d.val).filter((v) => v !== Infinity), 1);

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Valuation Calculator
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
        Enter an integer and select a prime to compute the p-adic valuation v<sub>p</sub>(n) and
        absolute value |n|<sub>p</sub>.
      </p>

      {/* Input row */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="flex-1 min-w-[120px]">
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Integer n
          </label>
          <input
            type="number"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setAnimationSteps([]);
              setCurrentStep(-1);
              setIsAnimating(false);
            }}
            className="w-full px-3 py-2 bg-gray-50 dark:bg-gray-700 border border-border rounded-lg text-foreground font-mono text-lg focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Prime p
          </label>
          <div className="flex gap-1">
            {PRIMES.map((p) => (
              <button
                key={p}
                onClick={() => {
                  setSelectedPrime(p);
                  setAnimationSteps([]);
                  setCurrentStep(-1);
                  setIsAnimating(false);
                }}
                className={`w-10 h-10 rounded-lg font-mono font-semibold text-sm transition-all ${
                  selectedPrime === p
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-gray-100 dark:bg-gray-600 text-foreground/80 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Prime Factorization Display */}
      {n !== 0 && Math.abs(n) > 1 && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4">
          <p className="text-sm font-medium text-foreground/80 mb-2">
            Prime factorization of {Math.abs(n)}:
          </p>
          <div className="flex flex-wrap items-center gap-1 font-mono text-lg">
            <span className="text-foreground">{Math.abs(n)} = </span>
            {Array.from(factors.entries()).map(([prime, exp], idx) => (
              <React.Fragment key={prime}>
                {idx > 0 && (
                  <span className="text-gray-500 mx-1">&times;</span>
                )}
                <span
                  className={`px-1.5 py-0.5 rounded ${
                    prime === selectedPrime
                      ? 'bg-amber-200 dark:bg-amber-800/50 text-amber-800 dark:text-amber-200 font-bold'
                      : 'text-foreground/80'
                  }`}
                >
                  {prime}
                  {exp > 1 && <sup>{exp}</sup>}
                </span>
              </React.Fragment>
            ))}
            {n === 1 && <span className="text-muted-foreground">1</span>}
          </div>
        </div>
      )}

      {/* Animate button */}
      <div className="mb-4">
        <ActionButton
          primary
          size="default"
          onClick={startAnimation}
          disabled={n === 0 || Math.abs(n) < 2 || isAnimating}
        >
          Animate division by {selectedPrime}
        </ActionButton>
      </div>

      {/* Animation display */}
      {animationSteps.length > 0 && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4">
          <p className="text-sm font-medium text-foreground/80 mb-2">
            Dividing by {selectedPrime} repeatedly:
          </p>
          <div className="space-y-1 font-mono text-sm">
            {animationSteps.map((step, idx) => {
              if (idx > currentStep) return null;
              const isVisible = idx <= currentStep;
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-2 transition-all duration-300 ${
                    isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                  }`}
                >
                  {step.divided ? (
                    <>
                      <span className="text-foreground">
                        {step.quotient} &divide; {selectedPrime} = {step.quotient / selectedPrime}
                      </span>
                      <span className="text-module text-xs">
                        (divisible)
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-foreground">{step.quotient}</span>
                      <span className="text-red-500 dark:text-red-400 text-xs">
                        (not divisible by {selectedPrime})
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Results */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-primary/10 rounded-lg p-4 text-center">
          <p className="text-sm text-muted-foreground mb-1">
            v<sub>{selectedPrime}</sub>({n})
          </p>
          <p className="text-2xl font-bold font-mono text-module">
            {valuation === Infinity ? '\u221E' : valuation}
          </p>
        </div>
        <div className="bg-primary/10 rounded-lg p-4 text-center">
          <p className="text-sm text-muted-foreground mb-1">
            |{n}|<sub>{selectedPrime}</sub>
          </p>
          <p className="text-2xl font-bold font-mono text-module">
            {n === 0
              ? '0'
              : valuation === 0
                ? '1'
                : formatFraction(1, Math.pow(selectedPrime, valuation))}
          </p>
        </div>
      </div>

      {/* Bar chart of valuations 1-30 */}
      <div>
        <p className="text-sm font-medium text-foreground/80 mb-2">
          v<sub>{selectedPrime}</sub>(n) for n = 1 to 30:
        </p>
        <div className="overflow-x-auto">
          <svg viewBox="0 0 600 140" className="w-full min-w-[500px]" aria-label="Valuation bar chart for numbers 1 through 30">
            {barData.map((d, i) => {
              const barHeight = d.val === Infinity ? 80 : (d.val / maxVal) * 80;
              const x = i * 19.5 + 10;
              const isSelected = d.n === n;
              return (
                <g key={d.n}>
                  {barHeight > 0 && (
                    <rect
                      x={x}
                      y={110 - barHeight}
                      width={14}
                      height={barHeight}
                      rx={2}
                      className={
                        isSelected
                          ? 'fill-amber-500'
                          : d.val > 0
                            ? 'fill-amber-300 dark:fill-amber-600'
                            : 'fill-gray-200 dark:fill-gray-600'
                      }
                    />
                  )}
                  <text
                    x={x + 7}
                    y={125}
                    textAnchor="middle"
                    className="fill-gray-500 dark:fill-gray-400"
                    fontSize="8"
                    fontFamily="monospace"
                  >
                    {d.n}
                  </text>
                  {d.val > 0 && (
                    <text
                      x={x + 7}
                      y={106 - barHeight}
                      textAnchor="middle"
                      className="fill-amber-700 dark:fill-amber-300"
                      fontSize="8"
                      fontFamily="monospace"
                      fontWeight="bold"
                    >
                      {d.val === Infinity ? '\u221E' : d.val}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Notice the pattern: multiples of {selectedPrime} have valuation {'\u2265'} 1, multiples
          of {selectedPrime}<sup>2</sup> = {selectedPrime * selectedPrime} have valuation {'\u2265'} 2, and so on.
        </p>
      </div>
    </div>
  );
}
