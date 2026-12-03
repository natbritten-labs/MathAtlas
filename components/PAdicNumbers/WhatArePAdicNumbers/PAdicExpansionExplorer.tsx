'use client';

import React, { useState, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';

const PRIMES = [2, 3, 5, 7] as const;
const MAX_DIGITS = 12;

function computePAdicDigits(n: number, p: number): number[] {
  if (n === 0) return [0];
  const digits: number[] = [];
  // For p-adic expansion, we work modulo successive powers of p.
  // For negative numbers, this naturally gives the ....(p-1)(p-1) pattern.
  // We compute digits d_0, d_1, ... where n = sum d_i * p^i.
  let current = n;
  for (let i = 0; i < MAX_DIGITS; i++) {
    const remainder = ((current % p) + p) % p; // always positive remainder
    digits.push(remainder);
    current = (current - remainder) / p;
  }
  return digits; // digits[0] is least significant (rightmost in display)
}

function isAllMaxDigit(digits: number[], p: number): boolean {
  // Check if trailing digits are all (p-1), indicating negative number pattern
  if (digits.length < 4) return false;
  for (let i = digits.length - 1; i >= digits.length - 3; i--) {
    if (digits[i] !== p - 1) return false;
  }
  return true;
}

export function PAdicExpansionExplorer() {
  const [inputN, setInputN] = useState('42');
  const [prime, setPrime] = useState<number>(5);
  const [digits, setDigits] = useState<number[]>([]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [showVerification, setShowVerification] = useState(false);

  const n = parseInt(inputN) || 0;

  useEffect(() => {
    const newDigits = computePAdicDigits(n, prime);
    setDigits(newDigits);
    setRevealedCount(0);
    setShowVerification(false);
    // Animate digit reveal
    let count = 0;
    const significantDigits = findSignificantLength(newDigits, n);
    const timer = setInterval(() => {
      count++;
      if (count > significantDigits) {
        clearInterval(timer);
        setShowVerification(true);
        return;
      }
      setRevealedCount(count);
    }, 150);
    return () => clearInterval(timer);
  }, [n, prime]);

  function findSignificantLength(d: number[], num: number): number {
    if (num === 0) return 1;
    if (num < 0) return MAX_DIGITS; // show all for negative
    // For positive numbers, find how many digits are non-zero
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      if (d[i] !== 0) last = i;
    }
    return Math.min(last + 1, MAX_DIGITS);
  }

  const significantLength = findSignificantLength(digits, n);
  const showInfinite = n < 0 && isAllMaxDigit(digits, prime);

  // Build verification sum
  const verificationTerms: string[] = [];
  let verificationSum = 0;
  const termsToShow = Math.min(significantLength, 8);
  for (let i = 0; i < termsToShow; i++) {
    if (digits[i] !== 0 || (i === 0 && n === 0)) {
      if (i === 0) {
        verificationTerms.push(`${digits[i]}`);
      } else if (i === 1) {
        verificationTerms.push(`${digits[i]} \u00d7 ${prime}`);
      } else {
        verificationTerms.push(`${digits[i]} \u00d7 ${prime}\u207b${i}`);
      }
    }
    verificationSum += digits[i] * Math.pow(prime, i);
  }

  const handleReset = () => {
    setInputN('42');
    setPrime(5);
  };

  // For display, we show digits right-to-left (most significant on the left)
  const displayDigits = digits.slice(0, significantLength).reverse();

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          p-adic Expansion Explorer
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
        Enter an integer and choose a prime to see its p-adic digit expansion,
        written from right (least significant) to left (extending toward infinity).
      </p>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 mb-6">
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Integer n
          </label>
          <input
            type="number"
            value={inputN}
            onChange={(e) => setInputN(e.target.value)}
            className="w-28 px-3 py-2 text-sm rounded-lg border border-border bg-white dark:bg-gray-700 text-foreground focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Prime p
          </label>
          <div className="flex gap-1.5">
            {PRIMES.map((p) => (
              <button
                key={p}
                onClick={() => setPrime(p)}
                className={`w-10 h-10 rounded-lg text-sm font-semibold transition-all ${
                  prime === p
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-secondary text-foreground/80 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Digit display */}
      <div className="mb-6">
        <div className="text-xs font-medium text-muted-foreground mb-2">
          {prime}-adic expansion of {n}
        </div>
        <div className="flex items-center gap-1 overflow-x-auto py-2">
          {/* Infinite extension indicator */}
          {(showInfinite || n < 0) && (
            <span className="text-lg font-mono text-amber-500 dark:text-amber-400 mr-1 flex-shrink-0">
              ...
            </span>
          )}
          {displayDigits.map((digit, displayIdx) => {
            const actualIdx = significantLength - 1 - displayIdx;
            const isRevealed = actualIdx < revealedCount;
            return (
              <div
                key={displayIdx}
                className={`w-10 h-12 rounded-lg flex items-center justify-center font-mono text-lg font-bold border-2 transition-all duration-300 flex-shrink-0 ${
                  isRevealed
                    ? 'border-amber-400 dark:border-amber-500 bg-primary/10 text-module scale-100 opacity-100'
                    : 'border-border bg-gray-50 dark:bg-gray-700 text-transparent scale-90 opacity-40'
                }`}
              >
                {digit}
              </div>
            );
          })}
          {/* Subscript labels */}
        </div>
        {/* Position labels */}
        <div className="flex items-center gap-1 mt-1">
          {(showInfinite || n < 0) && (
            <span className="text-xs text-transparent mr-1 flex-shrink-0">...</span>
          )}
          {displayDigits.map((_, displayIdx) => {
            const actualIdx = significantLength - 1 - displayIdx;
            return (
              <div
                key={displayIdx}
                className="w-10 text-center text-[10px] text-muted-foreground font-mono flex-shrink-0"
              >
                {prime}
                <sup>{actualIdx}</sup>
              </div>
            );
          })}
        </div>
      </div>

      {/* Verification */}
      {showVerification && (
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 transition-all duration-500">
          <div className="text-xs font-medium text-muted-foreground mb-2">
            Verification
          </div>
          <div className="font-mono text-sm text-foreground/80 flex flex-wrap items-center gap-1">
            {digits.slice(0, termsToShow).map((d, i) => (
              <span key={i}>
                {i > 0 && <span className="text-gray-400 mx-0.5">+</span>}
                <span className={d !== 0 ? 'text-module' : 'text-gray-400'}>
                  {d}
                  {i > 0 && (
                    <>
                      {'\u00b7'}
                      {prime}
                      {i > 1 && <sup>{i}</sup>}
                    </>
                  )}
                </span>
              </span>
            ))}
            {n < 0 && <span className="text-gray-400 mx-0.5">+ ...</span>}
            <span className="text-gray-400 mx-1">=</span>
            <span className="font-bold text-module">
              {n < 0 ? `${n} (in \u211A${String.fromCharCode(8346 + prime > 8352 ? 8346 : 8320 + prime)})` : verificationSum}
            </span>
          </div>
          {n >= 0 && verificationSum === n && (
            <p className="text-xs text-green-600 dark:text-green-400 mt-1.5 font-medium">
              Verified: sum of digits times powers of {prime} equals {n}.
            </p>
          )}
          {n < 0 && (
            <p className="text-xs text-module mt-1.5 font-medium">
              The pattern ...{String(prime - 1).repeat(4)} represents {n} in the {prime}-adic integers.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
