'use client';

import React, { useState, useMemo } from 'react';
import { simulateInsertions } from '@/lib/algorithms';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function DynamicArrayPotentialDemo() {
  const [numInsertions, setNumInsertions] = useState(32);

  const simulation = useMemo(() => simulateInsertions(numInsertions), [numInsertions]);
  const { operations, cumulativeActual, cumulativeAmortized } = simulation;

  // Calculate statistics
  const stats = useMemo(() => {
    const resizeOps = operations.filter(op => op.type === 'resize');
    const totalActual = operations.reduce((sum, op) => sum + op.actualCost, 0);
    const totalAmortized = operations.reduce((sum, op) => sum + op.amortizedCost, 0);

    return {
      numResizes: resizeOps.length,
      totalActual,
      totalAmortized,
      avgActual: totalActual / numInsertions,
      avgAmortized: totalAmortized / numInsertions,
      maxActual: Math.max(...operations.map(op => op.actualCost)),
    };
  }, [operations, numInsertions]);

  // For visualization scaling
  const maxCost = stats.maxActual;
  const maxCumulative = Math.max(...cumulativeActual);

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="flex items-center gap-4">
        <label className="text-sm text-gray-400">Number of insertions:</label>
        <RangeInput
          min={8}
          max={64}
          value={numInsertions}
          onChange={(e) => setNumInsertions(Number(e.target.value))}
          className="w-48"
        />
        <span className="text-sm font-mono text-white">{numInsertions}</span>
      </div>

      {/* Potential function explanation */}
      <div className="bg-gray-800 rounded p-3 border border-gray-700">
        <h4 className="text-sm font-bold text-white mb-2">Potential Function: Φ = 2n - capacity</h4>
        <p className="text-sm text-gray-300">
          When we insert without resizing, potential increases by 2 (amortized cost = 1 + 2 = 3).
          When we resize (double), the potential falls from n to 2 (amortized cost = (n + 1) + (2 - n) = 3).
        </p>
      </div>

      {/* Cost per operation bar chart */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Cost per Operation</h4>
        <div className="h-32 flex items-end gap-px overflow-x-auto">
          {operations.map((op, i) => {
            const actualHeight = (op.actualCost / maxCost) * 100;
            const isResize = op.type === 'resize';

            return (
              <div
                key={i}
                className="flex-shrink-0 w-3 flex flex-col items-center"
                title={`Insert ${i + 1}: actual=${op.actualCost}, amortized=${op.amortizedCost.toFixed(1)}`}
              >
                <div
                  className={`w-full rounded-t ${isResize ? 'bg-amber-500' : 'bg-emerald-600'}`}
                  style={{ height: `${actualHeight}%` }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex justify-between text-xs text-gray-500">
          <span>Insert 1</span>
          <span className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-emerald-600 rounded" /> Normal
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-amber-500 rounded" /> Resize
            </span>
          </span>
          <span>Insert {numInsertions}</span>
        </div>
      </div>

      {/* Cumulative cost comparison */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Cumulative Cost</h4>
        <div className="relative h-40 bg-gray-950 rounded p-2">
          <svg width="100%" height="100%" viewBox={`0 0 ${numInsertions} 100`} preserveAspectRatio="none">
            {/* Actual cost line */}
            <polyline
              points={cumulativeActual.map((c, i) => `${i},${100 - (c / maxCumulative) * 90}`).join(' ')}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="0.5"
            />
            {/* Amortized cost line (3n) */}
            <polyline
              points={cumulativeAmortized.map((c, i) => `${i},${100 - (c / maxCumulative) * 90}`).join(' ')}
              fill="none"
              stroke="#10b981"
              strokeWidth="0.5"
              strokeDasharray="2,1"
            />
            {/* Theoretical O(n) reference */}
            <line
              x1="0"
              y1={100 - (numInsertions / maxCumulative) * 90}
              x2={numInsertions}
              y2={100 - (numInsertions / maxCumulative) * 90}
              stroke="#6b7280"
              strokeWidth="0.3"
              strokeDasharray="1,1"
            />
          </svg>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-gray-500">n insertions</span>
          <span className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <span className="w-4 h-0.5 bg-amber-500" /> Actual
            </span>
            <span className="flex items-center gap-1">
              <span className="w-4 h-0.5 bg-emerald-500 border-dashed border-t" /> Amortized
            </span>
          </span>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Total Actual</div>
          <div className="text-xl font-bold text-amber-400">{stats.totalActual}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Total Amortized</div>
          <div className="text-xl font-bold text-emerald-400"><MathText>{stats.totalAmortized.toFixed(0)}</MathText></div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Avg Actual</div>
          <div className="text-xl font-bold text-blue-400"><MathText>{stats.avgActual.toFixed(2)}</MathText></div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Resizes</div>
          <div className="text-xl font-bold text-purple-400">{stats.numResizes}</div>
          <div className="text-xs text-gray-500">log₂({numInsertions})</div>
        </div>
      </div>

      {/* Operation table */}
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
                <th className="text-right px-2">Φ before</th>
                <th className="text-right px-2">Φ after</th>
                <th className="text-right px-2">ΔΦ</th>
                <th className="text-right px-2">Amortized</th>
              </tr>
            </thead>
            <tbody>
              {operations.slice(0, 32).map((op, i) => (
                <tr key={i} className={op.type === 'resize' ? 'bg-amber-900/20' : ''}>
                  <td className="text-left px-2 text-gray-300">
                    {op.type === 'resize' ? '↻' : '+'} {i + 1}
                  </td>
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
      </details>

      {/* Key insight */}
      <div className="bg-emerald-900/30 rounded p-3 text-sm">
        <p className="text-emerald-400 font-bold">Key Insight:</p>
        <p className="text-gray-300">
          Even though individual insertions can cost O(n), the average cost over n insertions
          is only O(1) because expensive resizes are rare and &quot;paid for&quot; by the potential
          accumulated during cheap insertions.
        </p>
      </div>
    </div>
  );
}
