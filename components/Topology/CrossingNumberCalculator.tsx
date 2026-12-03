'use client';

import React, { useState } from 'react';

interface KnotData {
  id: string;
  notation: string;
  name: string;
  crossingNumber: number;
  isMinimal: boolean;
  alternateRepresentations: number;
  description: string;
}

const KNOT_DATA: KnotData[] = [
  {
    id: 'unknot',
    notation: '0₁',
    name: 'Unknot',
    crossingNumber: 0,
    isMinimal: true,
    alternateRepresentations: 1,
    description: 'The trivial knot can be drawn with zero crossings.',
  },
  {
    id: 'trefoil',
    notation: '3₁',
    name: 'Trefoil',
    crossingNumber: 3,
    isMinimal: true,
    alternateRepresentations: 1,
    description: 'The trefoil requires at least 3 crossings in any diagram.',
  },
  {
    id: 'figureEight',
    notation: '4₁',
    name: 'Figure-Eight',
    crossingNumber: 4,
    isMinimal: true,
    alternateRepresentations: 1,
    description: 'The figure-eight knot has crossing number 4.',
  },
  {
    id: 'cinquefoil',
    notation: '5₁',
    name: 'Cinquefoil',
    crossingNumber: 5,
    isMinimal: true,
    alternateRepresentations: 1,
    description: 'A torus knot with 5 crossings.',
  },
  {
    id: 'threetwist',
    notation: '5₂',
    name: 'Three-Twist',
    crossingNumber: 5,
    isMinimal: true,
    alternateRepresentations: 2,
    description: 'Another 5-crossing knot with multiple minimal diagrams.',
  },
  {
    id: 'stevedore',
    notation: '6₁',
    name: 'Stevedore',
    crossingNumber: 6,
    isMinimal: true,
    alternateRepresentations: 1,
    description: 'A 6-crossing knot used historically by dock workers.',
  },
];

/**
 * Demo 1: Crossing Number Calculator
 * Explore the crossing number invariant for different knots
 */
export function CrossingNumberCalculator() {
  const [selectedKnot, setSelectedKnot] = useState<KnotData>(KNOT_DATA[1]); // Start with trefoil

  return (
    <>
      {/* Knot Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Knot
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {KNOT_DATA.map((knot) => (
            <button
              key={knot.id}
              onClick={() => setSelectedKnot(knot)}
              className={`p-3 rounded-lg border-2 transition-all ${
                selectedKnot.id === knot.id
                  ? 'border-purple-500 bg-primary/10'
                  : 'border-border hover:border-purple-300'
              }`}
            >
              <div className="text-sm font-semibold text-foreground mb-1">
                {knot.notation}
              </div>
              <div className="text-xs text-muted-foreground">{knot.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Knot Details */}
      <div className="mb-6 p-6 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border-2 border-primary/30">
        <div className="text-center mb-4">
          <div className="text-sm font-medium text-module mb-2">
            Crossing Number
          </div>
          <div className="text-6xl font-bold text-purple-900 dark:text-purple-100 mb-2">
            {selectedKnot.crossingNumber}
          </div>
          <div className="text-lg font-semibold text-purple-800 dark:text-purple-200">
            {selectedKnot.name} ({selectedKnot.notation})
          </div>
        </div>

        <div className="text-center text-sm text-purple-800 dark:text-purple-300">
          {selectedKnot.description}
        </div>
      </div>

      {/* Properties Grid */}
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        {/* Minimal Diagram */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-1">
            Minimal Diagram
          </div>
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-200">
            {selectedKnot.isMinimal ? '✓ Yes' : '✗ No'}
          </div>
          <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
            {selectedKnot.isMinimal
              ? 'This is a minimal crossing diagram'
              : 'Can be simplified further'}
          </div>
        </div>

        {/* Alternate Representations */}
        <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="text-sm font-medium text-green-700 dark:text-green-300 mb-1">
            Minimal Diagrams
          </div>
          <div className="text-2xl font-bold text-green-900 dark:text-green-200">
            {selectedKnot.alternateRepresentations}
          </div>
          <div className="text-xs text-green-600 dark:text-green-400 mt-1">
            {selectedKnot.alternateRepresentations === 1
              ? 'Unique minimal representation'
              : 'Multiple minimal diagrams exist'}
          </div>
        </div>

        {/* Complexity */}
        <div className="p-4 bg-pink-50 dark:bg-pink-900/20 rounded-lg border border-pink-200 dark:border-pink-800">
          <div className="text-sm font-medium text-pink-700 dark:text-pink-300 mb-1">
            Complexity
          </div>
          <div className="text-2xl font-bold text-pink-900 dark:text-pink-200">
            {selectedKnot.crossingNumber === 0
              ? 'Trivial'
              : selectedKnot.crossingNumber <= 3
                ? 'Simple'
                : selectedKnot.crossingNumber <= 5
                  ? 'Moderate'
                  : 'Complex'}
          </div>
          <div className="text-xs text-pink-600 dark:text-pink-400 mt-1">
            Based on crossing number
          </div>
        </div>
      </div>

      {/* Crossing Number Table */}
      <div className="mb-6 overflow-hidden rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-primary/10">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Crossings
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Number of Knots
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Examples
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-border bg-card">
              <td className="px-4 py-3 font-mono font-bold text-module">
                0
              </td>
              <td className="px-4 py-3 text-foreground/80">1</td>
              <td className="px-4 py-3 text-sm text-foreground/80">
                Unknot (0₁)
              </td>
            </tr>
            <tr className="border-t border-border bg-muted">
              <td className="px-4 py-3 font-mono font-bold text-module">
                3
              </td>
              <td className="px-4 py-3 text-foreground/80">1</td>
              <td className="px-4 py-3 text-sm text-foreground/80">
                Trefoil (3₁)
              </td>
            </tr>
            <tr className="border-t border-border bg-card">
              <td className="px-4 py-3 font-mono font-bold text-module">
                4
              </td>
              <td className="px-4 py-3 text-foreground/80">1</td>
              <td className="px-4 py-3 text-sm text-foreground/80">
                Figure-Eight (4₁)
              </td>
            </tr>
            <tr className="border-t border-border bg-muted">
              <td className="px-4 py-3 font-mono font-bold text-module">
                5
              </td>
              <td className="px-4 py-3 text-foreground/80">2</td>
              <td className="px-4 py-3 text-sm text-foreground/80">
                5₁ (Cinquefoil), 5₂ (Three-Twist)
              </td>
            </tr>
            <tr className="border-t border-border bg-card">
              <td className="px-4 py-3 font-mono font-bold text-module">
                6
              </td>
              <td className="px-4 py-3 text-foreground/80">3</td>
              <td className="px-4 py-3 text-sm text-foreground/80">
                6₁, 6₂, 6₃
              </td>
            </tr>
            <tr className="border-t border-border bg-muted">
              <td className="px-4 py-3 font-mono font-bold text-module">
                7
              </td>
              <td className="px-4 py-3 text-foreground/80">7</td>
              <td className="px-4 py-3 text-sm text-foreground/80">
                7₁ through 7₇
              </td>
            </tr>
          </tbody>
        </table>
      </div>

    </>
  );
}
