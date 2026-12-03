'use client'

import React, { useState } from 'react';
import { RubiksCube, applyMoves, FAMOUS_PATTERNS, CubePattern } from '@/lib/solver';
import { InteractiveDemo } from './InteractiveDemo';

/**
 * Gallery of famous Rubik's Cube patterns with their formulas
 * Demonstrates the beauty and structure of group theory
 */
export function PatternGallery() {
  const [cube, setCube] = useState(() => new RubiksCube());
  const [selectedPattern, setSelectedPattern] = useState<CubePattern>(FAMOUS_PATTERNS[0]);
  const [hasApplied, setHasApplied] = useState(false);

  const handleApplyPattern = () => {
    const newCube = new RubiksCube();
    applyMoves(newCube, selectedPattern.formula);
    setCube(newCube);
    setHasApplied(true);
  };

  const handleReset = () => {
    setCube(new RubiksCube());
    setHasApplied(false);
  };

  const handlePatternSelect = (pattern: CubePattern) => {
    setSelectedPattern(pattern);
    if (hasApplied) {
      setCube(new RubiksCube());
      setHasApplied(false);
    }
  };

  const getStatus = () => {
    if (!hasApplied) {
      return `Ready to apply ${selectedPattern.name}`;
    }
    return `Applied ${selectedPattern.name} - ${selectedPattern.description}`;
  };

  // Get category badge color
  const getCategoryColor = (category: CubePattern['category']) => {
    switch (category) {
      case 'symmetric':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'checkerboard':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
      case 'stripes':
        return 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300';
      case 'dots':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300';
      case 'other':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-300';
    }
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
              onClick={handleApplyPattern}
              aria-label={`Apply ${selectedPattern.name} pattern`}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md transition-colors focus:ring-2 focus:ring-purple-400"
            >
              Apply Pattern
            </button>
          </>
        }
      />

      {/* Pattern Selection Grid */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Select a Pattern:
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {FAMOUS_PATTERNS.map((pattern) => (
            <button
              key={pattern.name}
              onClick={() => handlePatternSelect(pattern)}
              className={`p-4 rounded-lg border-2 text-left transition-all ${
                selectedPattern.name === pattern.name
                  ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                  : 'border-gray-300 dark:border-gray-600 hover:border-purple-300 dark:hover:border-purple-700'
              }`}
              aria-label={`Select ${pattern.name} pattern`}
            >
              <h5 className="font-semibold text-gray-900 dark:text-white mb-2">
                {pattern.name}
              </h5>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                {pattern.description}
              </p>
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-500">
                <span>{pattern.moveCount} moves</span>
                <span className={`px-2 py-1 rounded-full ${getCategoryColor(pattern.category)}`}>
                  {pattern.category}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Current Pattern Details */}
      <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-4">
        <h4 className="font-semibold text-purple-900 dark:text-purple-200 mb-2">
          {selectedPattern.name}
        </h4>
        <p className="text-sm text-purple-800 dark:text-purple-300 mb-3">
          {selectedPattern.description}
        </p>

        <div className="bg-white dark:bg-gray-900 rounded p-3 mb-3">
          <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">Formula:</div>
          <code className="text-sm font-mono text-purple-900 dark:text-purple-200 break-all">
            {selectedPattern.formula.join(' ')}
          </code>
        </div>

        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="bg-white dark:bg-gray-900 rounded p-2">
            <div className="text-xs text-gray-600 dark:text-gray-400">Moves</div>
            <div className="font-semibold text-gray-900 dark:text-white">
              {selectedPattern.moveCount}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded p-2">
            <div className="text-xs text-gray-600 dark:text-gray-400">Category</div>
            <div className="font-semibold text-gray-900 dark:text-white capitalize">
              {selectedPattern.category}
            </div>
          </div>
        </div>
      </div>

      {/* Educational Info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
          Why Patterns Matter in Group Theory
        </h4>
        <ul className="space-y-2 text-sm text-blue-800 dark:text-blue-300">
          <li>
            <strong>Symmetry:</strong> Many patterns exhibit beautiful geometric symmetry, revealing
            the underlying structure of the cube group.
          </li>
          <li>
            <strong>Conjugates:</strong> Most patterns can be reached through conjugates and
            commutators - the building blocks we learned earlier!
          </li>
          <li>
            <strong>Subgroups:</strong> Some patterns lie in special subgroups (like the checkerboard
            pattern using only 180° turns).
          </li>
          <li>
            <strong>Exploration:</strong> Discovering patterns helps us understand which states are
            &quot;near&quot; each other in the group structure.
          </li>
        </ul>
      </div>
    </div>
  );
}
