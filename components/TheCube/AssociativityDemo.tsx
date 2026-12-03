'use client'

import React, { useState, useMemo } from 'react';
import { RubiksCube, applyMoves, Move, isValidMove } from '@/lib/solver';
import { Cube2D } from '@/components/CubeVisualization/Cube2D';

/**
 * Demonstrates the associativity property of groups
 * (A * B) * C = A * (B * C) - grouping doesn't matter
 */
export function AssociativityDemo() {
  const [moves, setMoves] = useState<[Move, Move, Move]>(['R', 'U', "R'"]);

  const allMoves: Move[] = ['R', 'U', 'F', 'L', 'D', 'B', "R'", "U'", "F'", "L'", "D'", "B'"];

  const handleRandomize = () => {
    const randomMoves: [Move, Move, Move] = [
      allMoves[Math.floor(Math.random() * allMoves.length)],
      allMoves[Math.floor(Math.random() * allMoves.length)],
      allMoves[Math.floor(Math.random() * allMoves.length)],
    ];
    setMoves(randomMoves);
  };

  // Calculate (A * B) * C - memoized to avoid recalculation on every render
  const leftState = useMemo(() => {
    const cube = new RubiksCube();
    applyMoves(cube, [moves[0], moves[1]]); // (A * B)
    applyMoves(cube, [moves[2]]);           // * C
    return cube.getState();
  }, [moves]);

  // Calculate A * (B * C) - memoized to avoid recalculation on every render
  const rightState = useMemo(() => {
    const cube = new RubiksCube();
    applyMoves(cube, [moves[0]]);           // A *
    applyMoves(cube, [moves[1], moves[2]]); // (B * C)
    return cube.getState();
  }, [moves]);

  // Check if they're equal (always true due to associativity property)
  const areEqual = useMemo(
    () => JSON.stringify(leftState) === JSON.stringify(rightState),
    [leftState, rightState]
  );

  return (
    <div className="space-y-4">
      {/* Move Selectors */}
      <div className="flex flex-wrap gap-3 justify-center items-center" role="group" aria-label="Move sequence selectors">
        <span className="text-gray-700 dark:text-gray-300" id="move-sequence-label">Moves:</span>
        <select
          value={moves[0]}
          onChange={(e) => {
            const value = e.target.value;
            if (isValidMove(value)) {
              setMoves([value as Move, moves[1], moves[2]]);
            }
          }}
          aria-label="Select first move (A)"
          aria-describedby="move-sequence-label"
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        >
          {allMoves.map(move => <option key={move} value={move}>{move}</option>)}
        </select>
        <select
          value={moves[1]}
          onChange={(e) => {
            const value = e.target.value;
            if (isValidMove(value)) {
              setMoves([moves[0], value as Move, moves[2]]);
            }
          }}
          aria-label="Select second move (B)"
          aria-describedby="move-sequence-label"
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        >
          {allMoves.map(move => <option key={move} value={move}>{move}</option>)}
        </select>
        <select
          value={moves[2]}
          onChange={(e) => {
            const value = e.target.value;
            if (isValidMove(value)) {
              setMoves([moves[0], moves[1], value as Move]);
            }
          }}
          aria-label="Select third move (C)"
          aria-describedby="move-sequence-label"
          className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        >
          {allMoves.map(move => <option key={move} value={move}>{move}</option>)}
        </select>
        <button
          onClick={handleRandomize}
          aria-label="Randomize all three moves"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        >
          Randomize
        </button>
      </div>

      {/* Side-by-Side Comparison */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Left Side: (A * B) * C */}
        <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg">
          <h3 className="text-center font-semibold mb-3 text-gray-900 dark:text-white">
            ({moves[0]} • {moves[1]}) • {moves[2]}
          </h3>
          <div className="flex justify-center">
            <Cube2D state={leftState} />
          </div>
        </div>

        {/* Right Side: A * (B * C) */}
        <div className="bg-gray-50 dark:bg-gray-900 p-6 rounded-lg">
          <h3 className="text-center font-semibold mb-3 text-gray-900 dark:text-white">
            {moves[0]} • ({moves[1]} • {moves[2]})
          </h3>
          <div className="flex justify-center">
            <Cube2D state={rightState} />
          </div>
        </div>
      </div>

      {/* Result */}
      <div className="text-center p-3 bg-green-50 dark:bg-green-900/30 rounded-md">
        <p className="text-green-900 dark:text-green-200 font-medium">
          {areEqual ? '✓ Both groupings produce the same result! (Associativity)' : '✗ Something went wrong'}
        </p>
      </div>
    </div>
  );
}
