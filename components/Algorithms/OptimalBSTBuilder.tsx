'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { optimalBSTCost, bstCostComparison } from '@/lib/algorithms';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

interface TreeNodeProps {
  keys: string[];
  costTable: number[][];
  rootTable: number[][];
  i: number;
  j: number;
  x: number;
  y: number;
  width: number;
}

function BSTNode({ keys, costTable, rootTable, i, j, x, y, width }: TreeNodeProps) {
  if (i > j) return null;

  const root = rootTable[i][j];
  const childWidth = width / 2;
  const childY = y + 50;
  const childXOffset = width / 4;

  return (
    <g>
      {/* Lines to children */}
      {root > i && (
        <line
          x1={x}
          y1={y + 12}
          x2={x - childXOffset}
          y2={childY - 12}
          stroke="#6b7280"
        />
      )}
      {root < j && (
        <line
          x1={x}
          y1={y + 12}
          x2={x + childXOffset}
          y2={childY - 12}
          stroke="#6b7280"
        />
      )}

      {/* Node */}
      <circle
        cx={x}
        cy={y}
        r={15}
        fill="#1f2937"
        stroke="#10b981"
        strokeWidth={2}
      />
      <text
        x={x}
        y={y + 4}
        textAnchor="middle"
        fontSize="11"
        fill="white"
        fontWeight="bold"
      >
        {keys[root]}
      </text>

      {/* Recursively render children */}
      {root > i && (
        <BSTNode
          keys={keys}
          costTable={costTable}
          rootTable={rootTable}
          i={i}
          j={root - 1}
          x={x - childXOffset}
          y={childY}
          width={childWidth}
        />
      )}
      {root < j && (
        <BSTNode
          keys={keys}
          costTable={costTable}
          rootTable={rootTable}
          i={root + 1}
          j={j}
          x={x + childXOffset}
          y={childY}
          width={childWidth}
        />
      )}
    </g>
  );
}

const PRESETS = [
  { name: 'Uniform', keys: ['A', 'B', 'C', 'D', 'E'], freqs: [1, 1, 1, 1, 1] },
  { name: 'Skewed', keys: ['A', 'B', 'C', 'D', 'E'], freqs: [1, 2, 4, 8, 16] },
  { name: 'Hot Middle', keys: ['A', 'B', 'C', 'D', 'E'], freqs: [1, 2, 10, 2, 1] },
  { name: 'Hot Ends', keys: ['A', 'B', 'C', 'D', 'E'], freqs: [10, 1, 1, 1, 10] },
];

