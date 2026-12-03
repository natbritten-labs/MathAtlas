'use client'

import React, { useState } from 'react';
import { RubiksCube, applyMoves, SUBGROUPS, Subgroup } from '@/lib/solver';
import { InteractiveDemo } from './InteractiveDemo';

/**
 * Interactive explorer for subgroups of the Rubik's Cube group
 * Demonstrates how smaller groups exist within the full cube group
 */
export function SubgroupExplorer() {
  const [cube, setCube] = useState(() => new RubiksCube());
  const [selectedSubgroup, setSelectedSubgroup] = useState<Subgroup>(SUBGROUPS[0]);
  const [currentSequenceIndex, setCurrentSequenceIndex] = useState(0);
  const [hasApplied, setHasApplied] = useState(false);

  // Get example sequences for the selected subgroup
  const examples = selectedSubgroup.examples;
  const currentExample = examples[currentSequenceIndex] || [];

  const handleApplyExample = () => {
    const newCube = new RubiksCube();
    applyMoves(newCube, currentExample);
    setCube(newCube);
    setHasApplied(true);
  };

  const handleReset = () => {
    setCube(new RubiksCube());
    setHasApplied(false);
  };

  const handleSubgroupSelect = (subgroup: Subgroup) => {
    setSelectedSubgroup(subgroup);
    setCurrentSequenceIndex(0);
    if (hasApplied) {
      setCube(new RubiksCube());
      setHasApplied(false);
    }
  };

  const handleNextExample = () => {
    setCurrentSequenceIndex((prev) => (prev + 1) % examples.length);
    if (hasApplied) {
      setCube(new RubiksCube());
      setHasApplied(false);
    }
  };

  const handlePrevExample = () => {
    setCurrentSequenceIndex((prev) => (prev - 1 + examples.length) % examples.length);
    if (hasApplied) {
      setCube(new RubiksCube());
      setHasApplied(false);
    }
  };

  const getStatus = () => {
    if (!hasApplied) {
      return `Ready to explore ${selectedSubgroup.name}`;
    }
    return `Applied example ${currentSequenceIndex + 1} of ${examples.length}`;
  };

  return (
    <div className="space-y-6">
      <InteractiveDemo
        cubeState={cube.getState()}
        onReset={handleReset}
        status={getStatus()}
        controls={
          <>
            <button
              onClick={handleApplyExample}
              aria-label="Apply current example sequence"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-indigo-400"
            >
              Apply Example
            </button>

            <div className="flex gap-2">
              <button
                onClick={handlePrevExample}
                disabled={examples.length <= 1}
                aria-label="Previous example"
                className="px-3 py-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white rounded-md transition-colors focus:ring-2 focus:ring-gray-400"
              >
                ← Prev
              </button>
              <button
                onClick={handleNextExample}
                disabled={examples.length <= 1}
                aria-label="Next example"
                className="px-3 py-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white rounded-md transition-colors focus:ring-2 focus:ring-gray-400"
              >
                Next →
              </button>
            </div>
          </>
        }
      />

      {/* Subgroup Selection */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Select a Subgroup:
        </h4>
        <div className="space-y-2">
          {SUBGROUPS.map((subgroup) => (
            <button
              key={subgroup.name}
              onClick={() => handleSubgroupSelect(subgroup)}
              className={`w-full p-4 rounded-lg border-2 text-left transition-all ${
                selectedSubgroup.name === subgroup.name
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20'
                  : 'border-gray-300 dark:border-gray-600 hover:border-indigo-300 dark:hover:border-indigo-700'
              }`}
              aria-label={`Select ${subgroup.name} subgroup`}
            >
              <div className="flex items-start justify-between mb-2">
                <h5 className="font-semibold text-gray-900 dark:text-white">
                  {subgroup.name}
                </h5>
                <span className="text-xs px-2 py-1 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300">
                  Order: {subgroup.order.toString()}
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                {subgroup.description}
              </p>
              <div className="flex flex-wrap gap-1 mt-2">
                <span className="text-xs text-gray-500 dark:text-gray-500">Generators:</span>
                {subgroup.generators.map((gen, i) => (
                  <code
                    key={i}
                    className="text-xs px-2 py-1 bg-gray-200 dark:bg-gray-700 rounded font-mono text-gray-900 dark:text-white"
                  >
                    {gen}
                  </code>
                ))}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Current Example Details */}
      <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800 rounded-lg p-4">
        <h4 className="font-semibold text-indigo-900 dark:text-indigo-200 mb-2">
          Current Example ({currentSequenceIndex + 1} of {examples.length})
        </h4>

        <div className="bg-white dark:bg-gray-900 rounded p-3 mb-3">
          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Sequence:</div>
          <code className="text-sm font-mono text-indigo-900 dark:text-indigo-200">
            {currentExample.join(' ') || 'Identity (empty sequence)'}
          </code>
        </div>

        <div className="text-sm text-indigo-800 dark:text-indigo-300">
          <p className="mb-2">
            <strong>Subgroup:</strong> {selectedSubgroup.name}
          </p>
          <p className="mb-2">
            <strong>Generators:</strong> {selectedSubgroup.generators.join(', ')}
          </p>
          <p>
            <strong>Order:</strong> {selectedSubgroup.order.toLocaleString()}{' '}
            {selectedSubgroup.order === 'finite' && '(too large to list, but finite)'}
          </p>
        </div>
      </div>

      {/* Educational Info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
          What Are Subgroups?
        </h4>
        <div className="space-y-2 text-sm text-blue-800 dark:text-blue-300">
          <p>
            A <strong>subgroup</strong> is a smaller group that exists within a larger group.
            It must satisfy all four group properties (closure, associativity, identity, inverses)
            using only its own elements.
          </p>
          <p>
            <strong>Generators</strong> are the &quot;building blocks&quot; of a subgroup.
            Every element in the subgroup can be created by combining the generators.
          </p>
          <p>
            For example, the subgroup ⟨R⟩ contains just the moves: identity (no moves), R, R², and R&apos;.
            These four states form a complete group on their own!
          </p>
          <p>
            <strong>Fun fact:</strong> The ⟨R, U⟩ subgroup contains 73,483,200 positions - which sounds
            huge, but is less than a billionth of all 43 quintillion cube positions. Lagrange&apos;s theorem
            guarantees its order divides the order of the full cube group.
          </p>
        </div>
      </div>
    </div>
  );
}
