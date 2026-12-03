'use client'

import React, { useState } from 'react';
import { RubiksCube, applyMove, Move, invertMove, isValidMove } from '@/lib/solver';
import { InteractiveDemo } from './InteractiveDemo';

/**
 * Demonstrates the inverse property of groups
 * Every move has an inverse that undoes it
 */
export function InverseDemo() {
  const [cube, setCube] = useState(() => new RubiksCube());
  const [selectedMove, setSelectedMove] = useState<Move>('R');
  const [appliedMove, setAppliedMove] = useState<Move | null>(null);

  const moves: Move[] = ['R', 'U', 'F', 'L', 'D', 'B', 'R2', 'U2', 'F2'];

  const handleApplyMove = () => {
    const newCube = cube.clone();
    applyMove(newCube, selectedMove);
    setCube(newCube);
    setAppliedMove(selectedMove);
  };

  const handleApplyInverse = () => {
    if (!appliedMove) return;
    const newCube = cube.clone();
    const inverse = invertMove(appliedMove);
    applyMove(newCube, inverse);
    setCube(newCube);
    setAppliedMove(null);
  };

  const handleReset = () => {
    setCube(new RubiksCube());
    setAppliedMove(null);
  };

  const getStatus = () => {
    if (!appliedMove) {
      return 'At identity. Select a move and apply it.';
    }
    const inverse = invertMove(appliedMove);
    return `Applied ${appliedMove}. Click "Apply Inverse (${inverse})" to return to identity.`;
  };

  return (
    <InteractiveDemo
      cubeState={cube.getState()}
      onReset={handleReset}
      status={getStatus()}
      controls={
        <>
          <select
            value={selectedMove}
            onChange={(e) => {
              const value = e.target.value;
              if (isValidMove(value)) {
                setSelectedMove(value as Move);
              }
            }}
            aria-label="Select a move to apply"
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
            disabled={appliedMove !== null}
          >
            {moves.map(move => (
              <option key={move} value={move}>{move}</option>
            ))}
          </select>
          {!appliedMove ? (
            <button
              onClick={handleApplyMove}
              aria-label={`Apply move ${selectedMove} to the cube`}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
            >
              Apply {selectedMove}
            </button>
          ) : (
            <button
              onClick={handleApplyInverse}
              aria-label={`Apply inverse move ${invertMove(appliedMove)} to return to identity`}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-green-400 focus:ring-offset-2"
            >
              Apply Inverse ({invertMove(appliedMove)})
            </button>
          )}
        </>
      }
    />
  );
}
