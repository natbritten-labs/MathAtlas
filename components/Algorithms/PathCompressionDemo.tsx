'use client';

import React, { useState, useMemo } from 'react';
import { simulateUnions } from '@/lib/algorithms';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function PathCompressionDemo() {
  const [n, setN] = useState(16);
  const [useCompression, setUseCompression] = useState(true);
  const [numEdges, setNumEdges] = useState(12);

  // Generate random edges
  const edges = useMemo(() => {
    const result: Array<[number, number]> = [];
    const seen = new Set<string>();

    // Create a connected structure
    for (let i = 1; i < n && result.length < numEdges; i++) {
      const j = Math.floor(Math.random() * i);
      const key = `${Math.min(i, j)}-${Math.max(i, j)}`;
      if (!seen.has(key)) {
        result.push([i, j]);
        seen.add(key);
      }
    }

    // Add more random edges
    while (result.length < numEdges) {
      const i = Math.floor(Math.random() * n);
      const j = Math.floor(Math.random() * n);
      if (i !== j) {
        const key = `${Math.min(i, j)}-${Math.max(i, j)}`;
        if (!seen.has(key)) {
          result.push([i, j]);
          seen.add(key);
        }
      }
    }

    return result;
  }, [n, numEdges]);

  const withCompression = useMemo(() =>
    simulateUnions(n, edges, true, true),
    [n, edges]
  );

  const withoutCompression = useMemo(() =>
    simulateUnions(n, edges, false, true),
    [n, edges]
  );

  const current = useCompression ? withCompression : withoutCompression;

  // Calculate savings
  const savings = withoutCompression.totalPathLength - withCompression.totalPathLength;
  const savingsPercent = withoutCompression.totalPathLength > 0
    ? (savings / withoutCompression.totalPathLength) * 100
    : 0;

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">Elements:</label>
          <RangeInput
            min={8}
            max={32}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="w-24"
          />
          <span className="text-sm font-mono text-white">{n}</span>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">Unions:</label>
          <RangeInput
            min={4}
            max={Math.floor(n * 1.5)}
            value={numEdges}
            onChange={(e) => setNumEdges(Number(e.target.value))}
            className="w-24"
          />
          <span className="text-sm font-mono text-white">{numEdges}</span>
        </div>
      </div>

      {/* Comparison toggle */}
      <div className="flex gap-2">
        <ToggleButton
          pressed={useCompression}
          onPressedChange={() => setUseCompression(true)}
          tone="emerald"
          size="default"
        >
          With Compression
        </ToggleButton>
        <ToggleButton
          pressed={!useCompression}
          onPressedChange={() => setUseCompression(false)}
          tone="amber"
          size="default"
        >
          Without Compression
        </ToggleButton>
      </div>

      {/* Comparison stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className={`rounded p-4 ${useCompression ? 'bg-emerald-900/30 border-2 border-emerald-500' : 'bg-gray-800'}`}>
          <h4 className="text-sm font-bold text-emerald-400 mb-2">With Compression</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <div className="text-gray-400">Total Path Length</div>
              <div className="text-xl font-bold text-white">{withCompression.totalPathLength}</div>
            </div>
            <div>
              <div className="text-gray-400">Max Path</div>
              <div className="text-xl font-bold text-white">{withCompression.maxPathLength}</div>
            </div>
          </div>
        </div>

        <div className={`rounded p-4 ${!useCompression ? 'bg-amber-900/30 border-2 border-amber-500' : 'bg-gray-800'}`}>
          <h4 className="text-sm font-bold text-amber-400 mb-2">Without Compression</h4>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <div className="text-gray-400">Total Path Length</div>
              <div className="text-xl font-bold text-white">{withoutCompression.totalPathLength}</div>
            </div>
            <div>
              <div className="text-gray-400">Max Path</div>
              <div className="text-xl font-bold text-white">{withoutCompression.maxPathLength}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Savings highlight */}
      {savings > 0 && (
        <div className="bg-emerald-900/30 rounded p-3 text-center">
          <span className="text-emerald-400 font-bold text-lg">
            {savings} steps saved (<MathText>{savingsPercent.toFixed(1)}</MathText>% reduction)
          </span>
          <span className="text-gray-400"> with path compression!</span>
        </div>
      )}

      {/* Operation history */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Operation History</h4>
        <div className="max-h-48 overflow-y-auto bg-gray-800 rounded p-2">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-gray-800">
              <tr className="text-gray-400">
                <th className="text-left px-2">#</th>
                <th className="text-left px-2">Union</th>
                <th className="text-center px-2">Path Lengths</th>
                <th className="text-right px-2">Sets</th>
              </tr>
            </thead>
            <tbody>
              {current.operations.map((op, i) => (
                <tr key={i} className={op.merged ? '' : 'text-gray-500'}>
                  <td className="px-2">{i + 1}</td>
                  <td className="px-2">({op.edge[0]}, {op.edge[1]})</td>
                  <td className="text-center px-2">
                    <span className="text-blue-400">{op.pathLengths[0]}</span>
                    {' + '}
                    <span className="text-blue-400">{op.pathLengths[1]}</span>
                  </td>
                  <td className="text-right px-2 text-emerald-400">{op.numSets}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">How Path Compression Works</h4>
        <p className="text-sm text-gray-300">
          During each <code className="text-emerald-400">find(x)</code>, path compression makes
          every node on the path point directly to the root. This flattens the tree, so future
          operations on these nodes are O(1).
        </p>
        <p className="text-sm text-gray-400 mt-2">
          Combined with union by rank, this gives O(α(n)) amortized time per operation,
          where α is the inverse Ackermann function.
        </p>
      </div>
    </div>
  );
}
