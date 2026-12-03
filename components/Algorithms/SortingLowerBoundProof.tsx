'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  createAdversaryState,
  adversaryRespond,
  sortingDecisionTreeBounds,
  logFactorial,
} from '@/lib/algorithms';
import type { AdversaryState } from '@/lib/algorithms/information/decision-tree';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';

export function SortingLowerBoundProof() {
  const [n, setN] = useState(3);
  const [adversaryState, setAdversaryState] = useState<AdversaryState>(() =>
    createAdversaryState(3)
  );
  const [selectedI, setSelectedI] = useState(1);
  const [selectedJ, setSelectedJ] = useState(2);

  const bounds = useMemo(() => sortingDecisionTreeBounds(n), [n]);

  const resetAdversary = useCallback(() => {
    setAdversaryState(createAdversaryState(n));
  }, [n]);

  const makeComparison = useCallback(() => {
    if (adversaryState.resolved) return;
    setAdversaryState(adversaryRespond(adversaryState, selectedI, selectedJ));
  }, [adversaryState, selectedI, selectedJ]);

  // Reset when n changes
  const handleNChange = (newN: number) => {
    setN(newN);
    setAdversaryState(createAdversaryState(newN));
    setSelectedI(1);
    setSelectedJ(2);
  };

  const logNFactorial = logFactorial(n);
  const remainingBits = Math.log2(adversaryState.possibleOutcomes.length);

  return (
    <div className="bg-gray-900 rounded-lg p-4 space-y-4">
      {/* Introduction */}
      <div className="bg-gray-800 rounded p-3 border border-gray-700">
        <h4 className="text-sm font-bold text-white mb-2">Adversary Argument</h4>
        <p className="text-sm text-gray-300">
          To prove sorting requires Ω(n log n) comparisons, imagine an{' '}
          <span className="text-amber-400 font-bold">adversary</span> who answers
          each comparison to maximize the number of remaining possibilities.
          Any algorithm must ask enough questions to distinguish all n! permutations.
        </p>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-400">n elements:</label>
          <select
            value={n}
            onChange={(e) => handleNChange(Number(e.target.value))}
            className="bg-gray-700 text-white rounded px-2 py-1"
          >
            <option value={3}>3</option>
            <option value={4}>4</option>
            <option value={5}>5</option>
          </select>
        </div>

        <ActionButton onClick={resetAdversary} size="default">
          Reset
        </ActionButton>
      </div>

      {/* Bounds display */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Permutations</div>
          <div className="text-2xl font-bold text-purple-400">{n}! = {bounds.numPermutations}</div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">Lower Bound</div>
          <div className="text-2xl font-bold text-emerald-400">
            ⌈log₂({n}!)⌉ = {bounds.lowerBound}
          </div>
        </div>
        <div className="bg-gray-800 rounded p-3 text-center">
          <div className="text-xs text-gray-400">log₂({n}!)</div>
          <div className="text-2xl font-bold text-blue-400"><MathText>{logNFactorial.toFixed(2)}</MathText></div>
        </div>
      </div>

      {/* Interactive adversary */}
      <div className="bg-gray-800 rounded p-4 space-y-3">
        <h4 className="text-sm font-medium text-white">Make a Comparison</h4>

        {!adversaryState.resolved ? (
          <>
            <div className="flex items-center gap-4">
              <span className="text-gray-400">Compare:</span>
              <select
                value={selectedI}
                onChange={(e) => setSelectedI(Number(e.target.value))}
                className="bg-gray-700 text-white rounded px-2 py-1"
              >
                {Array.from({ length: n }, (_, i) => (
                  <option key={i} value={i + 1}>{i + 1}</option>
                ))}
              </select>
              <span className="text-gray-400">vs</span>
              <select
                value={selectedJ}
                onChange={(e) => setSelectedJ(Number(e.target.value))}
                className="bg-gray-700 text-white rounded px-2 py-1"
              >
                {Array.from({ length: n }, (_, i) => (
                  <option key={i} value={i + 1}>{i + 1}</option>
                ))}
              </select>
              <ActionButton
                primary
                tone="emerald"
                size="default"
                onClick={makeComparison}
                disabled={selectedI === selectedJ}
              >
                Ask
              </ActionButton>
            </div>

            {selectedI === selectedJ && (
              <p className="text-amber-400 text-sm">Select two different elements!</p>
            )}
          </>
        ) : (
          <div className="text-center py-4">
            <div className="text-emerald-400 text-lg font-bold mb-2">Sorted!</div>
            <div className="text-gray-300">
              The unique ordering is: [{adversaryState.winner?.join(', ')}]
            </div>
            <div className="text-gray-400 text-sm mt-2">
              It took {adversaryState.comparisons.length} comparisons to determine this.
            </div>
          </div>
        )}
      </div>

      {/* Comparison history */}
      {adversaryState.comparisons.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-300">Comparison History</h4>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-400 text-xs">
                  <th className="text-left px-2">#</th>
                  <th className="text-left px-2">Question</th>
                  <th className="text-center px-2">Answer</th>
                  <th className="text-right px-2">Eliminated</th>
                  <th className="text-right px-2">Remaining</th>
                  <th className="text-right px-2">Bits</th>
                </tr>
              </thead>
              <tbody>
                {adversaryState.comparisons.map((comp, i) => (
                  <tr key={i} className="border-t border-gray-700">
                    <td className="text-left px-2 text-gray-500">{i + 1}</td>
                    <td className="text-left px-2 text-gray-300">
                      {comp.pair[0]} vs {comp.pair[1]}
                    </td>
                    <td className="text-center px-2">
                      <span className={comp.answer === '<' ? 'text-emerald-400' : 'text-amber-400'}>
                        {comp.pair[0]} <MathText>{comp.answer}</MathText> {comp.pair[1]}
                      </span>
                    </td>
                    <td className="text-right px-2 text-red-400">-{comp.eliminated}</td>
                    <td className="text-right px-2 text-blue-400">{comp.remaining}</td>
                    <td className="text-right px-2 text-purple-400">
                      <MathText>{Math.log2(comp.remaining).toFixed(2)}</MathText>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Remaining possibilities */}
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <h4 className="text-sm font-medium text-gray-300">
            Remaining Possibilities: {adversaryState.possibleOutcomes.length}
          </h4>
          <span className="text-xs text-gray-500">
            <MathText>{remainingBits.toFixed(2)}</MathText> bits of uncertainty
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-3 bg-gray-700 rounded overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-600 to-emerald-600 transition-all"
            style={{
              width: `${(adversaryState.possibleOutcomes.length / bounds.numPermutations) * 100}%`
            }}
          />
        </div>

        {/* Show remaining permutations (limited) */}
        {adversaryState.possibleOutcomes.length <= 24 && (
          <div className="flex flex-wrap gap-1">
            {adversaryState.possibleOutcomes.slice(0, 24).map((perm, i) => (
              <span
                key={i}
                className="px-2 py-0.5 bg-gray-800 text-gray-300 text-xs rounded font-mono"
              >
                [<MathText>{perm.join(',')}</MathText>]
              </span>
            ))}
            {adversaryState.possibleOutcomes.length > 24 && (
              <span className="px-2 py-0.5 text-gray-500 text-xs">
                ...and {adversaryState.possibleOutcomes.length - 24} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Key insight */}
      <div className="bg-gray-800 rounded p-3">
        <h4 className="text-sm font-medium text-white mb-2">The Adversary&apos;s Strategy</h4>
        <p className="text-sm text-gray-300">
          For each comparison, the adversary counts how many permutations have
          element i before j, and how many have j before i. It answers whichever
          eliminates <strong className="text-amber-400">fewer</strong> possibilities.
        </p>
        <p className="text-sm text-gray-400 mt-2">
          This forces any algorithm to make at least ⌈log₂(n!)⌉ comparisons,
          because each comparison can eliminate at most half the remaining possibilities.
        </p>
      </div>
    </div>
  );
}
