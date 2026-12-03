'use client';

import React, { useState, useCallback } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

const PRIMES = [2, 3, 5, 7];
const MAX_DIGITS = 10;

function modInverse(a: number, m: number): number | null {
  // Extended Euclidean algorithm to find a^{-1} mod m
  let [old_r, r] = [a % m, m];
  let [old_s, s] = [1, 0];
  while (r !== 0) {
    const q = Math.floor(old_r / r);
    [old_r, r] = [r, old_r - q * r];
    [old_s, s] = [s, old_s - q * s];
  }
  if (old_r !== 1) return null; // not coprime
  return ((old_s % m) + m) % m;
}

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

interface InverseStep {
  k: number;
  digit: number;
  partialInverse: bigint;
  product: bigint;
  modPk: bigint;
  pk: bigint;
}

export function FindingInverses() {
  const [p, setP] = useState(3);
  const [n, setN] = useState(7);
  const [steps, setSteps] = useState<InverseStep[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isCoprime = gcd(Math.abs(n), p) === 1 && n !== 0;

  const computeNextDigit = useCallback(() => {
    if (!isCoprime) {
      setError(`${n} is not coprime to ${p}. The inverse does not exist in Z_${p}.`);
      return;
    }
    setError(null);

    if (steps.length >= MAX_DIGITS) return;

    const k = steps.length;
    const bigP = BigInt(p);
    const bigN = BigInt(n);

    // Current partial inverse
    let partialInv = BigInt(0);
    for (let i = 0; i < steps.length; i++) {
      partialInv += BigInt(steps[i].digit) * (bigP ** BigInt(i));
    }

    // We need: n * (partialInv + d_k * p^k + ...) = 1 mod p^(k+1)
    // So: n * d_k * p^k = (1 - n * partialInv) mod p^(k+1)
    // Let residue = (1 - n * partialInv) / p^k mod p
    const pk = bigP ** BigInt(k);
    const pkPlus1 = bigP ** BigInt(k + 1);

    const residue = ((BigInt(1) - bigN * partialInv) / pk) % bigP;
    const residueMod = ((residue % bigP) + bigP) % bigP;

    // d_k = residue * (n^{-1} mod p)
    const nInvModP = modInverse(Number(((bigN % bigP) + bigP) % bigP), p);
    if (nInvModP === null) return;

    const digit = Number((residueMod * BigInt(nInvModP)) % bigP);

    const newPartialInv = partialInv + BigInt(digit) * pk;
    const product = bigN * newPartialInv;
    const modResult = ((product % pkPlus1) + pkPlus1) % pkPlus1;

    const step: InverseStep = {
      k,
      digit,
      partialInverse: newPartialInv,
      product,
      modPk: modResult,
      pk: pkPlus1,
    };

    setSteps((prev) => [...prev, step]);
  }, [steps, p, n, isCoprime]);

  const reset = () => {
    setSteps([]);
    setError(null);
  };

  const digits = steps.map((s) => s.digit);
  const isDone = steps.length >= MAX_DIGITS;

  const boxW = 38;
  const gap = 4;
  const startX = 20;
  const svgW = startX + MAX_DIGITS * (boxW + gap) + 40;

  return (
    <div className="bg-card rounded-xl shadow p-6 border border-border">
      <h3 className="text-lg font-semibold text-foreground mb-4">
        Finding Inverses
      </h3>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 mb-4 items-end">
        <div>
          <label className="block text-xs text-muted-foreground mb-1">Prime p</label>
          <select
            value={p}
            onChange={(e) => { setP(Number(e.target.value)); reset(); }}
            className="px-3 py-1.5 rounded border border-border bg-white dark:bg-gray-700 text-sm text-foreground"
          >
            {PRIMES.map((pr) => (
              <option key={pr} value={pr}>p = {pr}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-muted-foreground mb-1">Integer n (coprime to p)</label>
          <input
            type="number"
            value={n}
            onChange={(e) => { setN(Number(e.target.value)); reset(); }}
            className="w-28 px-3 py-1.5 rounded border border-border bg-white dark:bg-gray-700 text-sm text-foreground"
          />
        </div>
        <ActionButton
          primary
          size="default"
          onClick={computeNextDigit}
          disabled={isDone || !isCoprime || n === 0}
        >
          Next Digit
        </ActionButton>
        <ActionButton onClick={reset} title="Reset">
          <RotateCcw className="w-4 h-4" />
        </ActionButton>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-700 dark:text-red-300"><MathText>{error}</MathText></p>
        </div>
      )}

      {!isCoprime && n !== 0 && !error && (
        <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
          <p className="text-sm text-yellow-700 dark:text-yellow-300">
            {n} shares a factor with {p}. Choose an integer coprime to {p}.
          </p>
        </div>
      )}

      {/* Digit visualization */}
      <div className="mb-4">
        <p className="text-sm text-muted-foreground mb-2">
          Computing 1/{n} in <strong>Q<sub>{p}</sub></strong>: digits of the inverse (least significant first)
        </p>
        <div className="overflow-x-auto">
          <svg viewBox={`0 0 ${svgW} 70`} className="w-full max-w-2xl" style={{ minWidth: 360 }}>
            {Array.from({ length: MAX_DIGITS }).map((_, i) => {
              const col = MAX_DIGITS - 1 - i;
              const x = startX + col * (boxW + gap);
              const hasDigit = i < digits.length;
              const isLatest = i === digits.length - 1;
              return (
                <g key={i}>
                  <text x={x + boxW / 2} y={12} textAnchor="middle" className="fill-gray-400 dark:fill-gray-500" fontSize="8">
                    p<tspan fontSize="6" baselineShift="super">{i}</tspan>
                  </text>
                  <rect
                    x={x} y={18} width={boxW} height={36} rx={4}
                    className={
                      isLatest
                        ? 'fill-amber-100 dark:fill-amber-900/40 stroke-amber-500'
                        : hasDigit
                        ? 'fill-amber-50 dark:fill-amber-900/20 stroke-amber-300 dark:stroke-amber-700'
                        : 'fill-gray-50 dark:fill-gray-700 stroke-gray-200 dark:stroke-gray-600'
                    }
                    strokeWidth={isLatest ? 2 : 1}
                  />
                  <text
                    x={x + boxW / 2} y={42}
                    textAnchor="middle"
                    className={hasDigit ? 'fill-amber-700 dark:fill-amber-300' : 'fill-gray-300 dark:fill-gray-600'}
                    fontSize="14" fontWeight={hasDigit ? 'bold' : 'normal'}
                  >
                    {hasDigit ? digits[i] : '?'}
                  </text>
                </g>
              );
            })}
            <text x={startX + MAX_DIGITS * (boxW + gap) + 4} y={42} className="fill-gray-400 dark:fill-gray-500" fontSize="11">...</text>
          </svg>
        </div>
      </div>

      {/* Verification table */}
      {steps.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 px-3 text-muted-foreground font-medium">k</th>
                <th className="text-left py-2 px-3 text-muted-foreground font-medium">Digit d<sub>k</sub></th>
                <th className="text-left py-2 px-3 text-muted-foreground font-medium">Partial inverse</th>
                <th className="text-left py-2 px-3 text-muted-foreground font-medium">{n} &times; partial</th>
                <th className="text-left py-2 px-3 text-muted-foreground font-medium">mod p<sup>k+1</sup></th>
              </tr>
            </thead>
            <tbody>
              {steps.map((step) => (
                <tr key={step.k} className="border-b border-gray-100 dark:border-gray-700/50">
                  <td className="py-2 px-3 text-foreground font-mono">{step.k}</td>
                  <td className="py-2 px-3 text-module font-mono font-bold">{step.digit}</td>
                  <td className="py-2 px-3 text-foreground font-mono"><MathText>{step.partialInverse.toString()}</MathText></td>
                  <td className="py-2 px-3 text-foreground font-mono"><MathText>{step.product.toString()}</MathText></td>
                  <td className="py-2 px-3 font-mono">
                    <span className={step.modPk === BigInt(1) ? 'text-green-600 dark:text-green-400 font-bold' : 'text-foreground'}>
                      <MathText>{step.modPk.toString()}</MathText>
                    </span>
                    <span className="text-muted-foreground ml-1">(mod <MathText>{step.pk.toString()}</MathText>)</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Result summary */}
      {steps.length > 0 && (
        <div className="mt-4 p-3 bg-primary/10 rounded-lg border border-primary/30">
          <p className="text-sm text-foreground/80">
            <strong>1/{n} in Q<sub>{p}</sub>:</strong>{' '}
            <span className="font-mono">
              ...<MathText>{digits.slice().reverse().join('')}</MathText>
            </span>
            {' '}(base {p})
            {steps.length > 0 && (
              <span className="ml-2 text-muted-foreground">
                -- verified: {n} &times; <MathText>{steps[steps.length - 1].partialInverse.toString()}</MathText> &equiv; 1 (mod {p}<sup>{steps.length}</sup>)
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
