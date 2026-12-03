'use client'

import React, { useState } from 'react';
import { RubiksCube, applyMove, Move } from '@/lib/solver';
import { InteractiveDemo } from './InteractiveDemo';

/**
 * Demonstrates the identity element property of groups
 * The solved state is the identity - applying it doesn't change anything
 */
export function IdentityDemo() {
  const [cube, setCube] = useState(() => new RubiksCube());
  const [moveCount, setMoveCount] = useState(0);

  const handleRandomMove = () => {
    const moves: Move[] = ['R', 'U', 'F', 'L', 'D', 'B'];
    const randomMove = moves[Math.floor(Math.random() * moves.length)];
    const newCube = cube.clone();
    applyMove(newCube, randomMove);
    setCube(newCube);
    setMoveCount(prev => prev + 1);
  };

  const handleReset = () => {
    setCube(new RubiksCube());
    setMoveCount(0);
  };

  const isSolved = cube.isSolved();

  return (
    <InteractiveDemo
      cubeState={cube.getState()}
      onReset={handleReset}
      status={
        isSolved
          ? 'This is the identity element (e). It leaves the cube unchanged.'
          : `Applied ${moveCount} move${moveCount !== 1 ? 's' : ''}. No longer at identity!`
      }
      controls={
        <button
          onClick={handleRandomMove}
          aria-label="Apply a random move to demonstrate identity element"
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
        >
          Apply Random Move
        </button>
      }
    />
  );
}
