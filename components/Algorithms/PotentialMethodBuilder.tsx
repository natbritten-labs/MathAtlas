'use client';

import React, { useState, useMemo } from 'react';
import {
  POTENTIAL_FUNCTIONS,
  simulateStackMultipop,
  demonstrateAccountingMethod,
} from '@/lib/algorithms';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

type DemoType = 'stack' | 'accounting';

export function PotentialMethodBuilder() {
  const [demoType, setDemoType] = useState<DemoType>('stack');
  const [stackOps, setStackOps] = useState<Array<{ type: 'push' | 'multipop'; count?: number }>>([
    { type: 'push' }, { type: 'push' }, { type: 'push' },
    { type: 'push' }, { type: 'push' },
    { type: 'multipop', count: 3 },
    { type: 'push' }, { type: 'push' },
    { type: 'multipop', count: 10 },
  ]);
  const [accountingN, setAccountingN] = useState(16);

  const stackResults = useMemo(() => simulateStackMultipop(stackOps), [stackOps]);
  const accountingResults = useMemo(() => demonstrateAccountingMethod(accountingN), [accountingN]);

  const stackStats = useMemo(() => {
    const total = stackResults.reduce((sum, op) => sum + op.actualCost, 0);
    const amortized = stackResults.reduce((sum, op) => sum + op.amortizedCost, 0);
    return { total, amortized, avg: total / stackResults.length };
  }, [stackResults]);

  const addPush = () => {
    setStackOps([...stackOps, { type: 'push' }]);
  };

  const addMultipop = (count: number) => {
    setStackOps([...stackOps, { type: 'multipop', count }]);
  };

  const clearStack = () => {
    setStackOps([]);
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Demo selector */}
      <div className="flex gap-2">
        <ToggleButton
          pressed={demoType === 'stack'}
          onPressedChange={() => setDemoType('stack')}
          tone="emerald"
          size="default"
        >
          Stack with Multipop
        </ToggleButton>
        <ToggleButton
          pressed={demoType === 'accounting'}
          onPressedChange={() => setDemoType('accounting')}
          tone="emerald"
          size="default"
        >
          Accounting Method
        </ToggleButton>
      </div>

      {demoType === 'stack' ? (
        <>
          {/* Stack explanation */}
          <div className="bg-gray-800 rounded p-3 border border-gray-700">
            <h4 className="text-sm font-bold text-white mb-2">
              Potential Function: Φ = stack size
            </h4>
            <p className="text-sm text-gray-300">
              PUSH costs 1 and increases Φ by 1 → amortized cost = 2.
              MULTIPOP(k) costs k but decreases Φ by k → amortized cost = 0.
            </p>
          </div>

          {/* Stack controls */}
          <div className="flex flex-wrap gap-2">
            <ActionButton primary tone="blue" size="default" onClick={addPush}>
              Push
            </ActionButton>
            <ActionButton primary tone="amber" size="default" onClick={() => addMultipop(3)}>
              Multipop(3)
            </ActionButton>
            <ActionButton primary tone="rose" size="default" onClick={() => addMultipop(10)}>
              Multipop(all)
            </ActionButton>
            <ActionButton onClick={clearStack} size="default">
              Clear
            </ActionButton>
          </div>

          {/* Operation sequence */}
          <div className="flex flex-wrap gap-1">
            {stackOps.map((op, i) => (
              <span
                key={i}
                className={`px-2 py-1 rounded text-sm ${
                  op.type === 'push'
                    ? 'bg-blue-900/50 text-blue-300'
                    : 'bg-amber-900/50 text-amber-300'
                }`}
              >
                <MathText>{op.type === 'push' ? 'PUSH' : `POP(${op.count})`}</MathText>
              </span>
            ))}
          </div>

          {/* Results table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 text-xs">
                  <th className="text-left px-2">Operation</th>
                  <th className="text-right px-2">Actual</th>
                  <th className="text-right px-2">Φ before</th>
                  <th className="text-right px-2">Φ after</th>
                  <th className="text-right px-2">ΔΦ</th>
                  <th className="text-right px-2">Amortized</th>
                </tr>
              </thead>
              <tbody>
                {stackResults.map((op, i) => (
                  <tr key={i} className={op.name.startsWith('multi') ? 'bg-amber-900/20' : ''}>
                    <td className="text-left px-2 text-white"><MathText>{op.name}</MathText></td>
                    <td className="text-right px-2 text-amber-400">{op.actualCost}</td>
                    <td className="text-right px-2 text-gray-400">{op.potentialBefore}</td>
                    <td className="text-right px-2 text-gray-400">{op.potentialAfter}</td>
                    <td className={`text-right px-2 ${op.potentialChange >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {op.potentialChange >= 0 ? '+' : ''}{op.potentialChange}
                    </td>
                    <td className="text-right px-2 text-blue-400">{op.amortizedCost}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Stack stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-gray-800 rounded p-3 text-center">
              <div className="text-xs text-gray-400">Total Actual</div>
              <div className="text-xl font-bold text-amber-400">{stackStats.total}</div>
            </div>
            <div className="bg-gray-800 rounded p-3 text-center">
              <div className="text-xs text-gray-400">Total Amortized</div>
              <div className="text-xl font-bold text-emerald-400">{stackStats.amortized}</div>
            </div>
            <div className="bg-gray-800 rounded p-3 text-center">
              <div className="text-xs text-gray-400">Per-Op Amortized</div>
              <div className="text-xl font-bold text-blue-400">O(1)</div>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Accounting method explanation */}
          <div className="bg-gray-800 rounded p-3 border border-gray-700">
            <h4 className="text-sm font-bold text-white mb-2">Accounting Method</h4>
            <p className="text-sm text-gray-300">
              Instead of potential, we assign &quot;credits&quot; to operations. Each insert is
              charged 3 credits: 1 for the insert itself, 2 saved for future resize.
              When we resize, we spend the saved credits to pay for copying.
            </p>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-4">
            <label className="text-sm text-gray-400">Number of insertions:</label>
            <RangeInput
              min={8}
              max={32}
              value={accountingN}
              onChange={(e) => setAccountingN(Number(e.target.value))}
              className="w-32"
            />
            <span className="text-sm font-mono text-white">{accountingN}</span>
          </div>

          {/* Credit visualization */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-gray-300">Credits Over Time</h4>
            <div className="h-24 flex items-end gap-px">
              {accountingResults.operations.map((op, i) => {
                const maxCredits = Math.max(...accountingResults.operations.map(o => o.creditsRemaining));
                const height = (op.creditsRemaining / maxCredits) * 100;
                const isResize = op.actualCost > 1;

                return (
                  <div
                    key={i}
                    className="flex-1"
                    title={`Insert ${i + 1}: ${op.creditsRemaining} credits remaining`}
                  >
                    <div
                      className={`w-full rounded-t ${isResize ? 'bg-amber-500' : 'bg-emerald-600'}`}
                      style={{ height: `${height}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="text-xs text-gray-500 text-center">
              Credits drop at resize points, then build back up
            </div>
          </div>

          {/* Accounting stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-gray-800 rounded p-3 text-center">
              <div className="text-xs text-gray-400">Total Actual</div>
              <div className="text-xl font-bold text-amber-400">{accountingResults.totalActual}</div>
            </div>
            <div className="bg-gray-800 rounded p-3 text-center">
              <div className="text-xs text-gray-400">Total Charged</div>
              <div className="text-xl font-bold text-emerald-400">{accountingResults.totalCharged}</div>
            </div>
            <div className="bg-gray-800 rounded p-3 text-center">
              <div className="text-xs text-gray-400">Per-Op Charged</div>
              <div className="text-xl font-bold text-blue-400">3</div>
            </div>
          </div>

          {/* Table */}
          <details className="bg-gray-800 rounded p-3">
            <summary className="cursor-pointer text-sm text-gray-300 hover:text-white">
              Show Operation Details
            </summary>
            <div className="mt-3 max-h-48 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-gray-800">
                  <tr className="text-gray-400">
                    <th className="text-left px-2">Op</th>
                    <th className="text-right px-2">Actual</th>
                    <th className="text-right px-2">Charged</th>
                    <th className="text-right px-2">Credits Used</th>
                    <th className="text-right px-2">Credits Left</th>
                  </tr>
                </thead>
                <tbody>
                  {accountingResults.operations.map((op, i) => (
                    <tr key={i} className={op.actualCost > 1 ? 'bg-amber-900/20' : ''}>
                      <td className="text-left px-2 text-white"><MathText>{op.name}</MathText></td>
                      <td className="text-right px-2 text-amber-400">{op.actualCost}</td>
                      <td className="text-right px-2 text-emerald-400">{op.chargedCost}</td>
                      <td className="text-right px-2 text-red-400">{op.creditsUsed || '-'}</td>
                      <td className="text-right px-2 text-blue-400">{op.creditsRemaining}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}

      {/* Common potential functions reference */}
      <details className="bg-gray-800 rounded p-3">
        <summary className="cursor-pointer text-sm text-gray-300 hover:text-white">
          Common Potential Functions
        </summary>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          {Object.entries(POTENTIAL_FUNCTIONS).map(([key, pf]) => (
            <div key={key} className="bg-gray-700 rounded p-2">
              <div className="text-sm font-bold text-white"><MathText>{pf.name}</MathText></div>
              <div className="text-xs font-mono text-emerald-400"><MathText>{pf.formula}</MathText></div>
              <div className="text-xs text-gray-400"><MathText>{pf.description}</MathText></div>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}