export function OptimalBSTBuilder() {
  const [keys, setKeys] = useState(['A', 'B', 'C', 'D', 'E']);
  const [frequencies, setFrequencies] = useState([1, 2, 4, 2, 1]);

  const result = useMemo(() => optimalBSTCost(frequencies), [frequencies]);
  const comparison = useMemo(() => bstCostComparison(frequencies), [frequencies]);

  // Build root table for tree visualization
  const rootTable = useMemo(() => {
    const n = frequencies.length;
    const table: number[][] = Array.from({ length: n + 1 }, () => Array(n + 1).fill(0));
    const total = frequencies.reduce((a, b) => a + b, 0);
    const probs = frequencies.map(f => f / total);

    // Fill using same DP as optimalBSTCost
    for (let i = 0; i < n; i++) {
      table[i][i] = i;
    }

    for (let len = 2; len <= n; len++) {
      for (let i = 0; i <= n - len; i++) {
        const j = i + len - 1;
        let sumP = 0;
        for (let k = i; k <= j; k++) sumP += probs[k];

        let minCost = Infinity;
        for (let r = i; r <= j; r++) {
          const leftCost = r > i ? result.costTable[i][r - 1] : 0;
          const rightCost = r < j ? result.costTable[r + 1][j] : 0;
          const totalCost = leftCost + rightCost + sumP;
          if (totalCost < minCost) {
            minCost = totalCost;
            table[i][j] = r;
          }
        }
      }
    }
    return table;
  }, [frequencies, result.costTable]);

  const updateFrequency = useCallback((index: number, value: number) => {
    const newFreqs = [...frequencies];
    newFreqs[index] = Math.max(1, value);
    setFrequencies(newFreqs);
  }, [frequencies]);

  const applyPreset = useCallback((preset: typeof PRESETS[0]) => {
    setKeys(preset.keys);
    setFrequencies(preset.freqs);
  }, []);

  const total = frequencies.reduce((a, b) => a + b, 0);
  const probs = frequencies.map(f => f / total);
  const n = keys.length;

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.name}
            onClick={() => applyPreset(preset)}
            className="px-3 py-1 text-xs rounded-full bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors"
          >
            <MathText>{preset.name}</MathText>
          </button>
        ))}
      </div>

      {/* Frequency controls */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Access Frequencies</h4>
        <div className="grid grid-cols-5 gap-3">
          {keys.map((key, i) => (
            <div key={i} className="text-center">
              <div className="text-lg font-bold text-emerald-400"><MathText>{key}</MathText></div>
              <RangeInput
                min={1}
                max={20}
                value={frequencies[i]}
                onChange={(e) => updateFrequency(i, Number(e.target.value))}
                className="w-full"
              />
              <div className="text-xs text-gray-400">
                {frequencies[i]} (<MathText>{(probs[i] * 100).toFixed(0)}</MathText>%)
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Frequency distribution bar */}
      <div className="flex h-8 rounded overflow-hidden">
        {probs.map((p, i) => (
          <div
            key={i}
            className="flex items-center justify-center text-xs text-white font-bold"
            style={{
              width: `${p * 100}%`,
              backgroundColor: `hsl(${160 + i * 30}, 70%, 40%)`,
            }}
          >
            {p > 0.1 && keys[i]}
          </div>
        ))}
      </div>

      {/* Optimal BST visualization */}
      <div className="flex justify-center">
        <svg width="500" height="200" className="bg-gray-950 rounded">
          <text x="250" y="20" textAnchor="middle" fill="#9ca3af" fontSize="12">
            Optimal BST Structure
          </text>
          <BSTNode
            keys={keys}
            costTable={result.costTable}
            rootTable={rootTable}
            i={0}
            j={n - 1}
            x={250}
            y={50}
            width={400}
          />
        </svg>
      </div>

      {/* Cost comparison */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-800 rounded p-4 text-center">
          <div className="text-xs text-gray-400 mb-1">Optimal BST Cost</div>
          <div className="text-3xl font-bold text-emerald-400">
            <MathText>{comparison.optimalCost.toFixed(3)}</MathText>
          </div>
          <div className="text-xs text-gray-500">expected comparisons</div>
        </div>
        <div className="bg-gray-800 rounded p-4 text-center">
          <div className="text-xs text-gray-400 mb-1">Balanced BST Cost</div>
          <div className="text-3xl font-bold text-blue-400">
            <MathText>{comparison.balancedCost.toFixed(3)}</MathText>
          </div>
          <div className="text-xs text-gray-500">expected comparisons</div>
        </div>
      </div>

      {/* Savings */}
      {comparison.savingsPercent > 0.1 && (
        <div className="bg-emerald-900/30 rounded p-3 text-center">
          <span className="text-emerald-400 font-bold">
            <MathText>{comparison.savingsPercent.toFixed(1)}</MathText>% savings
          </span>
          <span className="text-gray-400"> by optimizing for access patterns!</span>
        </div>
      )}

      {/* DP table visualization */}
      <details className="bg-gray-800 rounded p-3">
        <summary className="cursor-pointer text-sm text-gray-300 hover:text-white">
          Show DP Cost Table
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="text-xs font-mono">
            <thead>
              <tr>
                <th className="px-2 text-gray-400">i\\j</th>
                {keys.map((k, j) => (
                  <th key={j} className="px-2 text-emerald-400"><MathText>{k}</MathText></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {keys.map((_, i) => (
                <tr key={i}>
                  <td className="px-2 text-emerald-400"><MathText>{keys[i]}</MathText></td>
                  {keys.map((_, j) => (
                    <td key={j} className="px-2 text-center">
                      {j >= i ? (
                        <span className={j === i ? 'text-blue-400' : 'text-gray-300'}>
                          <MathText>{result.costTable[i][j].toFixed(2)}</MathText>
                        </span>
                      ) : (
                        <span className="text-gray-600">-</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          cost[i][j] = minimum expected search cost for keys i through j
        </p>
      </details>

      {/* Explanation */}
      <div className="bg-gray-800 rounded p-3 text-sm text-gray-300">
        <p>
          <strong className="text-white">Dynamic Programming:</strong> For each subproblem
          (keys i..j), try each key k as root. Cost = cost(left) + cost(right) + P(i..j),
          where P(i..j) is the total probability of the range (since each comparison
          costs 1 unit of expected work).
        </p>
      </div>
    </div>
  );
}
