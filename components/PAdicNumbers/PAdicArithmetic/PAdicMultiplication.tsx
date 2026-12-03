'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';

const PRIMES = [2, 3, 5];
const NUM_DIGITS = 6;

function intToPadicDigits(n: number, p: number, numDigits: number): number[] {
  const digits: number[] = [];
  let val = n < 0 ? n + Math.pow(p, numDigits + 4) : n;
  for (let i = 0; i < numDigits; i++) {
    digits.push(((val % p) + p) % p);
    val = Math.floor(val / p);
  }
  return digits;
}

function multiplyDigitArrays(a: number[], bDigit: number, p: number, shift: number, numDigits: number): number[] {
  const result = new Array(numDigits).fill(0);
  let carry = 0;
  for (let i = 0; i < numDigits; i++) {
    const targetIdx = i + shift;
    if (targetIdx >= numDigits) break;
    const prod = (a[i] ?? 0) * bDigit + carry;
    result[targetIdx] = prod % p;
    carry = Math.floor(prod / p);
  }
  return result;
}

function addDigitArrays(arrays: number[][], p: number, numDigits: number): number[] {
  const result = new Array(numDigits).fill(0);
  let carry = 0;
  for (let i = 0; i < numDigits; i++) {
    let sum = carry;
    for (const arr of arrays) {
      sum += arr[i] ?? 0;
    }
    result[i] = sum % p;
    carry = Math.floor(sum / p);
  }
  return result;
}

