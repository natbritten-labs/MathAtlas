'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { simulateBinaryCounter } from '@/lib/algorithms';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function BinaryCounterDemo() {
  const [numIncrements, setNumIncrements] = useState(16);
  const [currentStep, setCurrentStep] = useState(0);

  const simulation = useMemo(() => simulateBinaryCounter(numIncrements), [numIncrements]);

  const currentOp = currentStep > 0 ? simulation.operations[currentStep - 1] : null;
  const currentBits = currentStep > 0 ? simulation.bits[currentStep - 1] : [];

  const stats = useMemo(() => {
    const ops = simulation.operations.slice(0, currentStep);
    const totalActual = ops.reduce((sum, op) => sum + op.actualCost, 0);
    const totalAmortized = ops.reduce((sum, op) => sum + op.amortizedCost, 0);

    return {
      totalActual,
      totalAmortized,
      avgActual: currentStep > 0 ? totalActual / currentStep : 0,
      avgAmortized: currentStep > 0 ? totalAmortized / currentStep : 0,
    };
  }, [simulation.operations, currentStep]);

  const step = useCallback(() => {
    if (currentStep < numIncrements) {
      setCurrentStep(s => s + 1);
    }
  }, [currentStep, numIncrements]);

  const reset = useCallback(() => {
    setCurrentStep(0);
  }, []);

  const runAll = useCallback(() => {
    setCurrentStep(numIncrements);
  }, [numIncrements]);

  // Find max actual cost for scaling
  const maxActual = Math.max(...simulation.operations.map(op => op.actualCost));

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Explanation */}
      <div className="bg-gray-800 rounded p-3 border border-gray-700">
        <h4 className="text-sm font-bold text-white mb-2">
          Potential Function: Φ = number of 1-bits
        </h4>
        <p className="text-sm text-gray-300">
          Incrementing a binary counter flips trailing 1s to 0s, then one 0 to 1.
          Each 0→1 flip costs 1 and increases Φ by 1 (amortized = 2).
          Each 1→0 flip costs 1 but decreases Φ by 1 (amortized = 0).
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">Max increments:</label>
          <RangeInput
            min={8}
            max={32}
            value={numIncrements}
            onChange={(e) => {
              setNumIncrements(Number(e.target.value));
              setCurrentStep(0);
            }}
            className="w-24"
          />
          <span className="text-sm font-mono text-white">{numIncrements}</span>
        </div>

        <div className="flex gap-2">
          <ActionButton
            primary
            tone="emerald"
            size="default"
            onClick={step}
            disabled={currentStep >= numIncrements}
          >
            Step
          </ActionButton>
          <ActionButton primary tone="blue" size="default" onClick={runAll}>
            Run All
          </ActionButton>
          <ActionButton onClick={reset} size="default">
            Reset
          </ActionButton>
        </div>
      </div>

      {/* Current counter state */}
      <div className="bg-gray-800 rounded p-4">
        <div className="flex justify-between items-center mb-3">
          <span className="text-gray-400">Counter Value: <span className="text-white font-bold">{currentStep}</span></span>
          <span className="text-gray-400">
            Potential Φ = <span className="text-purple-400 font-bold">{currentBits.filter(b => b).length}</span>
          </span>
        </div>

        {/* Binary representation */}
        <div className="flex justify-center gap-1">
          {Array.from({ length: Math.max(6, currentBits.length) }, (_, i) => {
            const bitIndex = currentBits.length - 1 - i;
            const bit = bitIndex >= 0 ? currentBits[bitIndex] : false;

            return (
              <div key={i} className="text-center">
                <div className="text-xs text-gray-500 mb-1">2<sup>{currentBits.length - 1 - i}</sup></div>
                <div
                  className={`w-10 h-10 rounded flex items-center justify-center text-lg font-bold ${
                    bit ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-500'
                  }`}
                >
                  {bit ? '1' : '0'}
                </div>
              </div>
            );
          }).reverse()}
        </div>

        {/* Last operation info */}
        {currentOp && (
          <div className="mt-4 text-center text-sm">
            <span className="text-gray-400">Last operation: </span>
            <span className="text-amber-400">{currentOp.actualCost} bit flips</span>
            <span className="text-gray-400"> (amortized: </span>
            <span className="text-emerald-400">{currentOp.amortizedCost}</span>
            <span className="text-gray-400">)</span>
          </div>
        )}
      </div>

      {/* Cost history */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Bit Flips per Increment</h4>
        <div className="h-24 flex items-end gap-px">
          {simulation.operations.slice(0, currentStep).map((op, i) => {
            const height = (op.actualCost / maxActual) * 100;

            return (
              <div
                key={i}
                className="flex-1 flex flex-col items-center"
                title={`Increment ${i + 1}: ${op.actualCost} flips`}
              >
                <div
                  className="w-full bg-amber-500 rounded-t"
                  style={{ height: `${height}%` }}
                />
              </div>
            );
          })}
          {Array.from({ length: numIncrements - currentStep }, (_, i) => (
            <div key={`empty-${i}`} className="flex-1">
              <div className="w-full h-2 bg-gray-700 rounded" />
            </div>
          ))}
        </div>
        <div className="text-xs text-gray-500 text-center">
          Notice spikes at powers of 2 (many trailing 1s to flip)
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Total Flips</div>
          <div className="text-xl font-bold text-amber-400">{stats.totalActual}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Avg Flips</div>
          <div className="text-xl font-bold text-blue-400"><MathText>{stats.avgActual.toFixed(2)}</MathText></div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Amortized Total</div>
          <div className="text-xl font-bold text-emerald-400">{stats.totalAmortized}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Amortized Avg</div>
          <div className="text-xl font-bold text-purple-400"><MathText>{stats.avgAmortized.toFixed(2)}</MathText></div>
        </div>
      </div>

      {/* Key insight */}
      <div className="bg-amber-900/30 rounded p-3 text-sm">
        <p className="text-amber-400 font-bold">Why O(1) Amortized?</p>
        <p className="text-gray-300">
          Each increment flips one bit from 0→1 (adds 1 to Φ) and possibly many bits from 1→0
          (subtracts from Φ). But we can only flip 1→0 if we previously flipped 0→1.
          Over n increments: total flips ≤ 2n.
        </p>
      </div>
    </div>
  );
}
