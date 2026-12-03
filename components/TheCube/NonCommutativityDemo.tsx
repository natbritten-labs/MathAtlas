'use client'

import React, { useState, useMemo } from 'react';
import { RubiksCube, applyMoves, Move, isValidMove, areCubeStatesEqual } from '@/lib/solver';
import { SideBySideViewer } from './SideBySideViewer';

/**
 * Demonstrates non-commutativity in the Rubik's Cube group
 * Shows that the order of operations matters: A•B ≠ B•A
 */
export function NonCommutativityDemo() {
  const [moveA, setMoveA] = useState<Move>('R');
  const [moveB, setMoveB] = useState<Move>('U');
  const [error, setError] = useState<string | null>(null);

  const allMoves: Move[] = ['R', 'U', 'F', 'L', 'D', 'B', "R'", "U'", "F'", "L'", "D'", "B'"];

  // Calculate A then B with error handling
  const stateAB = useMemo(() => {
    try {
      const cube = new RubiksCube();
      applyMoves(cube, [moveA, moveB]);
      setError(null); // Clear any previous errors
      return cube.getState();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to apply moves';
      setError(message);
      return new RubiksCube().getState(); // Return solved state on error
    }
  }, [moveA, moveB]);

  // Calculate B then A with error handling
  const stateBA = useMemo(() => {
    try {
      const cube = new RubiksCube();
      applyMoves(cube, [moveB, moveA]);
      setError(null); // Clear any previous errors
      return cube.getState();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to apply moves';
      setError(message);
      return new RubiksCube().getState(); // Return solved state on error
    }
  }, [moveA, moveB]);

  // Use efficient equality check instead of JSON.stringify
  const areEqual = areCubeStatesEqual(stateAB, stateBA);

  const handleRandomize = () => {
    const randomA = allMoves[Math.floor(Math.random() * allMoves.length)];
    const randomB = allMoves[Math.floor(Math.random() * allMoves.length)];
    setMoveA(randomA);
    setMoveB(randomB);
  };

  return (
    <div className="space-y-4">
      {/* Error Message */}
      {error && (
        <div className="text-center p-3 bg-red-50 dark:bg-red-900/30 rounded-md">
          <p className="text-red-900 dark:text-red-200 font-medium">
            ⚠ Error: {error}
          </p>
        </div>
      )}

      {/* Move Selectors */}
      <div className="flex flex-wrap gap-3 justify-center items-center" role="group" aria-label="Move sequence selectors">
        <span className="text-gray-700 dark:text-gray-300" id="nc-move-label">Select two moves:</span>
        <select
          value={moveA}
          onChange={(e) => {
            const value = e.target.value;
            if (isValidMove(value)) {
              setMoveA(value as Move);
            }
          }}
          aria-label="Select first move (A)"
          aria-describedby="nc-move-label"
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        >
          {allMoves.map(move => <option key={move} value={move}>{move}</option>)}
        </select>
        <span className="text-gray-700 dark:text-gray-300">and</span>
        <select
          value={moveB}
          onChange={(e) => {
            const value = e.target.value;
            if (isValidMove(value)) {
              setMoveB(value as Move);
            }
          }}
          aria-label="Select second move (B)"
          aria-describedby="nc-move-label"
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        >
          {allMoves.map(move => <option key={move} value={move}>{move}</option>)}
        </select>
        <button
          onClick={handleRandomize}
          aria-label="Randomize both moves"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        >
          Randomize
        </button>
      </div>

      {/* Side-by-Side Comparison */}
      <SideBySideViewer
        leftState={stateAB}
        rightState={stateBA}
        leftLabel={`${moveA} then ${moveB}`}
        rightLabel={`${moveB} then ${moveA}`}
        highlightDifferences={true}
      />

      {/* Result Message */}
      <div className={`text-center p-3 rounded-md ${
        areEqual
          ? 'bg-blue-50 dark:bg-blue-900/30'
          : 'bg-red-50 dark:bg-red-900/30'
      }`}>
        <p className={`font-medium ${
          areEqual
            ? 'text-blue-900 dark:text-blue-200'
            : 'text-red-900 dark:text-red-200'
        }`}>
          {areEqual
            ? `✓ ${moveA} • ${moveB} = ${moveB} • ${moveA} (These moves commute!)`
            : `✗ ${moveA} • ${moveB} ≠ ${moveB} • ${moveA} (Order matters!)`
          }
        </p>
      </div>
    </div>
  );
}