export function PAdicMultiplication() {
  const [p, setP] = useState(3);
  const [intA, setIntA] = useState(5);
  const [intB, setIntB] = useState(4);
  const [digitsA, setDigitsA] = useState<number[]>([]);
  const [digitsB, setDigitsB] = useState<number[]>([]);
  const [partialProducts, setPartialProducts] = useState<number[][]>([]);
  const [currentRow, setCurrentRow] = useState(-1);
  const [finalResult, setFinalResult] = useState<number[] | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const animationRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const computeDigits = useCallback(() => {
    const a = intToPadicDigits(intA, p, NUM_DIGITS);
    const b = intToPadicDigits(intB, p, NUM_DIGITS);
    setDigitsA(a);
    setDigitsB(b);
    setPartialProducts([]);
    setCurrentRow(-1);
    setFinalResult(null);
    setIsAnimating(false);
    if (animationRef.current) clearTimeout(animationRef.current);
  }, [intA, intB, p]);

  useEffect(() => {
    computeDigits();
  }, [computeDigits]);

  const totalSteps = digitsB.filter((d) => d !== undefined).length + 1; // partial products + final sum

  const stepForward = useCallback(() => {
    const nextRow = currentRow + 1;
    if (nextRow >= totalSteps) {
      setIsAnimating(false);
      return;
    }

    if (nextRow < NUM_DIGITS) {
      // Build partial product
      const pp = multiplyDigitArrays(digitsA, digitsB[nextRow], p, nextRow, NUM_DIGITS);
      setPartialProducts((prev) => [...prev, pp]);
      setCurrentRow(nextRow);

      // If this is the last digit, also compute final
      if (nextRow === NUM_DIGITS - 1) {
        const allPPs = [...partialProducts, pp];
        const result = addDigitArrays(allPPs, p, NUM_DIGITS);
        setFinalResult(result);
      }
    } else {
      // Final sum step
      const result = addDigitArrays(partialProducts, p, NUM_DIGITS);
      setFinalResult(result);
      setCurrentRow(nextRow);
    }
  }, [currentRow, totalSteps, digitsA, digitsB, p, partialProducts]);

  useEffect(() => {
    if (isAnimating && currentRow < totalSteps - 1) {
      animationRef.current = setTimeout(() => {
        stepForward();
      }, 700);
      return () => {
        if (animationRef.current) clearTimeout(animationRef.current);
      };
    } else if (isAnimating) {
      setIsAnimating(false);
    }
  }, [isAnimating, currentRow, stepForward, totalSteps]);

  const handleAuto = () => {
    if (currentRow >= totalSteps - 1) return;
    setIsAnimating(true);
    if (currentRow === -1) stepForward();
  };

  const reset = () => computeDigits();

  const isDone = finalResult !== null;

  const boxW = 40;
  const boxH = 32;
  const gap = 4;
  const startX = 40;
  const headerY = 10;
  const rowAY = 30;
  const rowBY = 66;
  const lineY = 96;
  const ppStartY = 108;
  const ppRowH = 38;
  const numPP = partialProducts.length;
  const sumLineY = ppStartY + numPP * ppRowH + 4;
  const resultY = sumLineY + 10;
  const svgH = resultY + boxH + 20;
  const svgW = startX + NUM_DIGITS * (boxW + gap) + 60;

  return (
    <div className="bg-card rounded-xl shadow p-6 border border-border">
      <h3 className="text-lg font-semibold text-foreground mb-4">
        p-adic Multiplication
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
        <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-w-xl" style={{ minWidth: 360 }}>
          {/* Power labels */}
          {Array.from({ length: NUM_DIGITS }).map((_, i) => {
            const col = NUM_DIGITS - 1 - i;
            const x = startX + col * (boxW + gap);
            return (
              <text key={`pow-${i}`} x={x + boxW / 2} y={headerY + 8} textAnchor="middle" className="fill-gray-400 dark:fill-gray-500" fontSize="8">
                p<tspan fontSize="6" baselineShift="super">{i}</tspan>
              </text>
            );
          })}

          {/* Row A */}
          <text x={startX - 8} y={rowAY + boxH / 2 + 4} textAnchor="end" className="fill-gray-500 dark:fill-gray-400" fontSize="10">A</text>
          {Array.from({ length: NUM_DIGITS }).map((_, i) => {
            const col = NUM_DIGITS - 1 - i;
            const x = startX + col * (boxW + gap);
            return (
              <g key={`a-${i}`}>
                <rect x={x} y={rowAY} width={boxW} height={boxH} rx={3} className="fill-gray-50 dark:fill-gray-700 stroke-gray-300 dark:stroke-gray-600" strokeWidth={1} />
                <text x={x + boxW / 2} y={rowAY + boxH / 2 + 5} textAnchor="middle" className="fill-gray-800 dark:fill-gray-200" fontSize="13" fontWeight="500">
                  {digitsA[i] ?? 0}
                </text>
              </g>
            );
          })}

          {/* Row B */}
          <text x={startX - 8} y={rowBY + boxH / 2 + 4} textAnchor="end" className="fill-gray-500 dark:fill-gray-400" fontSize="10">B</text>
          {Array.from({ length: NUM_DIGITS }).map((_, i) => {
            const col = NUM_DIGITS - 1 - i;
            const x = startX + col * (boxW + gap);
            const isActive = i === currentRow;
            return (
              <g key={`b-${i}`}>
                <rect
                  x={x} y={rowBY} width={boxW} height={boxH} rx={3}
                  className={isActive ? 'fill-amber-100 dark:fill-amber-900/40 stroke-amber-500' : 'fill-gray-50 dark:fill-gray-700 stroke-gray-300 dark:stroke-gray-600'}
                  strokeWidth={isActive ? 2 : 1}
                />
                <text x={x + boxW / 2} y={rowBY + boxH / 2 + 5} textAnchor="middle" className="fill-gray-800 dark:fill-gray-200" fontSize="13" fontWeight="500">
                  {digitsB[i] ?? 0}
                </text>
              </g>
            );
          })}

          {/* Multiply sign */}
          <text x={startX + (NUM_DIGITS - 0.3) * (boxW + gap)} y={(rowAY + rowBY) / 2 + boxH / 2} className="fill-gray-600 dark:fill-gray-300" fontSize="14" fontWeight="bold">&times;</text>

          {/* Line under B */}
          <line x1={startX - 4} y1={lineY} x2={startX + NUM_DIGITS * (boxW + gap) - gap + 4} y2={lineY} className="stroke-gray-400 dark:stroke-gray-500" strokeWidth={2} />

          {/* Partial products */}
          {partialProducts.map((pp, rowIdx) => {
            const y = ppStartY + rowIdx * ppRowH;
            const isLatest = rowIdx === partialProducts.length - 1;
            return (
              <g key={`pp-${rowIdx}`}>
                <text x={startX - 8} y={y + boxH / 2 + 4} textAnchor="end" className="fill-gray-400 dark:fill-gray-500" fontSize="8">
                  b{rowIdx}
                </text>
                {Array.from({ length: NUM_DIGITS }).map((_, i) => {
                  const col = NUM_DIGITS - 1 - i;
                  const x = startX + col * (boxW + gap);
                  return (
                    <g key={`pp-${rowIdx}-${i}`}>
                      <rect
                        x={x} y={y} width={boxW} height={boxH} rx={3}
                        className={isLatest ? 'fill-amber-50 dark:fill-amber-900/20 stroke-amber-300 dark:stroke-amber-700' : 'fill-gray-50 dark:fill-gray-700 stroke-gray-200 dark:stroke-gray-600'}
                        strokeWidth={1}
                      />
                      <text x={x + boxW / 2} y={y + boxH / 2 + 5} textAnchor="middle" className="fill-gray-700 dark:fill-gray-300" fontSize="12">
                        {pp[i]}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Final result */}
          {finalResult && (
            <>
              <line x1={startX - 4} y1={sumLineY} x2={startX + NUM_DIGITS * (boxW + gap) - gap + 4} y2={sumLineY} className="stroke-amber-500 dark:stroke-amber-400" strokeWidth={2} />
              <text x={startX - 8} y={resultY + boxH / 2 + 4} textAnchor="end" className="fill-amber-600 dark:fill-amber-400" fontSize="10" fontWeight="bold">=</text>
              {Array.from({ length: NUM_DIGITS }).map((_, i) => {
                const col = NUM_DIGITS - 1 - i;
                const x = startX + col * (boxW + gap);
                return (
                  <g key={`res-${i}`}>
                    <rect x={x} y={resultY} width={boxW} height={boxH} rx={3} className="fill-amber-50 dark:fill-amber-900/30 stroke-amber-400" strokeWidth={2} />
                    <text x={x + boxW / 2} y={resultY + boxH / 2 + 5} textAnchor="middle" className="fill-amber-700 dark:fill-amber-300" fontSize="13" fontWeight="bold">
                      {finalResult[i]}
                    </text>
                  </g>
                );
              })}
            </>
          )}
        </svg>
      </div>

      {/* Result summary */}
      {isDone && (
        <div className="mt-4 p-3 bg-primary/10 rounded-lg border border-primary/30">
          <p className="text-sm text-foreground/80">
            <strong>Result:</strong>{' '}
            <span className="font-mono">
              ...{finalResult!.slice().reverse().map((d) => d).join('')}
            </span>
            {' '}(base {p})
            <span className="ml-2">
              = <strong>{intA} &times; {intB} = {intA * intB}</strong> (decimal)
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
