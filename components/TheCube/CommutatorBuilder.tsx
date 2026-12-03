'use client'

import React, { useState, useMemo } from 'react';
import { RubiksCube, applyMoves, Move, generateCommutator, formatAsCommutator, getCommutatorName } from '@/lib/solver';
import { InteractiveDemo } from './InteractiveDemo';

/**
 * Interactive builder for commutators [A, B] = A B A' B'
 * Demonstrates how commutators create local 3-cycles
 */
export function CommutatorBuilder() {
  const [cube, setCube] = useState(() => new RubiksCube());
  const [moveA, setMoveA] = useState<Move[]>(['R']);
  const [moveB, setMoveB] = useState<Move[]>(['U']);
  const [hasApplied, setHasApplied] = useState(false);

  // Common multi-move sequences for A or B
  const sequences: { name: string; moves: Move[] }[] = [
    { name: 'R', moves: ['R'] },
    { name: 'U', moves: ['U'] },
    { name: 'F', moves: ['F'] },
    { name: 'L', moves: ['L'] },
    { name: 'D', moves: ['D'] },
    { name: 'B', moves: ['B'] },
    { name: "R'", moves: ["R'"] },
    { name: "U'", moves: ["U'"] },
    { name: 'R U', moves: ['R', 'U'] },
    { name: 'R2', moves: ['R2'] },
    { name: 'U2', moves: ['U2'] },
  ];

  // Generate the commutator
  const commutator = useMemo(() => generateCommutator(moveA, moveB), [moveA, moveB]);
  const notation = useMemo(() => formatAsCommutator(moveA, moveB), [moveA, moveB]);
  const specialName = useMemo(() => getCommutatorName(moveA, moveB), [moveA, moveB]);

  const handleApplyCommutator = () => {
    const newCube = cube.clone();
    applyMoves(newCube, commutator);
    setCube(newCube);
    setHasApplied(true);
  };

  const handleReset = () => {
    setCube(new RubiksCube());
    setHasApplied(false);
  };

  const handleRandomize = () => {
    const randomA = sequences[Math.floor(Math.random() * sequences.length)];
    const randomB = sequences[Math.floor(Math.random() * sequences.length)];
    setMoveA(randomA.moves);
    setMoveB(randomB.moves);
    if (hasApplied) {
      setCube(new RubiksCube());
      setHasApplied(false);
    }
  };

  const getStatus = () => {
    if (!hasApplied) {
      return `Ready to apply commutator: ${notation}`;
    }
    return `Applied ${notation}. Notice the pattern created!`;
  };

  const getExplanation = () => {
    const parts = [
      `A = ${moveA.join(' ')}`,
      `B = ${moveB.join(' ')}`,
      `[A, B] = ${commutator.join(' ')}`,
    ];
    if (specialName) {
      parts.push(`\nThis is the famous "${specialName}"!`);
    }
    return parts.join('\n');
  };

  return (
    <div className="space-y-6">
      <InteractiveDemo
        cubeState={cube.getState()}
        onReset={handleReset}
        status={getStatus()}
        controls={
          <>
            {/* Move A selector */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Move A:
              </label>
              <select
                value={moveA.join(' ')}
                onChange={(e) => {
                  const seq = sequences.find(s => s.moves.join(' ') === e.target.value);
                  if (seq) {
                    setMoveA(seq.moves);
                    if (hasApplied) {
                      setCube(new RubiksCube());
                      setHasApplied(false);
                    }
                  }
                }}
                aria-label="Select move sequence A"
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400"
              >
                {sequences.map(seq => (
                  <option key={seq.name} value={seq.moves.join(' ')}>
                    {seq.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Move B selector */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Move B:
              </label>
              <select
                value={moveB.join(' ')}
                onChange={(e) => {
                  const seq = sequences.find(s => s.moves.join(' ') === e.target.value);
                  if (seq) {
                    setMoveB(seq.moves);
                    if (hasApplied) {
                      setCube(new RubiksCube());
                      setHasApplied(false);
                    }
                  }
                }}
                aria-label="Select move sequence B"
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400"
              >
                {sequences.map(seq => (
                  <option key={seq.name} value={seq.moves.join(' ')}>
                    {seq.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Apply button */}
            <button
              onClick={handleApplyCommutator}
              aria-label={`Apply commutator ${notation}`}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-blue-400"
            >
              Apply {notation}
            </button>

            {/* Randomize button */}
            <button
              onClick={handleRandomize}
              aria-label="Select random moves for A and B"
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-purple-400"
            >
              Randomize
            </button>
          </>
        }
      />

      {/* Explanation panel */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
          Commutator Formula:
        </h4>
        <pre className="text-sm font-mono text-blue-800 dark:text-blue-300 whitespace-pre-wrap">
          {getExplanation()}
        </pre>
        <p className="text-sm text-blue-700 dark:text-blue-300 mt-3">
          <strong>Pattern:</strong> [A, B] means &quot;do A, do B, undo A, undo B&quot;
        </p>
        <p className="text-sm text-blue-700 dark:text-blue-300 mt-2">
          Commutators often create <strong>3-cycles</strong> - they swap exactly 3 pieces while leaving most of the cube unchanged. This makes them extremely useful in advanced solving methods!
        </p>
        {specialName && (
          <p className="text-sm text-blue-700 dark:text-blue-300 mt-2 font-semibold">
            You&apos;re exploring the &quot;{specialName}&quot; - one of the most common sequences in speedcubing!
          </p>
        )}
      </div>

      {/* Move breakdown */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
          Step-by-Step Breakdown:
        </h4>
        <ol className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
          <li>
            <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">
              {moveA.join(' ')}
            </span>
            {' '}- Do move A
          </li>
          <li>
            <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">
              {moveB.join(' ')}
            </span>
            {' '}- Do move B
          </li>
          <li>
            <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">
              {moveA.map(m => {
                if (m.endsWith("'")) return m[0];
                if (m.endsWith('2')) return m;
                return m + "'";
              }).reverse().join(' ')}
            </span>
            {' '}- Undo move A (A&apos;)
          </li>
          <li>
            <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">
              {moveB.map(m => {
                if (m.endsWith("'")) return m[0];
                if (m.endsWith('2')) return m;
                return m + "'";
              }).reverse().join(' ')}
            </span>
            {' '}- Undo move B (B&apos;)
          </li>
        </ol>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-3">
          Total moves: <strong>{commutator.length}</strong>
        </p>
      </div>
    </div>
  );
}
