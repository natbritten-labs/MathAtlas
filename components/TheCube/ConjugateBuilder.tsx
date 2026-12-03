'use client'

import React, { useState, useMemo } from 'react';
import { RubiksCube, applyMoves, Move, generateConjugate, formatAsConjugate } from '@/lib/solver';
import { InteractiveDemo } from './InteractiveDemo';

/**
 * Interactive builder for conjugates: A B A'
 * Demonstrates the "setup-solve-undo" pattern
 */
export function ConjugateBuilder() {
  const [cube, setCube] = useState(() => new RubiksCube());
  const [setup, setSetup] = useState<Move[]>(['R']);
  const [algorithm, setAlgorithm] = useState<Move[]>(['U']);
  const [hasApplied, setHasApplied] = useState(false);

  // Available sequences for selection
  const sequences: { name: string; moves: Move[] }[] = [
    { name: 'R', moves: ['R'] },
    { name: 'U', moves: ['U'] },
    { name: 'F', moves: ['F'] },
    { name: 'L', moves: ['L'] },
    { name: 'D', moves: ['D'] },
    { name: 'B', moves: ['B'] },
    { name: "R'", moves: ["R'"] },
    { name: "U'", moves: ["U'"] },
    { name: "F'", moves: ["F'"] },
    { name: 'R U', moves: ['R', 'U'] },
    { name: 'R2', moves: ['R2'] },
    { name: 'U2', moves: ['U2'] },
    { name: "R U R' U' (Sexy)", moves: ['R', 'U', "R'", "U'"] },
    { name: 'F R U R\' U\' F\' (Sune)', moves: ['F', 'R', 'U', "R'", "U'", "F'"] },
  ];

  // Generate the conjugate
  const conjugate = useMemo(() => generateConjugate(setup, algorithm), [setup, algorithm]);
  const notation = useMemo(() => formatAsConjugate(setup, algorithm), [setup, algorithm]);

  const handleApplyConjugate = () => {
    const newCube = cube.clone();
    applyMoves(newCube, conjugate);
    setCube(newCube);
    setHasApplied(true);
  };

  const handleReset = () => {
    setCube(new RubiksCube());
    setHasApplied(false);
  };

  const handleRandomize = () => {
    const randomSetup = sequences[Math.floor(Math.random() * sequences.length)];
    const randomAlg = sequences[Math.floor(Math.random() * sequences.length)];
    setSetup(randomSetup.moves);
    setAlgorithm(randomAlg.moves);
    if (hasApplied) {
      setCube(new RubiksCube());
      setHasApplied(false);
    }
  };

  const getStatus = () => {
    if (!hasApplied) {
      return `Ready to apply conjugate: ${notation}`;
    }
    return `Applied ${notation}. The setup moved the problem, the algorithm solved it, then the setup was undone!`;
  };

  const getExplanation = () => {
    return [
      `Setup = ${setup.join(' ')}`,
      `Algorithm = ${algorithm.join(' ')}`,
      `Conjugate = ${conjugate.join(' ')}`,
    ].join('\n');
  };

  return (
    <div className="space-y-6">
      <InteractiveDemo
        cubeState={cube.getState()}
        onReset={handleReset}
        status={getStatus()}
        controls={
          <>
            {/* Setup selector */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Setup (A):
              </label>
              <select
                value={setup.join(' ')}
                onChange={(e) => {
                  const seq = sequences.find(s => s.moves.join(' ') === e.target.value);
                  if (seq) {
                    setSetup(seq.moves);
                    if (hasApplied) {
                      setCube(new RubiksCube());
                      setHasApplied(false);
                    }
                  }
                }}
                aria-label="Select setup moves"
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-400"
              >
                {sequences.map(seq => (
                  <option key={seq.name} value={seq.moves.join(' ')}>
                    {seq.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Algorithm selector */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Algorithm (B):
              </label>
              <select
                value={algorithm.join(' ')}
                onChange={(e) => {
                  const seq = sequences.find(s => s.moves.join(' ') === e.target.value);
                  if (seq) {
                    setAlgorithm(seq.moves);
                    if (hasApplied) {
                      setCube(new RubiksCube());
                      setHasApplied(false);
                    }
                  }
                }}
                aria-label="Select algorithm"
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
              onClick={handleApplyConjugate}
              aria-label={`Apply conjugate ${notation}`}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-green-400"
            >
              Apply {notation}
            </button>

            {/* Randomize button */}
            <button
              onClick={handleRandomize}
              aria-label="Select random setup and algorithm"
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-purple-400"
            >
              Randomize
            </button>
          </>
        }
      />

      {/* Explanation panel */}
      <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
        <h4 className="font-semibold text-green-900 dark:text-green-200 mb-2">
          Conjugate Formula:
        </h4>
        <pre className="text-sm font-mono text-green-800 dark:text-green-300 whitespace-pre-wrap">
          {getExplanation()}
        </pre>
        <p className="text-sm text-green-700 dark:text-green-300 mt-3">
          <strong>Pattern:</strong> A (B) A&apos; means &quot;setup, solve, undo setup&quot;
        </p>
        <p className="text-sm text-green-700 dark:text-green-300 mt-2">
          Conjugates are used when you know how to solve a problem in one position, but the problem is in a different position. The setup moves (A) move the problem to where you know how to solve it, you apply your algorithm (B), then undo the setup (A&apos;) to put everything back.
        </p>
        <p className="text-sm text-green-700 dark:text-green-300 mt-2 font-semibold">
          This is one of the most fundamental techniques in cubing!
        </p>
      </div>

      {/* Move breakdown */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">
          Step-by-Step Breakdown:
        </h4>
        <ol className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
          <li className="flex items-start gap-2">
            <span className="font-semibold min-w-[60px]">Setup:</span>
            <div>
              <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">
                {setup.join(' ')}
              </span>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Move the cube to position the problem
              </p>
            </div>
          </li>
          <li className="flex items-start gap-2">
            <span className="font-semibold min-w-[60px]">Solve:</span>
            <div>
              <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">
                {algorithm.join(' ')}
              </span>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Apply the algorithm to solve the problem
              </p>
            </div>
          </li>
          <li className="flex items-start gap-2">
            <span className="font-semibold min-w-[60px]">Undo:</span>
            <div>
              <span className="font-mono bg-gray-200 dark:bg-gray-700 px-2 py-1 rounded">
                {setup.map(m => {
                  if (m.endsWith("'")) return m[0];
                  if (m.endsWith('2')) return m;
                  return m + "'";
                }).reverse().join(' ')}
              </span>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Undo the setup to restore the rest of the cube
              </p>
            </div>
          </li>
        </ol>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-3">
          Total moves: <strong>{conjugate.length}</strong>
        </p>
      </div>

      {/* Real-world example */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
        <h4 className="font-semibold text-amber-900 dark:text-amber-200 mb-2">
          Real-World Example:
        </h4>
        <p className="text-sm text-amber-800 dark:text-amber-300">
          Imagine you know how to flip an edge in position X, but the edge you want to flip is in position Y.
          You use moves to bring the edge from Y to X (setup), flip it (algorithm), then move it back from X to Y (undo setup).
          This is exactly what a conjugate does!
        </p>
      </div>
    </div>
  );
}
