'use client';

import React, { useState, useMemo } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

/**
 * GeometricSeriesBuilder
 *
 * Demonstrates WHY the Master Theorem has three cases:
 * - The total work is a geometric series
 * - The series convergence behavior determines complexity
 */
export function GeometricSeriesBuilder() {
  const [a, setA] = useState(2);
  const [b, setB] = useState(2);
  const [d, setD] = useState(1);
  const [numLevels, setNumLevels] = useState(6);

  // Calculate the ratio r = a / b^d
  const ratio = useMemo(() => a / Math.pow(b, d), [a, b, d]);

  // Calculate work at each level as proportion
  const levels = useMemo(() => {
    const result = [];
    const n = Math.pow(b, numLevels); // Example problem size

    for (let k = 0; k <= numLevels; k++) {
      // At level k: a^k problems of size n/b^k
      // Work at level k = a^k * (n/b^k)^d = n^d * (a/b^d)^k = n^d * r^k
      const levelWork = Math.pow(ratio, k);
      result.push({
        level: k,
        numProblems: Math.pow(a, k),
        problemSize: n / Math.pow(b, k),
        relativeWork: levelWork, // Relative to level 0
        ratio: k === 0 ? undefined : levelWork / Math.pow(ratio, k - 1),
      });
    }
    return result;
  }, [a, b, ratio, numLevels]);

  // Sum of geometric series
  const seriesSum = useMemo(() => {
    if (Math.abs(ratio - 1) < 0.001) {
      return numLevels + 1; // Sum of 1 + 1 + ... + 1
    }
    return (1 - Math.pow(ratio, numLevels + 1)) / (1 - ratio);
  }, [ratio, numLevels]);

  // Determine convergence behavior
  const convergence = useMemo(() => {
    if (ratio < 0.999) {
      return {
        type: 'decreasing',
        label: 'Converges (Root-Dominated)',
        description: 'Sum is O(1) — bounded by first term',
        color: 'text-amber-400',
        bgColor: 'bg-amber-500',
      };
    } else if (ratio > 1.001) {
      return {
        type: 'increasing',
        label: 'Diverges (Leaf-Dominated)',
        description: `Sum is O(r^L) = O(n^(log_${b}(${a})))`,
        color: 'text-blue-400',
        bgColor: 'bg-blue-500',
      };
    } else {
      return {
        type: 'balanced',
        label: 'Constant (Balanced)',
        description: 'Sum is O(L) = O(log n)',
        color: 'text-emerald-400',
        bgColor: 'bg-emerald-500',
      };
    }
  }, [ratio, a, b]);

  // Normalize for visualization
  const maxWork = Math.max(...levels.map(l => l.relativeWork));

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Key insight */}
      <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
        <h4 className="text-sm font-bold text-white mb-2">The Key Insight</h4>
        <p className="text-sm text-gray-300">
          Total work T(n) is a <span className="text-emerald-400 font-bold">geometric series</span>:
        </p>
        <div className="font-mono text-center my-3 text-lg">
          <span className="text-gray-400">T(n) = n</span>
          <sup className="text-amber-400">d</sup>
          <span className="text-gray-400"> × (1 + r + r² + ... + r</span>
          <sup>L</sup>
          <span className="text-gray-400">)</span>
        </div>
        <p className="text-sm text-gray-300">
          where <span className="font-mono">r = a/b<sup>d</sup></span> is the <span className="text-emerald-400">ratio</span> between
          consecutive levels, and L = log<sub>b</sub>(n) is the tree depth.
        </p>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-4 gap-4">
        <div>
          <label className="block text-xs text-gray-400 mb-1">a: {a}</label>
          <RangeInput
            min={1}
            max={8}
            value={a}
            onChange={(e) => setA(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">b: {b}</label>
          <RangeInput
            min={2}
            max={4}
            value={b}
            onChange={(e) => setB(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">d: {d}</label>
          <RangeInput
            min={0}
            max={3}
            step={0.5}
            value={d}
            onChange={(e) => setD(Number(e.target.value))}
            className="w-full"
          />
        </div>
        <div>
          <label className="block text-xs text-gray-400 mb-1">Levels: {numLevels}</label>
          <RangeInput
            min={3}
            max={10}
            value={numLevels}
            onChange={(e) => setNumLevels(Number(e.target.value))}
            className="w-full"
          />
        </div>
      </div>

      {/* Ratio display */}
      <div className="flex items-center justify-center gap-8 bg-gray-800 rounded p-3">
        <div className="text-center">
          <div className="text-xs text-gray-400">Ratio</div>
          <div className={`text-2xl font-bold font-mono ${convergence.color}`}>
            r = <MathText>{ratio.toFixed(3)}</MathText>
          </div>
          <div className="text-xs text-gray-400">a / b<sup>d</sup> = {a} / {b}<sup>{d}</sup></div>
        </div>

        <div className="text-4xl text-gray-600">→</div>

        <div className="text-center">
          <div className={`text-lg font-bold ${convergence.color}`}><MathText>{convergence.label}</MathText></div>
          <div className="text-sm text-gray-400"><MathText>{convergence.description}</MathText></div>
        </div>
      </div>

      {/* Series visualization */}
      <div className="space-y-2">
        <h4 className="text-sm font-medium text-gray-300">Geometric Series Terms</h4>
        <div className="flex items-end justify-center gap-1 h-40 px-4">
          {levels.map((level, i) => {
            const height = (level.relativeWork / maxWork) * 100;
            const isMax = level.relativeWork === maxWork;

            return (
              <div key={i} className="flex flex-col items-center flex-1 max-w-16">
                <div
                  className={`w-full rounded-t transition-all ${convergence.bgColor} ${isMax ? 'opacity-100' : 'opacity-60'}`}
                  style={{ height: `${Math.max(2, height)}%` }}
                />
                <div className="text-xs text-gray-400 mt-1">r<sup>{level.level}</sup></div>
                <div className="text-xs text-gray-500"><MathText>{level.relativeWork.toFixed(2)}</MathText></div>
              </div>
            );
          })}
        </div>
        <div className="text-center text-xs text-gray-500">
          Work at each level (relative to level 0)
        </div>
      </div>

      {/* Series sum */}
      <div className="bg-gray-800 rounded p-3">
        <div className="text-center font-mono text-sm">
          <span className="text-gray-400">1 + <MathText>{ratio.toFixed(2)}</MathText> + <MathText>{Math.pow(ratio, 2).toFixed(2)}</MathText> + ... + <MathText>{Math.pow(ratio, numLevels).toFixed(2)}</MathText></span>
          <span className="text-gray-400"> = </span>
          <span className={`text-xl font-bold ${convergence.color}`}><MathText>{seriesSum.toFixed(2)}</MathText></span>
        </div>
      </div>

      {/* Three cases breakdown */}
      <div className="grid grid-cols-3 gap-2 text-sm">
        <div className={`p-3 rounded border ${ratio > 1 ? 'border-blue-500 bg-blue-900/20' : 'border-gray-700'}`}>
          <div className="font-bold text-blue-400">r &gt; 1</div>
          <div className="text-xs text-gray-400">Series diverges</div>
          <div className="text-xs text-gray-400 mt-1">Dominated by largest term (leaves)</div>
          <div className="text-xs text-blue-300 mt-1">T(n) = Θ(n<sup>log<sub>b</sub>a</sup>)</div>
        </div>

        <div className={`p-3 rounded border ${Math.abs(ratio - 1) < 0.01 ? 'border-emerald-500 bg-emerald-900/20' : 'border-gray-700'}`}>
          <div className="font-bold text-emerald-400">r = 1</div>
          <div className="text-xs text-gray-400">Series has L+1 equal terms</div>
          <div className="text-xs text-gray-400 mt-1">Each level contributes equally</div>
          <div className="text-xs text-emerald-300 mt-1">T(n) = Θ(n<sup>d</sup> log n)</div>
        </div>

        <div className={`p-3 rounded border ${ratio < 1 ? 'border-amber-500 bg-amber-900/20' : 'border-gray-700'}`}>
          <div className="font-bold text-amber-400">r &lt; 1</div>
          <div className="text-xs text-gray-400">Series converges</div>
          <div className="text-xs text-gray-400 mt-1">Dominated by first term (root)</div>
          <div className="text-xs text-amber-300 mt-1">T(n) = Θ(n<sup>d</sup>)</div>
        </div>
      </div>

      {/* Mathematical proof */}
      <details className="bg-gray-800 rounded p-3">
        <summary className="cursor-pointer text-sm text-gray-300 hover:text-white">
          Why does r = a/b<sup>d</sup> determine everything?
        </summary>
        <div className="mt-3 text-sm text-gray-400 space-y-2">
          <p>
            At level k, there are <span className="text-blue-400">a<sup>k</sup></span> subproblems,
            each of size <span className="text-purple-400">n/b<sup>k</sup></span>.
          </p>
          <p>
            Work at level k = a<sup>k</sup> × (n/b<sup>k</sup>)<sup>d</sup> = n<sup>d</sup> × (a/b<sup>d</sup>)<sup>k</sup> = n<sup>d</sup> × r<sup>k</sup>
          </p>
          <p>
            Total work = n<sup>d</sup> × Σ<sub>k=0..L</sub> r<sup>k</sup>
          </p>
          <p>
            This is a geometric series! Its sum depends on whether r &lt; 1, r = 1, or r &gt; 1.
          </p>
        </div>
      </details>
    </div>
  );
}
