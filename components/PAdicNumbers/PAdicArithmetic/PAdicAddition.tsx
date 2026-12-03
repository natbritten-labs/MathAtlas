'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

const PRIMES = [2, 3, 5];
const NUM_DIGITS = 8;

function intToPadicDigits(n: number, p: number, numDigits: number): number[] {
  const digits: number[] = [];
  let val = n < 0 ? n + Math.pow(p, numDigits + 4) : n;
  for (let i = 0; i < numDigits; i++) {
    digits.push(((val % p) + p) % p);
    val = Math.floor(val / p);
  }
  return digits;
}

function padicDigitsToInt(digits: number[], p: number): number {
  let result = 0;
  let power = 1;
  for (let i = 0; i < digits.length; i++) {
    result += digits[i] * power;
    power *= p;
  }
  return result;
}

export function PAdicAddition() {
  const [p, setP] = useState(3);
  const [intA, setIntA] = useState(7);
  const [intB, setIntB] = useState(5);
  const [digitsA, setDigitsA] = useState<number[]>([]);
  const [digitsB, setDigitsB] = useState<number[]>([]);
  const [resultDigits, setResultDigits] = useState<number[]>([]);
  const [carries, setCarries] = useState<number[]>([]);
  const [currentStep, setCurrentStep] = useState(-1);
  const [isAnimating, setIsAnimating] = useState(false);
  const animationRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const computeDigits = useCallback(() => {
    const a = intToPadicDigits(intA, p, NUM_DIGITS);
    const b = intToPadicDigits(intB, p, NUM_DIGITS);
    setDigitsA(a);
    setDigitsB(b);
    setResultDigits([]);
    setCarries([]);
    setCurrentStep(-1);
    setIsAnimating(false);
    if (animationRef.current) clearTimeout(animationRef.current);
  }, [intA, intB, p]);

  useEffect(() => {
    computeDigits();
  }, [computeDigits]);

  const stepForward = useCallback(() => {
    const nextStep = currentStep + 1;
    if (nextStep >= NUM_DIGITS) {
      setIsAnimating(false);
      return;
    }

    const carry = nextStep === 0 ? 0 : (carries[nextStep - 1] ?? 0);
    const sum = (digitsA[nextStep] ?? 0) + (digitsB[nextStep] ?? 0) + carry;
    const newDigit = sum % p;
    const newCarry = Math.floor(sum / p);

    setResultDigits((prev) => {
      const updated = [...prev];
      updated[nextStep] = newDigit;
      return updated;
    });
    setCarries((prev) => {
      const updated = [...prev];
      updated[nextStep] = newCarry;
      return updated;
    });
    setCurrentStep(nextStep);
  }, [currentStep, carries, digitsA, digitsB, p]);

  useEffect(() => {
    if (isAnimating && currentStep < NUM_DIGITS - 1) {
      animationRef.current = setTimeout(() => {
        stepForward();
      }, 600);
      return () => {
        if (animationRef.current) clearTimeout(animationRef.current);
      };
    } else if (isAnimating && currentStep >= NUM_DIGITS - 1) {
      setIsAnimating(false);
    }
  }, [isAnimating, currentStep, stepForward]);

  const handleAuto = () => {
    if (currentStep >= NUM_DIGITS - 1) return;
    setIsAnimating(true);
    if (currentStep === -1) {
      stepForward();
    }
  };

  const reset = () => {
    computeDigits();
  };

  const isDone = currentStep >= NUM_DIGITS - 1;
  const resultDecimal = isDone ? padicDigitsToInt(resultDigits, p) : null;

  const boxW = 44;
  const boxH = 36;
  const gap = 6;
  const startX = 30;
  const carryY = 14;
  const rowAY = 44;
  const rowBY = 84;
  const lineY = 114;
  const resultY = 128;
  const svgW = startX + NUM_DIGITS * (boxW + gap) + 60;
  const svgH = 180;

  return (
    <div className="bg-card rounded-xl shadow p-6 border border-border">
      <h3 className="text-lg font-semibold text-foreground mb-4">
        p-adic Addition
      </h3>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 mb-4 items-end">
        <div>
          <label className="block text-xs text-muted-foreground mb-1">Prime p</label>
          <select
            value={p}
            onChange={(e) => setP(Number(e.target.value))}
            className="px-3 py-1.5 rounded border border-border bg-white dark:bg-gray-700 text-sm text-foreground"
          >
            {PRIMES.map((pr) => (
              <option key={pr} value={pr}>p = {pr}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-muted-foreground mb-1">Integer A</label>
          <input
            type="number"
            value={intA}
            onChange={(e) => setIntA(Number(e.target.value))}
            className="w-24 px-3 py-1.5 rounded border border-border bg-white dark:bg-gray-700 text-sm text-foreground"
          />
        </div>
        <div>
          <label className="block text-xs text-muted-foreground mb-1">Integer B</label>
          <input
            type="number"
            value={intB}
            onChange={(e) => setIntB(Number(e.target.value))}
            className="w-24 px-3 py-1.5 rounded border border-border bg-white dark:bg-gray-700 text-sm text-foreground"
          />
        </div>
        <ActionButton primary size="default" onClick={stepForward} disabled={isDone || isAnimating}>
          Step
        </ActionButton>
        <ActionButton primary size="default" onClick={handleAuto} disabled={isDone || isAnimating}>
          Auto
        </ActionButton>
        <ActionButton onClick={reset} title="Reset">
          <RotateCcw className="w-4 h-4" />
        </ActionButton>
      </div>

      {/* SVG visualization */}
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-w-2xl" style={{ minWidth: 400 }}>
          {/* Labels */}
          <text x={startX - 8} y={rowAY + boxH / 2 + 4} textAnchor="end" className="fill-gray-500 dark:fill-gray-400" fontSize="11">A</text>
          <text x={startX - 8} y={rowBY + boxH / 2 + 4} textAnchor="end" className="fill-gray-500 dark:fill-gray-400" fontSize="11">B</text>
          <text x={startX - 8} y={resultY + boxH / 2 + 4} textAnchor="end" className="fill-amber-600 dark:fill-amber-400" fontSize="11" fontWeight="bold">=</text>

          {/* Power labels */}
          {Array.from({ length: NUM_DIGITS }).map((_, i) => {
            const x = startX + (NUM_DIGITS - 1 - i) * (boxW + gap);
            return (
              <text key={`pow-${i}`} x={x + boxW / 2} y={rowAY - 6} textAnchor="middle" className="fill-gray-400 dark:fill-gray-500" fontSize="9">
                p{'\u00B2'.replace('\u00B2', '')}
                <tspan fontSize="7" baselineShift="super">{i}</tspan>
              </text>
            );
          })}

          {/* Digit boxes */}
          {Array.from({ length: NUM_DIGITS }).map((_, i) => {
            const col = NUM_DIGITS - 1 - i;
            const x = startX + col * (boxW + gap);
            const isActive = i === currentStep;
            const isDoneStep = i <= currentStep;

            return (
              <g key={i}>
                {/* Carry */}
                {isDoneStep && carries[i] !== undefined && carries[i] > 0 && (
                  <text
                    x={x + boxW / 2}
                    y={carryY}
                    textAnchor="middle"
                    className="fill-red-500 dark:fill-red-400"
                    fontSize="11"
                    fontWeight="bold"
                  >
                    {carries[i]}
                  </text>
                )}

                {/* Row A digit */}
                <rect
                  x={x} y={rowAY} width={boxW} height={boxH} rx={4}
                  className={isActive ? 'fill-amber-100 dark:fill-amber-900/40 stroke-amber-500' : 'fill-gray-50 dark:fill-gray-700 stroke-gray-300 dark:stroke-gray-600'}
                  strokeWidth={isActive ? 2 : 1}
                />
                <text x={x + boxW / 2} y={rowAY + boxH / 2 + 5} textAnchor="middle" className="fill-gray-800 dark:fill-gray-200" fontSize="14" fontWeight="500">
                  {digitsA[i] ?? 0}
                </text>

                {/* Row B digit */}
                <rect
                  x={x} y={rowBY} width={boxW} height={boxH} rx={4}
                  className={isActive ? 'fill-amber-100 dark:fill-amber-900/40 stroke-amber-500' : 'fill-gray-50 dark:fill-gray-700 stroke-gray-300 dark:stroke-gray-600'}
                  strokeWidth={isActive ? 2 : 1}
                />
                <text x={x + boxW / 2} y={rowBY + boxH / 2 + 5} textAnchor="middle" className="fill-gray-800 dark:fill-gray-200" fontSize="14" fontWeight="500">
                  {digitsB[i] ?? 0}
                </text>

                {/* Result digit */}
                <rect
                  x={x} y={resultY} width={boxW} height={boxH} rx={4}
                  className={isDoneStep ? 'fill-amber-50 dark:fill-amber-900/30 stroke-amber-400' : 'fill-gray-50 dark:fill-gray-700 stroke-gray-200 dark:stroke-gray-600'}
                  strokeWidth={isDoneStep ? 2 : 1}
                />
                <text x={x + boxW / 2} y={resultY + boxH / 2 + 5} textAnchor="middle" className={isDoneStep ? 'fill-amber-700 dark:fill-amber-300' : 'fill-gray-300 dark:fill-gray-600'} fontSize="14" fontWeight="bold">
                  {isDoneStep ? resultDigits[i] ?? 0 : '-'}
                </text>
              </g>
            );
          })}

          {/* Plus sign */}
          <text x={startX + (NUM_DIGITS - 0.5) * (boxW + gap) + 4} y={(rowAY + rowBY) / 2 + boxH / 2 + 2} className="fill-gray-600 dark:fill-gray-300" fontSize="18" fontWeight="bold">+</text>

          {/* Divider line */}
          <line
            x1={startX - 4} y1={lineY}
            x2={startX + NUM_DIGITS * (boxW + gap) - gap + 4} y2={lineY}
            className="stroke-gray-400 dark:stroke-gray-500" strokeWidth={2}
          />

          {/* Direction arrow */}
          <text x={startX + NUM_DIGITS * (boxW + gap) + 10} y={resultY + boxH / 2 + 4} className="fill-gray-400 dark:fill-gray-500" fontSize="10">
            ...
          </text>
        </svg>
      </div>

      {/* Result summary */}
      {isDone && (
        <div className="mt-4 p-3 bg-primary/10 rounded-lg border border-primary/30">
          <p className="text-sm text-foreground/80">
            <strong>Result:</strong>{' '}
            <span className="font-mono">
              ...{resultDigits.slice().reverse().map((d) => d).join('')}
            </span>
            {' '}(base {p})
            {resultDecimal !== null && (
              <span className="ml-2">
                = <strong>{intA} + {intB} = {intA + intB}</strong> (decimal)
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
