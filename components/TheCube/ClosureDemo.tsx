'use client'

import React, { useState } from 'react';
import { RubiksCube, applyMove, Move } from '@/lib/solver';
import { InteractiveDemo } from './InteractiveDemo';

const GROUP_SIZE = '43,252,003,274,489,856,000';
const MIN_SEQUENCE_LENGTH = 3;
const MAX_SEQUENCE_LENGTH = 7;

/**
 * Demonstrates the closure property of groups
 * Applying any moves keeps you within the group (valid cube states)
 */
export function ClosureDemo() {
  const [cube, setCube] = useState(() => new RubiksCube());
  const [moveCount, setMoveCount] = useState(0);

  const handleApplyRandomSequence = () => {
    const moves: Move[] = ['R', 'U', 'F', 'L', 'D', 'B', "R'", "U'", "F'", "L'", "D'", "B'"];
    const sequenceLength =
      Math.floor(Math.random() * (MAX_SEQUENCE_LENGTH - MIN_SEQUENCE_LENGTH + 1)) + MIN_SEQUENCE_LENGTH;

    const newCube = cube.clone();
    for (let i = 0; i < sequenceLength; i++) {
      const randomMove = moves[Math.floor(Math.random() * moves.length)];
      applyMove(newCube, randomMove);
    }

    setCube(newCube);
    setMoveCount(prev => prev + sequenceLength);
  };

  const handleReset = () => {
    setCube(new RubiksCube());
    setMoveCount(0);
  };

  return (
    <InteractiveDemo
      cubeState={cube.getState()}
      onReset={handleReset}
      status={
        moveCount === 0
          ? `This is one of ${GROUP_SIZE} possible cube states.`
          : `Applied ${moveCount} move${moveCount !== 1 ? 's' : ''}. Still a valid cube state! ✓ (Closure)`
      }
      controls={
        <button
          onClick={handleApplyRandomSequence}
          aria-label={`Apply a random sequence of ${MIN_SEQUENCE_LENGTH} to ${MAX_SEQUENCE_LENGTH} moves to demonstrate closure property`}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        >
          Apply Random Sequence
        </button>
      }
    />
  );
}
