'use client'

import React, { useState } from 'react';
import { RubiksCube, applyMove, Move, describeCycles } from '@/lib/solver';
import { InteractiveDemo } from './InteractiveDemo';

/**
 * Visualizes how moves create cycles of pieces on the cube
 * Demonstrates cycle notation and piece movement
 */
export function CycleNotation() {
  const [cube, setCube] = useState(() => new RubiksCube());
  const [selectedMove, setSelectedMove] = useState<Move>('R');
  const [hasApplied, setHasApplied] = useState(false);

  const moves: Move[] = ['R', 'U', 'F', 'L', 'D', 'B', 'R2', 'U2', "R'", "U'"];

  const handleApplyMove = () => {
    const newCube = cube.clone();
    applyMove(newCube, selectedMove);
    setCube(newCube);
    setHasApplied(true);
  };

  const handleReset = () => {
    setCube(new RubiksCube());
    setHasApplied(false);
  };

  const handleMoveSelect = (move: Move) => {
    setSelectedMove(move);
    if (hasApplied) {
      setCube(new RubiksCube());
      setHasApplied(false);
    }
  };

  const cycleDescription = describeCycles(selectedMove);

  const getStatus = () => {
    if (!hasApplied) {
      return `Ready to apply move ${selectedMove}`;
    }
    return `Applied ${selectedMove}. ${cycleDescription}`;
  };

  return (
    <div className="space-y-6">
      <InteractiveDemo
        cubeState={cube.getState()}
        onReset={handleReset}
        status={getStatus()}
        controls={
          <>
            <div className="flex flex-col gap-2 flex-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Select Move:
              </label>
              <select
                value={selectedMove}
                onChange={(e) => handleMoveSelect(e.target.value as Move)}
                aria-label="Select a move to analyze"
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-teal-400"
              >
                {moves.map((move) => (
                  <option key={move} value={move}>
                    {move}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleApplyMove}
              aria-label={`Apply move ${selectedMove}`}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-teal-400"
            >
              Apply {selectedMove}
            </button>
          </>
        }
      />

      {/* Cycle Analysis */}
      <div className="bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded-lg p-4">
        <h4 className="font-semibold text-teal-900 dark:text-teal-200 mb-2">
          Cycle Analysis for {selectedMove}
        </h4>

        <div className="bg-white dark:bg-gray-900 rounded p-3 mb-3">
          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Impact:</div>
          <p className="text-sm font-mono text-teal-900 dark:text-teal-200">
            {cycleDescription}
          </p>
        </div>

        <div className="text-sm text-teal-800 dark:text-teal-300 space-y-2">
          <p>
            <strong>What is a cycle?</strong> When you make a move, pieces travel in circular paths called cycles.
            For example, when you turn the R face, the four corner pieces on that face cycle through their positions.
          </p>
          <p>
            <strong>Corner cycles:</strong> Corner pieces have 3 colored stickers and move in 4-cycles (groups of 4).
          </p>
          <p>
            <strong>Edge cycles:</strong> Edge pieces have 2 colored stickers and also move in 4-cycles.
          </p>
          <p>
            <strong>Fun fact:</strong> The move R affects exactly 4 corners and 4 edges, creating two 4-cycles!
          </p>
        </div>
      </div>

      {/* Cycle Notation Explanation */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
          Understanding Cycle Notation
        </h4>
        <div className="space-y-2 text-sm text-blue-800 dark:text-blue-300">
          <p>
            In group theory, we use <strong>cycle notation</strong> to describe how elements permute.
            For a Rubik&apos;s Cube, this shows which pieces move to which positions.
          </p>
          <p>
            <strong>Example:</strong> The move R creates these cycles:
          </p>
          <ul className="list-disc list-inside ml-4 space-y-1">
            <li>Corners: (URF → UBR → DRB → DFR)</li>
            <li>Edges: (UR → BR → DR → FR)</li>
          </ul>
          <p>
            This notation means: the corner at URF (Up-Right-Front) moves to where UBR was,
            UBR moves to where DRB was, DRB moves to DFR, and DFR moves back to URF.
          </p>
          <p>
            <strong>Why it matters:</strong> Understanding cycles helps you see that cube moves
            are just permutations - rearrangements of pieces. This is the heart of group theory!
          </p>
        </div>
      </div>

      {/* Practical Applications */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
        <h4 className="font-semibold text-amber-900 dark:text-amber-200 mb-2">
          Practical Applications
        </h4>
        <div className="space-y-2 text-sm text-amber-800 dark:text-amber-300">
          <p>
            <strong>3-cycles:</strong> Advanced solving methods (like CFOP and Roux) use algorithms
            that create 3-cycles to solve the last layer. Commutators often produce perfect 3-cycles!
          </p>
          <p>
            <strong>Parity:</strong> Understanding cycles explains why certain cube states are impossible.
            The parity of corner and edge permutations must match!
          </p>
          <p>
            <strong>Algorithm design:</strong> By analyzing cycles, speedcubers can design new algorithms
            that efficiently place pieces exactly where needed.
          </p>
        </div>
      </div>
    </div>
  );
}
