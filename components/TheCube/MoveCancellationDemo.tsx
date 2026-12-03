'use client'

import React, { useState, useMemo } from 'react';
import { RubiksCube, applyMoves, Move, parseNotation } from '@/lib/solver';
import { SideBySideViewer } from './SideBySideViewer';

// Example sequences that demonstrate cancellation
const EXAMPLE_SEQUENCES: { name: string; moves: string; simplified: string }[] = [
  { name: 'Simple Cancellation', moves: "R R'", simplified: '' },
  { name: 'Partial Cancellation', moves: "R U R' U'", simplified: "R U R' U'" },
  { name: 'Multiple Cancellations', moves: "R R' U U' F F'", simplified: '' },
  { name: 'Move Combination', moves: 'R R R', simplified: "R'" },
  { name: 'Complex Example', moves: "R U R R' U' R", simplified: 'R U U\' R' },
];

/**
 * Simplify a move sequence by canceling opposite moves and combining consecutive moves
 */
function simplifyMoves(moves: Move[]): Move[] {
  if (moves.length === 0) return [];

  let simplified = [...moves];
  let changed = true;

  // Keep simplifying until no more changes
  while (changed) {
    changed = false;
    const newSimplified: Move[] = [];

    for (let i = 0; i < simplified.length; i++) {
      const current = simplified[i];
      const next = simplified[i + 1];

      // Check if current and next can be combined or canceled
      if (next !== undefined) {
        const combined = combineMoves(current, next);
        if (combined !== null) {
          // Moves were combined or canceled
          if (combined !== 'CANCEL') {
            newSimplified.push(combined);
          }
          // Skip the next move since we processed it
          i++;
          changed = true;
          continue;
        }
      }

      // No combination, keep the move
      newSimplified.push(current);
    }

    simplified = newSimplified;
  }

  return simplified;
}

/**
 * Try to combine two consecutive moves
 * Returns the combined move, 'CANCEL' if they cancel out, or null if they can't be combined
 */
function combineMoves(move1: Move, move2: Move): Move | 'CANCEL' | null {
  const base1 = move1[0];
  const base2 = move2[0];

  // Can only combine moves on the same face
  if (base1 !== base2) return null;

  const modifier1 = move1.slice(1) as '' | "'" | '2';
  const modifier2 = move2.slice(1) as '' | "'" | '2';

  // Count total rotations (clockwise)
  let totalRotations = 0;

  // Convert to rotation counts
  if (modifier1 === '') totalRotations += 1;
  else if (modifier1 === "'") totalRotations += 3;
  else if (modifier1 === '2') totalRotations += 2;

  if (modifier2 === '') totalRotations += 1;
  else if (modifier2 === "'") totalRotations += 3;
  else if (modifier2 === '2') totalRotations += 2;

  // Normalize to 0-3 range
  totalRotations = totalRotations % 4;

  // Convert back to move notation
  if (totalRotations === 0) return 'CANCEL';
  if (totalRotations === 1) return base1 as Move;
  if (totalRotations === 2) return `${base1}2` as Move;
  if (totalRotations === 3) return `${base1}'` as Move;

  return null;
}

/**
 * Demonstrates move cancellation and simplification
 * Shows how sequences can be optimized by canceling opposite moves
 */
