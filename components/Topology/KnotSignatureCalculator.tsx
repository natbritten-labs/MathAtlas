'use client';

import React, { useState } from 'react';

interface KnotSignatureData {
  id: string;
  notation: string;
  name: string;
  signature: number;
  description: string;
  properties: string[];
}

const KNOT_SIGNATURE_DATA: KnotSignatureData[] = [
  {
    id: 'unknot',
    notation: '0₁',
    name: 'Unknot',
    signature: 0,
    description: 'The trivial knot has signature 0.',
    properties: ['Achiral', 'Reversible', 'Slice knot'],
  },
  {
    id: 'trefoil',
    notation: '3₁',
    name: 'Trefoil (Right-handed)',
    signature: -2,
    description: 'The right-handed trefoil has signature -2.',
    properties: ['Chiral', 'Torus knot', 'Non-slice'],
  },
  {
    id: 'trefoilMirror',
    notation: '3₁*',
    name: 'Trefoil (Left-handed)',
    signature: 2,
    description: 'The left-handed trefoil (mirror image) has signature +2.',
    properties: ['Chiral', 'Torus knot', 'Non-slice'],
  },
  {
    id: 'figureEight',
    notation: '4₁',
    name: 'Figure-Eight',
    signature: 0,
    description: 'The figure-eight knot has signature 0 (but is not the unknot!).',
    properties: ['Achiral', 'Hyperbolic', 'Non-slice'],
  },
  {
    id: 'cinquefoil',
    notation: '5₁',
    name: 'Cinquefoil',
    signature: -4,
    description: 'The cinquefoil has signature -4.',
    properties: ['Chiral', 'Torus knot', 'Non-slice'],
  },
  {
    id: 'threetwist',
    notation: '5₂',
    name: 'Three-Twist',
    signature: 2,
    description: 'The three-twist knot has signature 2.',
    properties: ['Chiral', 'Twist knot', 'Non-slice'],
  },
];

/**
 * Demo 4: Knot Signature Calculator
 * Explore the signature invariant for different knots
 */
export function KnotSignatureCalculator() {
  const [selectedKnot, setSelectedKnot] = useState<KnotSignatureData>(KNOT_SIGNATURE_DATA[1]); // Start with trefoil

  return (
    <>
      {/* Knot Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select a Knot
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {KNOT_SIGNATURE_DATA.map((knot) => (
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
              <div className="text-xs text-muted-foreground truncate">
                {knot.name}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Signature Display */}
      <div className="mb-6 p-6 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950 rounded-lg border-2 border-primary/30">
        <div className="text-center mb-4">
          <div className="text-sm font-medium text-module mb-2">
            Signature (σ)
          </div>
          <div className="text-6xl font-bold text-purple-900 dark:text-purple-100 mb-2">
            {selectedKnot.signature > 0 ? '+' : ''}
            {selectedKnot.signature}
          </div>
          <div className="text-lg font-semibold text-purple-800 dark:text-purple-200 mb-4">
            {selectedKnot.name}
          </div>
          <div className="text-sm text-purple-800 dark:text-purple-300">
            {selectedKnot.description}
          </div>
        </div>
      </div>

      {/* Properties */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-foreground/80 mb-3">
          Knot Properties
        </h4>
        <div className="flex flex-wrap gap-2">
          {selectedKnot.properties.map((property, index) => (
            <span
              key={index}
              className="px-3 py-1 bg-primary/10 text-purple-800 dark:text-purple-200 rounded-full text-sm font-medium"
            >
              {property}
            </span>
          ))}
        </div>
      </div>

      {/* Signature Comparison */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
        <h4 className="font-semibold text-blue-900 dark:text-blue-200 mb-4">
          Signature Comparison
        </h4>
        <div className="space-y-3">
          {KNOT_SIGNATURE_DATA.map((knot) => (
            <div key={knot.id} className="flex items-center gap-4">
              <div className="w-24 text-sm font-medium text-blue-800 dark:text-blue-300">
                {knot.notation}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <div className="h-8 bg-blue-200 dark:bg-blue-800 rounded relative overflow-hidden flex-1 max-w-md">
                    <div
                      className={`h-full ${
                        knot.signature >= 0 ? 'bg-green-500' : 'bg-red-500'
                      } transition-all`}
                      style={{
                        width: `${Math.abs(knot.signature) * 12.5}%`,
                        marginLeft: knot.signature < 0 ? 'auto' : '0',
                      }}
                    />
                  </div>
                  <div className="w-12 text-right font-mono font-bold text-blue-900 dark:text-blue-200">
                    {knot.signature > 0 ? '+' : ''}
                    {knot.signature}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Signature Table */}
      <div className="mb-6 overflow-hidden rounded-lg border border-border">
        <table className="w-full">
          <thead className="bg-primary/10">
            <tr>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Knot
              </th>
              <th className="px-4 py-3 text-center text-sm font-semibold text-purple-900 dark:text-purple-200">
                Signature (σ)
              </th>
              <th className="px-4 py-3 text-left text-sm font-semibold text-purple-900 dark:text-purple-200">
                Chirality
              </th>
            </tr>
          </thead>
          <tbody>
            {KNOT_SIGNATURE_DATA.map((knot, index) => (
              <tr
                key={knot.id}
                className={`border-t border-border ${
                  index % 2 === 0 ? 'bg-card' : 'bg-muted'
                }`}
              >
                <td className="px-4 py-3 font-medium text-foreground">
                  {knot.name} ({knot.notation})
                </td>
                <td className="px-4 py-3 text-center">
                  <span
                    className={`inline-block px-3 py-1 rounded-full font-bold ${
                      knot.signature === 0
                        ? 'bg-secondary text-gray-900 dark:text-gray-200'
                        : knot.signature > 0
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-900 dark:text-green-200'
                          : 'bg-red-100 dark:bg-red-900/30 text-red-900 dark:text-red-200'
                    }`}
                  >
                    {knot.signature > 0 ? '+' : ''}
                    {knot.signature}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-foreground/80">
                  {knot.properties.includes('Chiral') ? 'Chiral' : 'Achiral'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mirror Image Property */}
      <div className="mb-6 p-4 bg-gradient-to-r from-pink-50 to-purple-50 dark:from-pink-950 dark:to-purple-950 rounded-lg border border-pink-200 dark:border-pink-800">
        <h4 className="font-semibold text-pink-900 dark:text-pink-200 mb-3">
          Mirror Image Property
        </h4>
        <p className="text-sm text-pink-800 dark:text-pink-300 mb-3">
          If a knot K has signature σ(K), then its mirror image K* has signature σ(K*) = -σ(K).
        </p>
        <div className="flex items-center justify-center gap-8 p-4 bg-card rounded-lg">
          <div className="text-center">
            <div className="text-2xl font-bold text-pink-600 dark:text-pink-400 mb-1">3₁</div>
            <div className="text-sm text-muted-foreground mb-2">Right Trefoil</div>
            <div className="text-xl font-bold text-foreground">σ = -2</div>
          </div>
          <div className="text-2xl text-gray-400">↔</div>
          <div className="text-center">
            <div className="text-2xl font-bold text-pink-600 dark:text-pink-400 mb-1">3₁*</div>
            <div className="text-sm text-muted-foreground mb-2">Left Trefoil</div>
            <div className="text-xl font-bold text-foreground">σ = +2</div>
          </div>
        </div>
      </div>

    </>
  );
}
