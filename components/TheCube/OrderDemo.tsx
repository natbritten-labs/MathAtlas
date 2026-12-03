'use client'

import React, { useState, useMemo, useEffect } from 'react';
import { RubiksCube, applyMoves, Move, parseNotation, areCubeStatesEqual } from '@/lib/solver';
import { InteractiveDemo } from './InteractiveDemo';

// Common move sequences and their orders
const COMMON_SEQUENCES: {name: string; moves: string; order: number}[] = [
  { name: 'R', moves: 'R', order: 4 },
  { name: 'R2', moves: 'R2', order: 2 },
  { name: "R U", moves: 'R U', order: 105 },
  { name: 'Sexy Move', moves: "R U R' U'", order: 6 },
  { name: 'Sune', moves: "R U R' U R U2 R'", order: 6 },
];

const MAX_ORDER_CHECK = 1260; // Maximum repetitions to check (LCM of many small numbers)

/**
 * Calculate the order of a move sequence asynchronously
 * Yields control to UI periodically to avoid freezing
 * Returns null if order > maxCheck
 */
async function calculateOrderAsync(
  moves: Move[],
  maxCheck: number = MAX_ORDER_CHECK,
  onProgress?: (current: number) => void
): Promise<number | null> {
  if (moves.length === 0) return 1;

  const startCube = new RubiksCube();
  const startState = startCube.getState();
  const testCube = new RubiksCube();

  const chunkSize = 50; // Process 50 iterations per chunk

  for (let i = 1; i <= maxCheck; i++) {
    applyMoves(testCube, moves);
    if (areCubeStatesEqual(testCube.getState(), startState)) {
      return i;
    }

    // Yield control to UI every chunkSize iterations
    if (i % chunkSize === 0) {
      onProgress?.(i);
      // Allow UI to update
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }

  return null; // Order is > maxCheck
}

/**
 * Demonstrates the order of elements in a group
 * Shows how many times a sequence must be repeated to return to identity
 */
export function OrderDemo() {
  const [selectedSequence, setSelectedSequence] = useState(COMMON_SEQUENCES[0]);
  const [customInput, setCustomInput] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [repetitions, setRepetitions] = useState(0);
  const [order, setOrder] = useState<number | null>(COMMON_SEQUENCES[0].order); // Start with known order
  const [isCalculating, setIsCalculating] = useState(false);
  const [calculationProgress, setCalculationProgress] = useState(0);

  // Parse current move sequence
  const currentMoves = useMemo(() => {
    try {
      const moveString = useCustom ? customInput : selectedSequence.moves;
      return parseNotation(moveString);
    } catch {
      return [];
    }
  }, [useCustom, customInput, selectedSequence]);

  // Calculate order asynchronously when moves change
  useEffect(() => {
    let cancelled = false;

    const calculateOrder = async () => {
      // If using a common sequence with known order, use that immediately
      if (!useCustom && selectedSequence.order) {
        setOrder(selectedSequence.order);
        setIsCalculating(false);
        return;
      }

      // Otherwise calculate asynchronously
      setIsCalculating(true);
      setCalculationProgress(0);

      try {
        const result = await calculateOrderAsync(
          currentMoves,
          MAX_ORDER_CHECK,
          (progress) => {
            if (!cancelled) {
              setCalculationProgress(progress);
            }
          }
        );

        if (!cancelled) {
          setOrder(result);
          setIsCalculating(false);
        }
      } catch (error) {
        if (!cancelled) {
          console.error('Error calculating order:', error);
          setOrder(null);
          setIsCalculating(false);
        }
      }
    };

    calculateOrder();

    // Cleanup function to cancel calculation if component unmounts or moves change
    return () => {
      cancelled = true;
    };
  }, [currentMoves, useCustom, selectedSequence]);

  // Current cube state based on repetitions
  const currentState = useMemo(() => {
    const cube = new RubiksCube();
    for (let i = 0; i < repetitions; i++) {
      applyMoves(cube, currentMoves);
    }
    return cube.getState();
  }, [currentMoves, repetitions]);

  const handleApply = () => {
    setRepetitions(prev => prev + 1);
  };

  const handleReset = () => {
    setRepetitions(0);
  };

  const isAtIdentity = repetitions === 0 || (order !== null && repetitions % order === 0);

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
            <span className="text-gray-700 dark:text-gray-300">Common sequences:</span>
          </label>
          <select
            value={COMMON_SEQUENCES.indexOf(selectedSequence)}
            onChange={(e) => {
              setSelectedSequence(COMMON_SEQUENCES[parseInt(e.target.value)]);
              setUseCustom(false);
              setRepetitions(0);
            }}
            disabled={useCustom}
            aria-label="Select common move sequence"
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 disabled:opacity-50"
          >
            {COMMON_SEQUENCES.map((seq, idx) => (
              <option key={idx} value={idx}>
                {seq.name} ({seq.moves})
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
            onChange={(e) => {
              setCustomInput(e.target.value);
              setRepetitions(0);
            }}
            onFocus={() => setUseCustom(true)}
            placeholder="e.g., R U R' U'"
            aria-label="Enter custom move sequence"
            className="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
          />
        </div>
      </div>

      {/* Loading State */}
      {isCalculating && currentMoves.length > 0 && (
        <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/30 rounded-md">
          <p className="text-blue-900 dark:text-blue-200 font-medium">
            Calculating order... {calculationProgress > 0 && `(checked ${calculationProgress} / ${MAX_ORDER_CHECK})`}
          </p>
          <div className="w-full bg-blue-200 dark:bg-blue-800 rounded-full h-2 mt-2">
            <div
              className="bg-blue-600 dark:bg-blue-400 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(calculationProgress / MAX_ORDER_CHECK) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Order Information */}
      {!isCalculating && order !== null && (
        <div className="text-center p-3 bg-purple-50 dark:bg-purple-900/30 rounded-md">
          <p className="text-purple-900 dark:text-purple-200 font-medium">
            Order of this sequence: <strong>{order}</strong>
            {order === 1 && ' (This is the identity!)'}
          </p>
          <p className="text-sm text-purple-700 dark:text-purple-300 mt-1">
            Repeat {order} time{order !== 1 ? 's' : ''} to return to solved state
          </p>
        </div>
      )}

      {!isCalculating && order === null && currentMoves.length > 0 && (
        <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/30 rounded-md">
          <p className="text-yellow-900 dark:text-yellow-200 font-medium">
            Order is greater than {MAX_ORDER_CHECK}
          </p>
          <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
            This sequence has a very high order! Try a simpler sequence to see the order property in action.
          </p>
        </div>
      )}

      {/* Interactive Demo */}
      <InteractiveDemo
        cubeState={currentState}
        onReset={handleReset}
        status={
          repetitions === 0
            ? 'At identity. Click "Apply Sequence" to begin.'
            : isAtIdentity
            ? `✓ Back at identity after ${repetitions} repetition${repetitions !== 1 ? 's' : ''}!`
            : `Applied ${repetitions} time${repetitions !== 1 ? 's' : ''}${order !== null ? ` (${repetitions} / ${order})` : ''}`
        }
        controls={
          <>
            <button
              onClick={handleApply}
              disabled={currentMoves.length === 0}
              aria-label="Apply the move sequence once"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Apply Sequence
            </button>
            {order !== null && order <= 20 && (
              <button
                onClick={() => setRepetitions(order)}
                aria-label={`Jump to order ${order} to see it return to identity`}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-green-400 focus:ring-offset-2"
              >
                Jump to Order ({order})
              </button>
            )}
          </>
        }
      />
    </div>
  );
}