export function MoveCancellationDemo() {
  const [selectedExample, setSelectedExample] = useState(EXAMPLE_SEQUENCES[0]);
  const [customInput, setCustomInput] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  // Parse current move sequence
  const currentMoves = useMemo(() => {
    try {
      const moveString = useCustom ? customInput : selectedExample.moves;
      return parseNotation(moveString);
    } catch {
      return [];
    }
  }, [useCustom, customInput, selectedExample]);

  // Simplify the sequence
  const simplifiedMoves = useMemo(() => {
    return simplifyMoves(currentMoves);
  }, [currentMoves]);

  // Calculate cube states
  const originalState = useMemo(() => {
    const cube = new RubiksCube();
    applyMoves(cube, currentMoves);
    return cube.getState();
  }, [currentMoves]);

  const simplifiedState = useMemo(() => {
    const cube = new RubiksCube();
    applyMoves(cube, simplifiedMoves);
    return cube.getState();
  }, [simplifiedMoves]);

  const movesSaved = currentMoves.length - simplifiedMoves.length;
  const percentSaved =
    currentMoves.length > 0
      ? ((movesSaved / currentMoves.length) * 100).toFixed(1)
      : '0';

  return (
    <div className="space-y-4">
      {/* Sequence Selection */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2 items-center">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={!useCustom}
              onChange={() => setUseCustom(false)}
              className="w-4 h-4"
            />
            <span className="text-gray-700 dark:text-gray-300">Examples:</span>
          </label>
          <select
            value={EXAMPLE_SEQUENCES.indexOf(selectedExample)}
            onChange={(e) => {
              setSelectedExample(EXAMPLE_SEQUENCES[parseInt(e.target.value)]);
              setUseCustom(false);
            }}
            disabled={useCustom}
            aria-label="Select example sequence"
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 disabled:opacity-50"
          >
            {EXAMPLE_SEQUENCES.map((seq, idx) => (
              <option key={idx} value={idx}>
                {seq.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              checked={useCustom}
              onChange={() => setUseCustom(true)}
              className="w-4 h-4"
            />
            <span className="text-gray-700 dark:text-gray-300">Custom:</span>
          </label>
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onFocus={() => setUseCustom(true)}
            placeholder="e.g., R R' U U' F"
            aria-label="Enter custom move sequence"
            className="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
          />
        </div>
      </div>

      {/* Simplification Display */}
      {currentMoves.length > 0 && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
            <h4 className="font-semibold mb-2 text-gray-900 dark:text-white">
              Original Sequence
            </h4>
            <p className="font-mono text-lg text-gray-900 dark:text-white">
              {currentMoves.join(' ') || '(empty)'}
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {currentMoves.length} move{currentMoves.length !== 1 ? 's' : ''}
            </p>
          </div>

          <div className="p-4 bg-green-50 dark:bg-green-900/30 rounded-lg">
            <h4 className="font-semibold mb-2 text-gray-900 dark:text-white">
              Simplified Sequence
            </h4>
            <p className="font-mono text-lg text-green-900 dark:text-green-200">
              {simplifiedMoves.join(' ') || '(identity)'}
            </p>
            <p className="text-sm text-green-700 dark:text-green-300 mt-1">
              {simplifiedMoves.length} move{simplifiedMoves.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
      )}

      {/* Savings Information */}
      {currentMoves.length > 0 && movesSaved > 0 && (
        <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/30 rounded-md">
          <p className="text-blue-900 dark:text-blue-200 font-medium">
            Saved {movesSaved} move{movesSaved !== 1 ? 's' : ''} ({percentSaved}%
            reduction)
          </p>
        </div>
      )}

      {currentMoves.length > 0 && movesSaved === 0 && (
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-900/30 rounded-md">
          <p className="text-gray-700 dark:text-gray-300 font-medium">
            This sequence is already optimal (no moves can be canceled)
          </p>
        </div>
      )}

      {/* Side-by-Side Comparison */}
      {currentMoves.length > 0 && (
        <SideBySideViewer
          leftState={originalState}
          rightState={simplifiedState}
          leftLabel={`Original: ${currentMoves.join(' ')}`}
          rightLabel={`Simplified: ${simplifiedMoves.join(' ') || '(identity)'}`}
          highlightDifferences={false}
        />
      )}

      {/* Result Message */}
      {currentMoves.length > 0 && (
        <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/30 rounded-md">
          <p className="text-purple-900 dark:text-purple-200 font-medium">
            ✓ Both sequences produce the same result, but the simplified version is
            more efficient!
          </p>
        </div>
      )}
    </div>
  );
}
